import assert from "node:assert/strict";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EMBEDDING_DIMS, SCHEMA, copyDb, databaseUrl, openRemoteDb, type Sql } from "./db.js";

test("the hosted database comes from the environment first, then the first line of the data folder's database-url file", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "ra-url-"));
  const saved = process.env.RESUME_AGENT_DATABASE_URL;
  t.after(() => (saved === undefined ? delete process.env.RESUME_AGENT_DATABASE_URL : (process.env.RESUME_AGENT_DATABASE_URL = saved)));
  delete process.env.RESUME_AGENT_DATABASE_URL;
  assert.equal(databaseUrl(home), undefined);
  await writeFile(join(home, "database-url"), "\n");
  assert.equal(databaseUrl(home), undefined);
  await writeFile(join(home, "database-url"), " postgres://file \n# a note\n");
  assert.equal(databaseUrl(home), "postgres://file");
  process.env.RESUME_AGENT_DATABASE_URL = "postgres://env";
  assert.equal(databaseUrl(home), "postgres://env");
});

const memoryDb = async () => {
  const db = await PGlite.create({ extensions: { vector } });
  await db.exec(SCHEMA);
  return db;
};

// An empty Postgres with pgvector; CI starts one as a service on Linux (.github/workflows/test.yml).
const TEST_URL = process.env.RESUME_AGENT_TEST_DATABASE_URL?.trim();

const targets: [string, (() => Promise<Sql & { close(): Promise<void> }>) | undefined][] = [
  ["PGlite", memoryDb],
  ["a Postgres server", TEST_URL ? () => openRemoteDb(TEST_URL) : undefined],
];

for (const [name, open] of targets) {
  test(`copyDb moves a library into ${name} with its arrays, JSON, vectors and missing vectors intact, and a second copy adds nothing`, { skip: !open && "RESUME_AGENT_TEST_DATABASE_URL is not set" }, async () => {
    const from = await memoryDb();
    const to = await open!();
    const { rows: existing } = await to.query<{ n: number }>("select count(*)::int as n from entries");
    assert.equal(existing[0].n, 0, "the target database must start empty");
    const embedding = `[${Array.from({ length: EMBEDDING_DIMS }, (_, i) => ((i % 7) / 10).toFixed(1)).join(",")}]`;
    await from.query("insert into profile (owner, data) values ('local', $1)", [JSON.stringify({ name: "A", tags: ["x", "y"] })]);
    await from.query("insert into roles (id, owner, org, titles, employment) values ('r1', 'local', 'Org', $1, 'contract')", [["Engineer", "Developer"]]);
    await from.query(
      `insert into entries (id, owner, role_id, kind, text, tags, search_text, embedding)
       values ('e1', 'local', 'r1', 'bullet', 'Shipped it', $1, 'Shipped it', $2::vector),
              ('e2', 'local', 'r1', 'bullet', 'Not embedded yet', '{}', 'Not embedded yet', null)`,
      [["api", "postgres"], embedding],
    );
    await from.query(
      `insert into evidence (id, owner, source_type, source_ref, title, metadata, search_text)
       values ('v1', 'local', 'git', 'abc123', 'Commit', $1, 'Commit')`,
      [JSON.stringify(["a", "b"])],
    );

    const pdf = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x0a]);
    await from.query("insert into documents (owner, application_id, file_name, content) values ('local', 'a1', 'resume.pdf', $1)", [pdf]);

    const first = await copyDb(from, to);
    assert.equal(first.profile, 1);
    assert.equal(first.roles, 1);
    assert.equal(first.entries, 2);
    assert.equal(first.evidence, 1);
    const { rows: evidence } = await to.query<{ metadata: unknown }>("select metadata from evidence");
    assert.deepEqual(evidence[0].metadata, ["a", "b"]);
    assert.equal(first.documents, 1);
    const { rows: documents } = await to.query<{ content: Uint8Array }>("select content from documents");
    assert.deepEqual(Buffer.from(documents[0].content), pdf);
    const { rows } = await to.query<{ id: string; tags: string[]; titles: string[]; data: unknown; embedding: string | null }>(
      `select e.id, e.tags, r.titles, p.data, e.embedding::text as embedding
       from entries e join roles r on r.id = e.role_id cross join profile p order by e.id`,
    );
    assert.deepEqual(rows[0].tags, ["api", "postgres"]);
    assert.deepEqual(rows[0].titles, ["Engineer", "Developer"]);
    assert.deepEqual(rows[0].data, { name: "A", tags: ["x", "y"] });
    const { rows: original } = await from.query<{ embedding: string }>("select embedding::text as embedding from entries where id = 'e1'");
    assert.equal(rows[0].embedding, original[0].embedding);
    assert.equal(rows[1].embedding, null);

    const second = await copyDb(from, to);
    assert.equal(Object.values(second).reduce((a, b) => a + b, 0), 0);
    await from.close();
    await to.close();
  });
}
