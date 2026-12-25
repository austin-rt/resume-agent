import { randomUUID } from "node:crypto";
import type { Sql } from "./db.js";
import type { Embedder, Reranker } from "./models.js";
import { hybridSearch } from "./search.js";

export const ENTRY_KINDS = ["bullet", "story", "project", "summary", "skill", "education"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

/** org, titles and employment are required to create a role; an update sends only what changes. */
export interface Role {
  id?: string;
  org?: string;
  /** The exact title first, then any variants the person approved. */
  titles?: string[];
  /** Empty only when the source gives no date, such as a degree listed without years. */
  start_month?: string | null;
  end_month?: string | null;
  location?: string | null;
  employment?: string;
  context?: string | null;
}

export interface Entry {
  id?: string;
  role_id?: string | null;
  kind: EntryKind;
  text: string;
  message?: string | null;
  tags?: string[];
  numbers?: "confirmed" | "estimate" | "none";
  source?: string | null;
  status?: "draft" | "confirmed";
}

export interface EvidenceItem {
  source_type: string;
  source_ref: string;
  org?: string | null;
  occurred_at?: string | null;
  title: string;
  body?: string | null;
  metadata?: Record<string, unknown>;
}

export interface Application {
  id?: string;
  /** Required to create; optional on update. */
  company?: string;
  role?: string;
  url?: string | null;
  listing?: string | null;
  analysis?: string | null;
  resume_md?: string | null;
  resume_html?: string | null;
  cover_letter?: string | null;
  notes?: string | null;
  status?: string;
  fit?: string | null;
  verdict?: string | null;
  method?: string | null;
  follow_up?: string | null;
  /** The queue section a listing waits in, such as frontend, fullstack or analyst. */
  track?: string | null;
}

export interface QueuedListing {
  company: string;
  role: string;
  url: string;
  track?: string | null;
  notes?: string | null;
}

const ROLE_FIELDS = ["org", "titles", "start_month", "end_month", "location", "employment", "context"] as const;

const APPLICATION_FIELDS = [
  "company", "role", "url", "listing", "analysis", "resume_md", "resume_html", "cover_letter",
  "notes", "status", "fit", "verdict", "method", "follow_up", "track",
] as const;

const toVector = (v: number[]) => `[${v.join(",")}]`;

/** Everything one person's agent reads and writes. Every query is scoped to `owner`. */
export function createStore(sql: Sql, embedder: Embedder, reranker: Reranker | null, owner = "local") {
  async function roleContext(roleId: string | null | undefined): Promise<string> {
    if (!roleId) return "";
    const { rows } = await sql.query<{ org: string; titles: string[] }>(
      "select org, titles from roles where id = $1 and owner = $2",
      [roleId, owner],
    );
    if (!rows[0]) throw new Error(`No role ${roleId}`);
    return `${rows[0].titles[0]}, ${rows[0].org}. `;
  }

  async function queueTracks(): Promise<string[]> {
    const { rows } = await sql.query<{ tracks: unknown }>(
      "select data -> 'queue_tracks' as tracks from profile where owner = $1",
      [owner],
    );
    const tracks = rows[0]?.tracks;
    return Array.isArray(tracks) ? tracks.filter((t): t is string => typeof t === "string") : [];
  }

  return {
    async getProfile(): Promise<Record<string, unknown>> {
      const { rows } = await sql.query<{ data: Record<string, unknown> }>("select data from profile where owner = $1", [owner]);
      return rows[0]?.data ?? {};
    },

    async updateProfile(patch: Record<string, unknown>): Promise<Record<string, unknown>> {
      const { rows } = await sql.query<{ data: Record<string, unknown> }>(
        `insert into profile (owner, data) values ($1, $2)
         on conflict (owner) do update set data = profile.data || excluded.data, updated_at = now()
         returning data`,
        [owner, JSON.stringify(patch)],
      );
      return rows[0].data;
    },

    /** Creates a role, or updates only the fields given when `id` is set. */
    async saveRole(role: Role): Promise<Role> {
      const columns = "id, org, titles, start_month, end_month, location, employment, context";
      const given = ROLE_FIELDS.filter((f) => role[f] !== undefined);
      if (role.id) {
        const { rows } = await sql.query<Role>(
          `update roles set ${given.map((f, i) => `${f} = $${i + 3}`).concat("id = id").join(", ")}
           where id = $1 and owner = $2 returning ${columns}`,
          [role.id, owner, ...given.map((f) => role[f])],
        );
        if (!rows[0]) throw new Error(`No role ${role.id}`);
        return rows[0];
      }
      if (!role.org || !role.titles?.length || !role.employment) throw new Error("A new role needs org, titles and employment.");
      const { rows } = await sql.query<Role>(
        `insert into roles (id, owner, ${given.join(", ")}) values ($1, $2, ${given.map((_, i) => `$${i + 3}`).join(", ")})
         returning ${columns}`,
        [randomUUID(), owner, ...given.map((f) => role[f])],
      );
      return rows[0];
    },

    async listRoles(): Promise<Role[]> {
      const { rows } = await sql.query<Role>(
        `select id, org, titles, start_month, end_month, location, employment, context
         from roles where owner = $1 order by start_month desc nulls last`,
        [owner],
      );
      return rows;
    },

    /** Deletes a role. Its entries stay in the library, detached from it. */
    async deleteRole(id: string): Promise<boolean> {
      const { rows } = await sql.query("delete from roles where owner = $1 and id = $2 returning id", [owner, id]);
      return rows.length > 0;
    },

    async saveEntry(entry: Entry): Promise<{ id: string }> {
      const id = entry.id ?? randomUUID();
      const tags = entry.tags ?? [];
      // Contextual retrieval: the role and message travel with the text into both indexes.
      const searchText = `${await roleContext(entry.role_id)}${entry.text} ${entry.message ?? ""} ${tags.join(" ")}`.trim();
      const [embedding] = await embedder.embed([searchText], "document");
      const { rows } = await sql.query<{ id: string }>(
        `insert into entries (id, owner, role_id, kind, text, message, tags, numbers, source, status, search_text, embedding)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::vector)
         on conflict (id) do update set role_id = $3, kind = $4, text = $5, message = $6, tags = $7, numbers = $8,
           source = $9, status = $10, search_text = $11, embedding = $12::vector, updated_at = now()
         where entries.owner = $2
         returning id`,
        [id, owner, entry.role_id ?? null, entry.kind, entry.text, entry.message ?? null, tags, entry.numbers ?? "none",
          entry.source ?? null, entry.status ?? "draft", searchText, toVector(embedding)],
      );
      if (!rows[0]) throw new Error(`No entry ${id}`);
      return rows[0];
    },

    async getEntries(ids: string[]) {
      const { rows } = await sql.query(
        `select e.id, e.role_id, r.org, r.titles[1] as title, e.kind, e.text, e.message, e.tags, e.numbers, e.source, e.status, e.updated_at
         from entries e left join roles r on r.id = e.role_id
         where e.owner = $1 and e.id = any($2)
         order by array_position($2, e.id)`,
        [owner, ids],
      );
      return rows;
    },

    async deleteEntry(id: string): Promise<boolean> {
      const { rows } = await sql.query("delete from entries where owner = $1 and id = $2 returning id", [owner, id]);
      return rows.length > 0;
    },

    /** One short line per entry, without its full text, so an agent can see the whole library cheaply. */
    async libraryIndex(filter: { kinds?: string[]; role_ids?: string[]; status?: string } = {}) {
      const { rows } = await sql.query(
        `select e.id, e.role_id, e.kind, e.message, e.tags, e.status
         from entries e
         where e.owner = $1
           and ($2::text[] is null or e.kind = any($2))
           and ($3::text[] is null or e.role_id = any($3))
           and ($4::text is null or e.status = $4)
         order by e.role_id, e.kind, e.created_at`,
        [owner, filter.kinds ?? null, filter.role_ids ?? null, filter.status ?? null],
      );
      return rows;
    },

    async searchLibrary(q: { queries: string[]; kinds?: string[]; role_ids?: string[]; status?: string; limit?: number }) {
      return hybridSearch(sql, embedder, reranker, {
        table: "entries",
        where: "owner = $1 and ($2::text[] is null or kind = any($2)) and ($3::text[] is null or role_id = any($3)) and ($4::text is null or status = $4)",
        params: [owner, q.kinds ?? null, q.role_ids ?? null, q.status ?? null],
        queries: q.queries,
        limit: q.limit ?? 10,
      });
    },

    /** Adds or refreshes evidence, keyed by source type and reference, so a re-run never duplicates. */
    async addEvidence(items: EvidenceItem[]): Promise<{ saved: number }> {
      const texts = items.map((i) => `${i.org ? `${i.org}. ` : ""}${i.title}\n${i.body ?? ""}`.trim());
      const embeddings = await embedder.embed(texts, "document");
      for (const [n, item] of items.entries()) {
        await sql.query(
          `insert into evidence (id, owner, source_type, source_ref, org, occurred_at, title, body, metadata, search_text, embedding)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::vector)
           on conflict (owner, source_type, source_ref) do update set org = $5, occurred_at = $6, title = $7, body = $8,
             metadata = $9, search_text = $10, embedding = $11::vector`,
          [randomUUID(), owner, item.source_type, item.source_ref, item.org ?? null, item.occurred_at ?? null, item.title,
            item.body ?? null, JSON.stringify(item.metadata ?? {}), texts[n], toVector(embeddings[n])],
        );
      }
      return { saved: items.length };
    },

    async searchEvidence(q: { queries: string[]; source_types?: string[]; org?: string; from?: string; to?: string; limit?: number }) {
      return hybridSearch(sql, embedder, reranker, {
        table: "evidence",
        where: `owner = $1 and ($2::text[] is null or source_type = any($2)) and ($3::text is null or org = $3)
          and ($4::timestamptz is null or occurred_at >= $4) and ($5::timestamptz is null or occurred_at <= $5)`,
        params: [owner, q.source_types ?? null, q.org ?? null, q.from ?? null, q.to ?? null],
        queries: q.queries,
        limit: q.limit ?? 20,
      });
    },

    async getEvidence(ids: string[]) {
      const { rows } = await sql.query(
        `select id, source_type, source_ref, org, occurred_at, title, body, metadata
         from evidence where owner = $1 and id = any($2)
         order by array_position($2, id)`,
        [owner, ids],
      );
      return rows;
    },

    /** Creates an application, or updates only the fields given when `id` is set. */
    async saveApplication(app: Application): Promise<{ id: string }> {
      const given = APPLICATION_FIELDS.filter((f) => app[f] !== undefined);
      const values = given.map((f) => app[f]);
      if (app.id) {
        if (!given.length) return { id: app.id };
        const { rows } = await sql.query<{ id: string }>(
          `update applications set ${given.map((f, i) => `${f} = $${i + 3}`).join(", ")}, updated_at = now()
           where id = $1 and owner = $2 returning id`,
          [app.id, owner, ...values],
        );
        if (!rows[0]) throw new Error(`No application ${app.id}`);
        return rows[0];
      }
      if (!app.company || !app.role) throw new Error("A new application needs company and role.");
      const { rows } = await sql.query<{ id: string }>(
        `insert into applications (id, owner, ${given.join(", ")})
         values ($1, $2, ${given.map((_, i) => `$${i + 3}`).join(", ")}) returning id`,
        [randomUUID(), owner, ...values],
      );
      return rows[0];
    },

    async getApplication(id: string) {
      const { rows } = await sql.query("select * from applications where owner = $1 and id = $2", [owner, id]);
      return rows[0] ?? null;
    },

    /** The tracker: one row per application, newest first. */
    async listApplications() {
      const { rows } = await sql.query(
        `select id, created_at, company, role, fit, verdict, status, method, follow_up, track
         from applications where owner = $1 order by created_at desc`,
        [owner],
      );
      return rows;
    },

    /** Queue listings to apply to later. A url already in the tracker, in any status, is skipped. */
    async queueAdd(items: QueuedListing[]) {
      const added: string[] = [];
      const skipped: { url: string; id: string }[] = [];
      for (const item of items) {
        const { rows: found } = await sql.query<{ id: string }>(
          "select id from applications where owner = $1 and url = $2 limit 1",
          [owner, item.url],
        );
        if (found[0]) {
          skipped.push({ url: item.url, id: found[0].id });
          continue;
        }
        const id = randomUUID();
        await sql.query(
          `insert into applications (id, owner, company, role, url, track, notes, status, created_at)
           values ($1, $2, $3, $4, $5, $6, $7, 'queued', clock_timestamp())`,
          [id, owner, item.company, item.role, item.url, item.track ?? null, item.notes ?? null],
        );
        added.push(id);
      }
      return { added, skipped };
    },

    /** Queued listings in the order they will be taken: by the profile's queue_tracks, then oldest first. */
    async queueList(track?: string) {
      const { rows } = await sql.query<{ id: string; company: string; role: string; url: string | null; track: string | null }>(
        `select id, company, role, url, track from applications
         where owner = $1 and status = 'queued' and ($3::text is null or track = $3)
         order by array_position($2::text[], track) nulls last, track nulls last, created_at, id`,
        [owner, await queueTracks(), track ?? null],
      );
      return rows;
    },

    /** Take the next queued listing: it moves to status decoded, so no other session takes it. */
    async queueNext() {
      const { rows } = await sql.query<{ id: string; company: string; role: string; url: string | null; track: string | null }>(
        `update applications set status = 'decoded', updated_at = now()
         where id = (
           select id from applications where owner = $1 and status = 'queued'
           order by array_position($2::text[], track) nulls last, track nulls last, created_at, id
           limit 1
         ) and status = 'queued'
         returning id, company, role, url, track`,
        [owner, await queueTracks()],
      );
      return rows[0] ?? null;
    },
  };
}

export type Store = ReturnType<typeof createStore>;
