import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f)));
a.forEach((x, q) => {
  const y = b[q]; const rank = (s) => s.map((_, i) => i).sort((i, j) => s[j] - s[i]);
  const rx = rank(x), ry = rank(y); const top = (k) => rx.slice(0, k).filter((i) => ry.slice(0, k).includes(i)).length;
  console.log(`q${q} max diff ${Math.max(...x.map((v, i) => Math.abs(v - y[i]))).toFixed(4)} span ${(Math.max(...x) - Math.min(...x)).toFixed(2)} same order ${rx.join() === ry.join()} top10 shared ${top(10)} top20 ${top(20)}`);
});
