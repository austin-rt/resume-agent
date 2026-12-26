// node rerank.mjs <n> <batch> <parallel queries> <arena on|off> <words> : prints scores to a file, time -l gives the peak.
import { writeFileSync } from "node:fs";
import { text, queries } from "./texts.mjs";
const [n, batch, par, arena, words, pattern = "on"] = process.argv.slice(2);
const { AutoTokenizer, AutoModelForSequenceClassification } = await import("../server/node_modules/@huggingface/transformers/dist/transformers.node.mjs");
const M = "Xenova/ms-marco-MiniLM-L-6-v2";
const tok = await AutoTokenizer.from_pretrained(M);
const model = await AutoModelForSequenceClassification.from_pretrained(M, { dtype: "q8", session_options: { enableCpuMemArena: arena !== "off", enableMemPattern: pattern !== "off" } });
const docs = Array.from({ length: +n }, (_, i) => text(i, +words || 100 + (i * 37) % 450));
async function score(q) {
  const out = [];
  for (let i = 0; i < docs.length; i += +batch) {
    const d = docs.slice(i, i + +batch);
    const { logits } = await model(tok(new Array(d.length).fill(q), { text_pair: d, padding: true, truncation: true }));
    out.push(...logits.tolist().map((r) => r[0]));
  }
  return out;
}
const t = Date.now();
const qs = queries.slice(0, Math.abs(+par) || 1);
let res = [];
if (+par > 0) res = await Promise.all(qs.map(score)); else for (const q of qs) res.push(await score(q));
console.log(`n=${n} batch=${batch} par=${par} arena=${arena} pattern=${pattern} words=${words} ms=${Date.now() - t}`);
writeFileSync(`scores-${n}-${batch}-${par}-${arena}-${words}-${pattern}.json`, JSON.stringify(res));
