import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { runInChild } from "./child.js";
import { EMBEDDING_DIMS, openLocalDb } from "./db.js";
import { inBatches, type Embedder } from "./models.js";
import { withLock } from "./lock.js";
import { splitSections } from "./markdown.js";
import { mmr, rrf } from "./rank.js";
import { bm25 } from "./search.js";
import { createStore } from "./store.js";
import { checkTimeline } from "./timeline.js";

/** Bag-of-words hashed into the embedding size: deterministic, no model download. */
const fakeEmbedder: Embedder = {
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array(EMBEDDING_DIMS).fill(0);
      for (const w of t.toLowerCase().match(/[a-z]+/g) ?? []) {
        let h = 0;
        for (const c of w) h = (h * 31 + c.charCodeAt(0)) % EMBEDDING_DIMS;
        v[h] += 1;
      }
      v[0] += 0.001;
      return v;
    });
  },
};

test("rrf rewards items ranked high in several lists over one list's top item", () => {
  const scores = rrf([["a", "b"], ["b", "c"]]);
  assert.ok(scores.get("b")! > scores.get("a")!);
  assert.ok(scores.get("a")! > scores.get("c")!);
});

test("mmr skips a near-duplicate of an item already picked", () => {
  const picked = mmr([
    { id: "a", relevance: 1, embedding: [1, 0] },
    { id: "a-copy", relevance: 0.95, embedding: [1, 0.01] },
    { id: "b", relevance: 0.6, embedding: [0, 1] },
  ], 2);
  assert.deepEqual(picked.map((p) => p.id), ["a", "b"]);
});

test("timeline reports uncovered months", () => {
  const r = checkTimeline([
    { label: "A", start: "2023-01", end: "2023-03", fullTime: true },
    { label: "B", start: "2023-06", fullTime: true },
  ], "2023-08");
  assert.deepEqual(r.gaps, ["2023-04", "2023-05"]);
  assert.equal(r.ok, false);
});

test("timeline allows a one-month full-time handover but not a longer overlap", () => {
  const handover = checkTimeline([
    { label: "A", start: "2023-01", end: "2023-06", fullTime: true },
    { label: "B", start: "2023-06", fullTime: true },
  ], "2023-08");
  assert.equal(handover.ok, true);
  const overlap = checkTimeline([
    { label: "A", start: "2023-01", end: "2023-08", fullTime: true },
    { label: "B", start: "2023-06", fullTime: true },
  ], "2023-08");
  assert.deepEqual(overlap.fullTimeOverlap, ["2023-06", "2023-07", "2023-08"]);
});

test("timeline flags a month showing three roles", () => {
  const r = checkTimeline([
    { label: "A", start: "2023-01", fullTime: true },
    { label: "B", start: "2023-01", fullTime: false },
    { label: "C", start: "2023-02", fullTime: false },
  ], "2023-02");
  assert.deepEqual(r.crowded, ["2023-02"]);
});

test("bm25 ranks the rare matching term above a common one", async () => {
  const sql = await openLocalDb();
  const store = createStore(sql, fakeEmbedder, null, "me");
  // Without the rare-term weight, the doubled common term would outrank the single rare one.
  for (const text of ["react react dashboard", "react forms", "react tables", "graphql gateway"]) await store.saveEntry({ kind: "bullet", text });
  const ids = await bm25(sql, { table: "entries", where: "owner = $1", params: ["me"], queries: [], limit: 3 }, "react graphql", 3);
  const [first] = await store.getEntries([ids[0]]);
  assert.equal(first.text, "graphql gateway");
});

test("one owner never sees another owner's entries", async () => {
  const sql = await openLocalDb();
  const mine = createStore(sql, fakeEmbedder, null, "me");
  const theirs = createStore(sql, fakeEmbedder, null, "them");
  const { id } = await theirs.saveEntry({ kind: "bullet", text: "checkout rebuild" });
  assert.deepEqual(await mine.searchLibrary({ queries: ["checkout rebuild"] }), []);
  assert.deepEqual(await mine.getEntries([id]), []);
  await assert.rejects(mine.saveEntry({ id, kind: "bullet", text: "taken over" }));
});

test("library_get returns entries in the order asked for", async () => {
  const sql = await openLocalDb();
  const store = createStore(sql, fakeEmbedder, null);
  const a = await store.saveEntry({ kind: "bullet", text: "first" });
  const b = await store.saveEntry({ kind: "bullet", text: "second" });
  assert.deepEqual((await store.getEntries([b.id, a.id])).map((e) => e.text), ["second", "first"]);
});

test("updating an application changes only the fields given", async () => {
  const sql = await openLocalDb();
  const store = createStore(sql, fakeEmbedder, null);
  const { id } = await store.saveApplication({ company: "Globex", role: "Engineer", listing: "the listing" });
  await store.saveApplication({ id, status: "applied" });
  const app = await store.getApplication(id);
  assert.equal(app?.status, "applied");
  assert.equal(app?.listing, "the listing");
});

test("re-adding evidence with the same reference refreshes it instead of duplicating", async () => {
  const sql = await openLocalDb();
  const store = createStore(sql, fakeEmbedder, null);
  const item = { source_type: "commit", source_ref: "repo@abc", title: "old title" };
  await store.addEvidence([item]);
  await store.addEvidence([{ ...item, title: "new title" }]);
  const { rows } = await sql.query<{ title: string }>("select title from evidence");
  assert.deepEqual(rows.map((r) => r.title), ["new title"]);
});

test("a document saved again under the same name replaces the first, and reads back byte for byte", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  const bytes = (b: number[]) => Buffer.from(b).toString("base64");
  await store.saveDocument({ application_id: "a1", file_name: "resume.pdf", content_base64: bytes([1, 2, 3]) });
  await store.saveDocument({ application_id: "a1", file_name: "resume.pdf", content_base64: bytes([0, 255, 9]) });
  assert.equal((await store.getDocument("a1", "resume.pdf")).content_base64, bytes([0, 255, 9]));
  assert.deepEqual((await store.listDocuments("a1")).map((d) => [d.file_name, d.bytes]), [["resume.pdf", 3]]);
});

test("reading a document that was never saved is refused", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await assert.rejects(store.getDocument("a1", "missing.pdf"), /No document missing\.pdf/);
});

test("npx with only the package name starts the MCP server, whatever other commands the package adds", async () => {
  // npx runs the bin named after the unscoped package when a package has several.
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.bin[pkg.name.split("/").pop()], "dist/mcp.js");
});

test("a new application without company and role is refused", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await assert.rejects(store.saveApplication({ listing: "only a listing" }), /needs company and role/);
});

test("hybrid search follows the reranker even when all its scores are negative", async () => {
  const sql = await openLocalDb();
  // Prefers whichever text contains "pick", with every score below zero like a real cross-encoder's.
  const reranker = { score: async (_q: string, docs: string[]) => docs.map((d) => (d.includes("pick") ? -2 : -9)) };
  const store = createStore(sql, fakeEmbedder, reranker);
  await store.saveEntry({ kind: "bullet", text: "checkout rebuild checkout" });
  const { id } = await store.saveEntry({ kind: "bullet", text: "checkout pick" });
  const [top] = await store.searchLibrary({ queries: ["checkout"], limit: 1 });
  assert.equal(top.id, id);
  assert.equal(top.relevance, 1);
});

test("a reranked search with one candidate reports it as fully relevant", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, { score: async (_q: string, docs: string[]) => docs.map(() => -9) });
  await store.saveEntry({ kind: "bullet", text: "only one" });
  const [hit] = await store.searchLibrary({ queries: ["only one"] });
  assert.equal(hit.relevance, 1);
});

test("hybrid search with only blank queries returns nothing", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await store.saveEntry({ kind: "bullet", text: "anything" });
  assert.deepEqual(await store.searchLibrary({ queries: ["  "] }), []);
});

test("an entry is found by its role's title and organization, not only its own words", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  const role = await store.saveRole({ org: "Initech", titles: ["Staff Engineer"], start_month: "2020-01", employment: "full-time" });
  const { id } = await store.saveEntry({ role_id: role.id, kind: "bullet", text: "shipped billing" });
  // Without the role's words in its index, this one would win on "billing" alone.
  await store.saveEntry({ kind: "bullet", text: "billing billing" });
  const [hit] = await store.searchLibrary({ queries: ["Initech billing"] });
  assert.equal(hit.id, id);
});

test("an entry naming an unknown role is refused", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await assert.rejects(store.saveEntry({ role_id: "missing", kind: "bullet", text: "x" }), /No role missing/);
});

test("one owner cannot update another owner's role", async () => {
  const sql = await openLocalDb();
  const theirs = await createStore(sql, fakeEmbedder, null, "them").saveRole({ org: "A", titles: ["T"], start_month: "2020-01", employment: "full-time" });
  const mine = createStore(sql, fakeEmbedder, null, "me");
  await assert.rejects(mine.saveRole({ ...theirs, org: "Hijacked" }));
  assert.deepEqual(await mine.listRoles(), []);
});

test("profile updates merge, replacing only the keys given", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await store.updateProfile({ name: "Sam", pay_floor: 80000 });
  await store.updateProfile({ pay_floor: 90000 });
  assert.deepEqual(await store.getProfile(), { name: "Sam", pay_floor: 90000 });
});

test("the library index filters by status", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await store.saveEntry({ kind: "bullet", text: "draft one" });
  const { id } = await store.saveEntry({ kind: "bullet", text: "approved one", status: "confirmed" });
  assert.deepEqual((await store.libraryIndex({ status: "confirmed" })).map((e) => e.id), [id]);
});

test("evidence search keeps to the source types and dates asked for", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await store.addEvidence([
    { source_type: "commit", source_ref: "1", title: "checkout fix", occurred_at: "2024-01-10" },
    { source_type: "email", source_ref: "2", title: "checkout fix", occurred_at: "2024-01-10" },
    { source_type: "commit", source_ref: "3", title: "checkout fix", occurred_at: "2022-01-10" },
  ]);
  const hits = await store.searchEvidence({ queries: ["checkout fix"], source_types: ["commit"], from: "2023-01-01" });
  const items = await store.getEvidence(hits.map((h) => h.id));
  assert.deepEqual(items.map((i) => i.source_ref), ["1"]);
});

test("timeline treats an open role as running to today and rejects a malformed month", () => {
  assert.deepEqual(checkTimeline([{ label: "A", start: "2023-01", end: "2023-02", fullTime: true }], "2023-04").gaps, ["2023-03", "2023-04"]);
  assert.equal(checkTimeline([], "2023-04").ok, true);
  assert.throws(() => checkTimeline([{ label: "A", start: "Jan 2023", fullTime: true }], "2023-04"), /YYYY-MM/);
});

test("deleting removes only the owner's own entry", async () => {
  const sql = await openLocalDb();
  const { id } = await createStore(sql, fakeEmbedder, null, "them").saveEntry({ kind: "bullet", text: "theirs" });
  assert.equal(await createStore(sql, fakeEmbedder, null, "me").deleteEntry(id), false);
  assert.equal(await createStore(sql, fakeEmbedder, null, "them").deleteEntry(id), true);
});

test("the tracker lists only the owner's applications", async () => {
  const sql = await openLocalDb();
  await createStore(sql, fakeEmbedder, null, "them").saveApplication({ company: "A", role: "R" });
  const mine = createStore(sql, fakeEmbedder, null, "me");
  await mine.saveApplication({ company: "B", role: "R" });
  assert.deepEqual((await mine.listApplications()).map((a) => a.company), ["B"]);
});

test("deleting a role keeps its entries, detached, and never touches another owner's role", async () => {
  const sql = await openLocalDb();
  const store = createStore(sql, fakeEmbedder, null, "me");
  const role = await store.saveRole({ org: "A", titles: ["T"], employment: "education" });
  const { id } = await store.saveEntry({ role_id: role.id, kind: "education", text: "B.S." });
  assert.equal(await createStore(sql, fakeEmbedder, null, "them").deleteRole(role.id!), false);
  assert.equal(await store.deleteRole(role.id!), true);
  const [entry] = await store.getEntries([id]);
  assert.equal(entry.role_id, null);
});

test("updating a role changes only the fields sent", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  const role = await store.saveRole({ org: "A", titles: ["T"], start_month: "2022-03", employment: "full-time" });
  const updated = await store.saveRole({ id: role.id, context: "Retail, team of six" });
  assert.equal(updated.start_month, "2022-03");
  assert.equal(updated.context, "Retail, team of six");
});

test("a new role without org, titles and employment is refused", async () => {
  const store = createStore(await openLocalDb(), fakeEmbedder, null);
  await assert.rejects(store.saveRole({ org: "A", titles: [] , employment: "full-time" }), /needs org, titles and employment/);
});

test("markdown splits at each heading, keeps the preamble and drops empty sections", () => {
  const md = "intro line\n## Impact\nshipped search\n## Empty\n\n## Stories\nSTAR one";
  assert.deepEqual(splitSections(md), [
    { heading: "Introduction", body: "intro line" },
    { heading: "Impact", body: "shipped search" },
    { heading: "Stories", body: "STAR one" },
  ]);
});

test("markdown splits on a custom heading pattern only", () => {
  const md = "### A\none\n## not a split\n### B\ntwo";
  assert.deepEqual(splitSections(md, "^### ").map((s) => s.heading), ["A", "B"]);
});

test("the lock makes a second caller wait until the first is done", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "ra-lock-")), "db.lock");
  const order: string[] = [];
  const slow = withLock(path, async () => { order.push("a start"); await new Promise((r) => setTimeout(r, 300)); order.push("a end"); });
  await new Promise((r) => setTimeout(r, 20));
  await withLock(path, async () => { order.push("b"); });
  await slow;
  assert.deepEqual(order, ["a start", "a end", "b"]);
});

test("the lock takes over from a process that has exited", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "ra-lock-")), "db.lock");
  await writeFile(path, "2147483646");
  assert.equal(await withLock(path, async () => "ran", 1000), "ran");
});

test("the lock gives up on a holder that is still running", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "ra-lock-")), "db.lock");
  await writeFile(path, String(process.pid));
  await assert.rejects(withLock(path, async () => "ran", 300), /is held by process/);
});

test("the lock is released when the work fails", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "ra-lock-")), "db.lock");
  await assert.rejects(withLock(path, async () => { throw new Error("boom"); }), /boom/);
  assert.equal(await withLock(path, async () => "ran", 300), "ran");
});

test("mmr treats an item with no embedding as unlike everything", () => {
  const picked = mmr([
    { id: "a", relevance: 1, embedding: [1, 0] },
    { id: "none", relevance: 0.5, embedding: [] },
    { id: "same-as-a", relevance: 0.4, embedding: [1, 0] },
  ], 2);
  assert.deepEqual(picked.map((p) => p.id), ["a", "none"]);
});

/** Starts the MCP server on a folder of its own and calls its tools the way an agent does. */
async function startServer(t: TestContext) {
  const client = new Client({ name: "test", version: "1" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./mcp.js", import.meta.url))],
    env: { ...process.env as Record<string, string>, RESUME_AGENT_HOME: await mkdtemp(join(tmpdir(), "ra-home-")) },
  });
  await client.connect(transport);
  t.after(() => client.close());
  return {
    pid: transport.pid!,
    call: async (name: string, args: Record<string, unknown> = {}) => {
      // The first call that needs a model downloads it, which can take more than the default minute.
      const { isError, content } = await client.callTool({ name, arguments: args }, undefined, { timeout: 5 * 60_000 });
      return { isError: isError ?? false, text: (content as { text: string }[])[0].text };
    },
  };
}

test("the server gives a call's memory back once it has answered", async (t) => {
  const server = await startServer(t);
  const megabytes = () => Number(execFileSync("ps", ["-o", "rss=", "-p", String(server.pid)]).toString()) / 1024;
  const idle = megabytes();
  for (let i = 0; i < 10; i++) await server.call("profile_get");
  const grown = megabytes() - idle;
  assert.ok(grown < 100, `grew by ${Math.round(grown)} MB`);
});

test("the server keeps what one call saved for the next", async (t) => {
  const server = await startServer(t);
  await server.call("profile_update", { patch: { name: "Sam" } });
  assert.deepEqual(JSON.parse((await server.call("profile_get")).text), { name: "Sam" });
});

test("a long list goes to a model in batches and comes back whole and in order", async () => {
  const batches: string[][] = [];
  const answers = await inBatches(["a", "b", "c", "d", "e"], 2, async (batch) => {
    batches.push(batch);
    return batch.map((item) => item.toUpperCase());
  });
  assert.deepEqual(batches, [["a", "b"], ["c", "d"], ["e"]]);
  assert.deepEqual(answers, ["A", "B", "C", "D", "E"]);
});

test("the real models find a saved entry by its meaning", async (t) => {
  const server = await startServer(t);
  await server.call("library_save", { kind: "bullet", text: "Rebuilt the checkout page in React" });
  const saved = JSON.parse((await server.call("library_save", { kind: "bullet", text: "Tuned slow Postgres queries" })).text);
  const [top] = JSON.parse((await server.call("library_search", { queries: ["database performance"] })).text);
  assert.equal(top.id, saved.id);
});

/** An Intel Mac runs the models on WebAssembly, which cannot take more than 4 GB. */
const CAPPED = process.platform === "darwin" && process.arch === "x64";

/** Runs `call` on the models module in a process of its own, with 200 full-length `texts`, and returns its peak memory in MB. */
async function peakMegabytes(call: string): Promise<number> {
  const path = join(await mkdtemp(join(tmpdir(), "ra-peak-")), "peak.mjs");
  await writeFile(path, `
    const models = await import(${JSON.stringify(new URL("./models.js", import.meta.url).href)});
    const texts = Array.from({ length: 200 }, (_, i) => ("item " + i + " checkout release ").repeat(150));
    await models.${call};
    // String, since the test runner forces color under a terminal and a logged number comes back wrapped in color codes.
    console.log(String(process.resourceUsage().maxRSS / 1024));
    process.exit();`);
  return Number(execFileSync(process.execPath, [path], { stdio: ["ignore", "pipe", "inherit"] }).toString());
}

test("ranking many long texts stays under 4 GB", { skip: CAPPED }, async () => {
  const peak = await peakMegabytes(`localReranker().score("checkout", texts)`);
  assert.ok(peak < 4096, `took ${Math.round(peak)} MB`);
});

test("embedding many long texts stays under 4 GB", { skip: CAPPED }, async () => {
  const peak = await peakMegabytes(`localEmbedder().embed(texts, "document")`);
  assert.ok(peak < 4096, `took ${Math.round(peak)} MB`);
});

test("the server answers a refused call with its reason", async (t) => {
  const server = await startServer(t);
  assert.deepEqual(await server.call("application_save", { id: "missing", status: "applied" }), { isError: true, text: "No application missing" });
});

test("a call whose process dies fails instead of waiting forever", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "ra-child-")), "dies.mjs");
  await writeFile(path, "process.once('message', () => process.exit(1));");
  await assert.rejects(runInChild(pathToFileURL(path), {}), /ended without answering/);
});
