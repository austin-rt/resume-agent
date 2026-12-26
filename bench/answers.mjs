// node answers.mjs <server dir> <home> <out> [big]: calls the MCP server as an agent does and writes its answers.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { text, queries as all } from "./texts.mjs";
const queries = all.slice(0, 5);
const [server, home, out, big] = process.argv.slice(2);
const sdk = (f) => import(pathToFileURL(resolve(server, "node_modules/@modelcontextprotocol/sdk/dist/esm/client", f)).href);
const { Client } = await sdk("index.js"), { StdioClientTransport } = await sdk("stdio.js");
const client = new Client({ name: "bench", version: "1" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(server, "dist/mcp.js")], env: { ...process.env, RESUME_AGENT_HOME: resolve(home) } }));
const call = async (name, args) => {
  const t = Date.now();
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 1200000 });
  console.log(`${name} limit=${args.limit ?? "-"} queries=${args.queries?.length ?? "-"} ms=${Date.now() - t}${r.isError ? " ERROR " + r.content[0].text : ""}`);
  return JSON.parse(r.content[0].text);
};
const words = (i) => (i < 200 ? 500 : 30 + (i * 37) % 400);
for (const at of [0, 100, 200]) await call("evidence_add", { items: Array.from({ length: 100 }, (_, k) => ({ source_type: "email", source_ref: `m${at + k}`, title: `Message ${at + k}`, body: text(at + k, words(at + k)) })) });
for (let i = 0; i < 60; i++) await call("library_save", { id: `e${i}`, kind: "bullet", text: text(1000 + i, 15 + (i % 30)) });
const answers = {};
const evidence = async (key, args) => {
  const hits = await call("evidence_search", args);
  const items = await call("evidence_get", { ids: hits.map((h) => h.id) });
  answers[key] = hits.map((h) => [items.find((i) => i.id === h.id).source_ref, h.relevance]);
};
await evidence("evidence default, 1 query", { queries: queries.slice(0, 1) });
await evidence("evidence default, 5 queries", { queries });
await evidence("evidence limit 100, 1 query", { queries: queries.slice(1, 2), limit: 100 });
answers["library default, 5 queries"] = await call("library_search", { queries });
answers["library limit 50, 5 queries"] = await call("library_search", { queries, limit: 50 });
if (big) await evidence("evidence limit 100, 5 queries", { queries, limit: 100 });
writeFileSync(out, JSON.stringify(answers));
await client.close();
