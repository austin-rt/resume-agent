import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f)));
for (const k of Object.keys(b)) console.log(k, `(${b[k].length} hits):`, a[k] ? (JSON.stringify(a[k]) === JSON.stringify(b[k]) ? "SAME" : "DIFFERENT") : "only after");
