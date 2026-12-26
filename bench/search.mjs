// node search.mjs <server dist dir> <db dir> add|search [limit] [queries] [out]
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { text, queries } from "./texts.mjs";
const [dist, dir, what, limit, nq, out] = process.argv.slice(2);
const load = (f) => import(pathToFileURL(resolve(dist, f)).href);
const { openLocalDb } = await load("db.js"), { createStore } = await load("store.js"), { localEmbedder, localReranker } = await load("models.js");
const store = createStore(await openLocalDb(dir), localEmbedder(), localReranker());
const t = Date.now();
if (what === "add") {
  for (let i = 0; i < 330; i += 10)
    await store.addEvidence(Array.from({ length: 10 }, (_, k) => ({ source_type: "email", source_ref: `m${i + k}`, title: `Message ${i + k}`, body: text(i + k, 500) })));
} else {
  const hits = await store.searchEvidence({ queries: queries.slice(0, +nq), ...(+limit ? { limit: +limit } : {}) });
  const items = await store.getEvidence(hits.map((h) => h.id));
  writeFileSync(out, JSON.stringify(hits.map((h, i) => [items[i].source_ref, h.relevance])));
}
console.log(`${what} limit=${limit} queries=${nq} ms=${Date.now() - t}`);
process.exit();
