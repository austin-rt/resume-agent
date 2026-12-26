// node peak.mjs <dist> <db dir> add|search <words, 0 for mixed> [queries] [limit]
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { text, queries } from "./texts.mjs";
const [dist, dir, what, words, nq = 5, limit = 100] = process.argv.slice(2);
const load = (f) => import(pathToFileURL(resolve(dist, f)).href);
const { openLocalDb } = await load("db.js"), { createStore } = await load("store.js"), { localEmbedder, localReranker } = await load("models.js");
const store = createStore(await openLocalDb(dir), localEmbedder(), process.env.NO_RERANK ? null : localReranker());
const body = (i) => text(i, +words || 20 + (i * 37) % 480);
const t = Date.now();
if (what === "add") for (let i = 0; i < 330; i += 30)
  await store.addEvidence(Array.from({ length: 30 }, (_, k) => ({ source_type: "email", source_ref: `m${i + k}`, title: `Message ${i + k}`, body: body(i + k) })));
else await store.searchEvidence({ queries: queries.slice(0, +nq), limit: +limit });
console.log(`${what} words=${words} queries=${nq} limit=${limit} ms=${Date.now() - t}`);
process.exit();
