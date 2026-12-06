import type { Sql } from "./db.js";
import type { Embedder, Reranker } from "./models.js";
import { mmr, rrf } from "./rank.js";

export interface HybridSearch {
  table: "entries" | "evidence";
  /** SQL filter on the table's columns, using $1..$n for `params`. */
  where: string;
  params: unknown[];
  queries: string[];
  limit: number;
  /** How many fused candidates go on to reranking. */
  candidates?: number;
  /** 1 is pure relevance, 0 pure diversity. */
  diversity?: number;
}

export interface Hit {
  id: string;
  relevance: number;
}

const toVector = (v: number[]) => `[${v.join(",")}]`;

/** Okapi BM25 (k1 1.2, b 0.75) over the table's English tsvector, restricted to rows matching any query term. */
export async function bm25(sql: Sql, s: HybridSearch, query: string, n: number): Promise<string[]> {
  const q = s.params.length + 1;
  const { rows } = await sql.query<{ id: string }>(
    `with terms as (select distinct u.lexeme as term from unnest(to_tsvector('english', $${q})) u),
     any_term as (select string_agg(quote_literal(term), ' | ')::tsquery as tq from terms),
     stats as (select count(*)::float as n, greatest(avg(length(tsv)), 1)::float as avgdl from ${s.table} where ${s.where}),
     df as (select t.term, (select count(*) from ${s.table} where ${s.where} and tsv @@ quote_literal(t.term)::tsquery)::float as df from terms t),
     tf as (
       select d.id, length(d.tsv)::float as dl, u.lexeme as term, coalesce(array_length(u.positions, 1), 1)::float as tf
       from ${s.table} d, unnest(d.tsv) u
       where ${s.where} and d.tsv @@ (select tq from any_term) and u.lexeme in (select term from terms)
     )
     select tf.id
     from tf join df using (term), stats
     group by tf.id
     order by sum(ln(1 + (stats.n - df.df + 0.5) / (df.df + 0.5)) * tf.tf * 2.2 / (tf.tf + 1.2 * (0.25 + 0.75 * tf.dl / stats.avgdl))) desc
     limit ${n}`,
    [...s.params, query],
  );
  return rows.map((r) => r.id);
}

export async function nearest(sql: Sql, s: HybridSearch, vector: number[], n: number): Promise<string[]> {
  const v = s.params.length + 1;
  const { rows } = await sql.query<{ id: string }>(
    `select id from ${s.table} where ${s.where} and embedding is not null
     order by embedding <=> $${v}::vector limit ${n}`,
    [...s.params, toVector(vector)],
  );
  return rows.map((r) => r.id);
}

/**
 * Hybrid retrieval: BM25 and vector search per query, merged by reciprocal rank fusion, the top
 * candidates scored by a cross-encoder against every query, then picked for relevance and variety.
 */
export async function hybridSearch(sql: Sql, embedder: Embedder, reranker: Reranker | null, s: HybridSearch): Promise<Hit[]> {
  const queries = s.queries.map((q) => q.trim()).filter(Boolean);
  const pool = s.candidates ?? Math.max(40, s.limit * 3);
  const vectors = await embedder.embed(queries, "query");
  const lists: string[][] = [];
  for (const [i, query] of queries.entries()) {
    lists.push(await bm25(sql, s, query, 50), await nearest(sql, s, vectors[i], 50));
  }
  const fused = [...rrf(lists)].sort((a, b) => b[1] - a[1]).slice(0, pool);
  if (!fused.length) return [];

  const { rows } = await sql.query<{ id: string; search_text: string; embedding: string | null }>(
    `select id, search_text, embedding::text as embedding from ${s.table} where id = any($1)`,
    [fused.map(([id]) => id)],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  const docs = fused.map(([id]) => byId.get(id)!).filter(Boolean);

  let relevance: number[];
  if (reranker) {
    const perQuery = await Promise.all(queries.map((q) => reranker.score(q, docs.map((d) => d.search_text))));
    const raw = docs.map((_, i) => Math.max(...perQuery.map((scores) => scores[i])));
    // Cross-encoder logits are often all negative, so scale them across this pool rather than squashing each one.
    const lo = Math.min(...raw);
    const span = Math.max(...raw) - lo;
    relevance = raw.map((r) => (span ? (r - lo) / span : 1));
  } else {
    const top = fused[0][1];
    relevance = fused.map(([, score]) => score / top);
  }

  const picked = mmr(
    docs.map((d, i) => ({ id: d.id, relevance: relevance[i], embedding: d.embedding ? JSON.parse(d.embedding) : [] })),
    s.limit,
    s.diversity ?? 0.7,
  );
  return picked.map(({ id, relevance }) => ({ id, relevance: Math.round(relevance * 1000) / 1000 }));
}
