/** Reciprocal rank fusion: merges ranked id lists by position, so lists scored on different scales combine fairly. */
export function rrf(lists: string[][], k = 60): Map<string, number> {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, rank) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank + 1)));
  }
  return scores;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export interface Candidate {
  id: string;
  relevance: number;
  embedding: number[];
}

/**
 * Maximal marginal relevance: picks items that are relevant and unlike those already picked,
 * so near-duplicates do not fill every slot. lambda 1 is pure relevance, 0 pure diversity.
 */
export function mmr(candidates: Candidate[], limit: number, lambda = 0.7): Candidate[] {
  const pool = [...candidates];
  const picked: Candidate[] = [];
  while (picked.length < limit && pool.length) {
    let best = 0;
    let bestScore = -Infinity;
    pool.forEach((c, i) => {
      const redundancy = picked.length ? Math.max(...picked.map((p) => cosine(c.embedding, p.embedding))) : 0;
      const score = lambda * c.relevance - (1 - lambda) * redundancy;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    picked.push(pool.splice(best, 1)[0]);
  }
  return picked;
}
