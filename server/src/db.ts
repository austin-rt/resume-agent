import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import pg from "pg";
import { withLock } from "./lock.js";

/** The subset of a Postgres client the store needs. PGlite locally; a hosted Postgres client can match it. */
export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(text: string): Promise<unknown>;
}

export const EMBEDDING_DIMS = 384;


/** The hosted database to use, if any: RESUME_AGENT_DATABASE_URL, else the first line of `database-url` in the data folder. */
export function databaseUrl(home: string): string | undefined {
  const fromEnv = process.env.RESUME_AGENT_DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;
  try {
    return readFileSync(join(home, "database-url"), "utf8").split("\n")[0].trim() || undefined;
  } catch {
    return undefined;
  }
}

export const SCHEMA = `
create extension if not exists vector;

create table if not exists profile (
  owner text primary key,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists roles (
  id text primary key,
  owner text not null,
  org text not null,
  titles text[] not null,
  start_month text,
  end_month text,
  location text,
  employment text not null,
  context text,
  created_at timestamptz not null default now()
);
create index if not exists roles_owner on roles (owner);

create table if not exists entries (
  id text primary key,
  owner text not null,
  role_id text references roles (id) on delete set null,
  kind text not null,
  text text not null,
  message text,
  tags text[] not null default '{}',
  numbers text not null default 'none',
  source text,
  status text not null default 'draft',
  search_text text not null,
  tsv tsvector generated always as (to_tsvector('english', search_text)) stored,
  embedding vector(${EMBEDDING_DIMS}),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entries_owner on entries (owner);
create index if not exists entries_tsv on entries using gin (tsv);
create index if not exists entries_embedding on entries using hnsw (embedding vector_cosine_ops);

create table if not exists evidence (
  id text primary key,
  owner text not null,
  source_type text not null,
  source_ref text not null,
  org text,
  occurred_at timestamptz,
  title text not null,
  body text,
  metadata jsonb not null default '{}',
  search_text text not null,
  tsv tsvector generated always as (to_tsvector('english', search_text)) stored,
  embedding vector(${EMBEDDING_DIMS}),
  created_at timestamptz not null default now(),
  unique (owner, source_type, source_ref)
);
create index if not exists evidence_owner on evidence (owner);
create index if not exists evidence_tsv on evidence using gin (tsv);
create index if not exists evidence_embedding on evidence using hnsw (embedding vector_cosine_ops);

create table if not exists applications (
  id text primary key,
  owner text not null,
  company text not null,
  role text not null,
  url text,
  listing text,
  analysis text,
  resume_md text,
  resume_html text,
  cover_letter text,
  notes text,
  status text not null default 'decoded',
  fit text,
  verdict text,
  method text,
  follow_up text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists applications_owner on applications (owner);

create table if not exists documents (
  owner text not null,
  application_id text not null,
  file_name text not null,
  content bytea not null,
  created_at timestamptz not null default now(),
  primary key (owner, application_id, file_name)
);
`;

/** Opens a local PGlite database (in memory when dataDir is undefined) with the schema applied. */
export async function openLocalDb(dataDir?: string): Promise<Sql & { close(): Promise<void> }> {
  const db = await PGlite.create(dataDir, { extensions: { vector } });
  await db.exec(SCHEMA);
  return db;
}

/**
 * Runs `fn` against the database in `dataDir` while holding `<dataDir>.lock`. PGlite is one process
 * per folder: two processes with the same folder open overwrite each other's pages. So each call
 * opens, works and closes, and concurrent agents on one machine take turns.
 */
export async function withLocalDb<T>(dataDir: string, fn: (sql: Sql) => Promise<T>): Promise<T> {
  return withLock(`${dataDir}.lock`, async () => {
    const db = await openLocalDb(dataDir);
    try {
      return await fn(db);
    } finally {
      await db.close();
    }
  });
}


/**
 * A hosted Postgres with pgvector (Supabase, Neon, a home server), shared by every call in this process.
 * Postgres handles concurrent sessions itself, so no lock file is taken.
 */
export async function openRemoteDb(url: string, setup = true): Promise<Sql & { close(): Promise<void> }> {
  const pool = new pg.Pool({ connectionString: url, max: 4, idleTimeoutMillis: 30_000 });
  const db = {
    query: async <T = Record<string, unknown>>(text: string, params?: unknown[]) =>
      ({ rows: (await pool.query(text, params)).rows as T[] }),
    exec: (text: string) => pool.query(text),
    close: () => pool.end(),
  };
  if (setup) await db.exec(SCHEMA);
  return db;
}

/** Runs `fn` against the hosted database named by `url`, whose schema the server set up at start. */
export async function withRemoteDb<T>(url: string, fn: (sql: Sql) => Promise<T>): Promise<T> {
  const db = await openRemoteDb(url, false);
  try {
    return await fn(db);
  } finally {
    await db.close();
  }
}

const TABLES = [...SCHEMA.matchAll(/create table if not exists (\w+)/g)].map((m) => m[1]);

/**
 * Copies every row of the store's tables from one database to another, in schema order so references
 * resolve, to move a library from this machine to a hosted database or back. A row whose key is already
 * there is left as it is, so the copy can be run again safely.
 */
export async function copyDb(from: Sql, to: Sql): Promise<Record<string, number>> {
  const copied: Record<string, number> = {};
  for (const table of TABLES) {
    const { rows: cols } = await from.query<{ column_name: string; udt_name: string }>(
      `select column_name, udt_name from information_schema.columns
       where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER' order by ordinal_position`,
      [table],
    );
    const names = cols.map((c) => c.column_name);
    const { rows } = await from.query<Record<string, unknown>>(`select ${names.join(", ")} from ${table}`);
    let n = 0;
    for (const row of rows) {
      // A driver sends a JS array or string as a Postgres array or text, so jsonb values go as JSON text.
      const values = cols.map(({ column_name, udt_name }) => {
        const v = row[column_name];
        return udt_name === "jsonb" ? JSON.stringify(v) : v;
      });
      const { rows: inserted } = await to.query(
        `insert into ${table} (${names.join(", ")}) values (${names.map((_, i) => `$${i + 1}`).join(", ")}) on conflict do nothing returning 1`,
        values,
      );
      n += inserted.length;
    }
    copied[table] = n;
  }
  return copied;
}
