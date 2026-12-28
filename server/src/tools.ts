import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { splitSections } from "./markdown.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { renderPdf } from "./pdf.js";
import { ENTRY_KINDS, type Store } from "./store.js";
import { checkTimeline } from "./timeline.js";

const month = z.string().regex(/^\d{4}-\d{2}$/, "YYYY-MM");
const json = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });

/** Registers every resume-agent tool on an MCP server, backed by one person's store. */
export function registerTools(server: McpServer, store: Store, outputDir: string) {
  server.registerTool("profile_get", {
    description: "Read the person's profile: name, contact details and job-search preferences (target roles, pay floor, location, start window, roles to avoid).",
    inputSchema: {},
  }, async () => json(await store.getProfile()));

  server.registerTool("profile_update", {
    description: "Merge fields into the profile. Keys given replace the stored ones; others stay.",
    inputSchema: { patch: z.record(z.string(), z.unknown()) },
  }, async ({ patch }) => json(await store.updateProfile(patch)));

  server.registerTool("role_save", {
    description: "Create a role (a job, contract, client engagement, co-founder role or education), or update it when id is given: an update changes only the fields sent. titles[0] is the exact title held; later items are variants the person approved.",
    inputSchema: {
      id: z.string().optional(),
      org: z.string().optional().describe("Required to create"),
      titles: z.array(z.string()).min(1).optional().describe("Required to create"),
      start_month: month.nullable().optional().describe("Leave empty only when no source gives a date. Never estimate one"),
      end_month: month.nullable().optional().describe("Empty while the role is current"),
      location: z.string().nullable().optional(),
      employment: z.string().optional().describe("Required to create: full-time, part-time, contract, freelance, co-founder, volunteer or education"),
      context: z.string().nullable().optional().describe("One line on the organization and team"),
    },
  }, async (role) => json(await store.saveRole(role)));

  server.registerTool("role_list", {
    description: "List every role, newest first.",
    inputSchema: {},
  }, async () => json(await store.listRoles()));

  server.registerTool("role_delete", {
    description: "Delete a role. Its library entries stay, detached from it. Only when the person asks.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => json({ deleted: await store.deleteRole(id) }));

  server.registerTool("library_index", {
    description: "A short line per library entry (id, role, kind, message, tags, status) without its full text. Use it to see what the library holds before searching or fetching.",
    inputSchema: {
      kinds: z.array(z.enum(ENTRY_KINDS)).optional(),
      role_ids: z.array(z.string()).optional(),
      status: z.enum(["draft", "confirmed"]).optional(),
    },
  }, async (filter) => json(await store.libraryIndex(filter)));

  server.registerTool("library_search", {
    description: "Hybrid search of the experience library (BM25 keyword search plus embeddings, reranked, with near-duplicates thinned out). Pass one focused query per need, such as one per must-have in a listing. Returns ids and relevance; fetch the wording with library_get.",
    inputSchema: {
      queries: z.array(z.string()).min(1),
      kinds: z.array(z.enum(ENTRY_KINDS)).optional(),
      role_ids: z.array(z.string()).optional(),
      status: z.enum(["draft", "confirmed"]).optional(),
      limit: z.number().int().min(1).max(50).optional(),
    },
  }, async (q) => json(await store.searchLibrary(q)));

  server.registerTool("library_get", {
    description: "Fetch library entries in full: exact wording, message, tags, number status, source and role. Quote resume lines from this, never from memory.",
    inputSchema: { ids: z.array(z.string()).min(1) },
  }, async ({ ids }) => json(await store.getEntries(ids)));

  server.registerTool("library_save", {
    description: "Add a library entry, or update it when id is given. Save as status confirmed only after the person approved this exact wording; otherwise draft.",
    inputSchema: {
      id: z.string().optional(),
      role_id: z.string().nullable().optional(),
      kind: z.enum(ENTRY_KINDS),
      text: z.string().min(1),
      message: z.string().nullable().optional().describe("The one thing this entry tells a reader"),
      tags: z.array(z.string()).optional(),
      numbers: z.enum(["confirmed", "estimate", "none"]).optional(),
      source: z.string().nullable().optional().describe("Where the fact came from: a file, a repository and dates, or an interview and its date"),
      status: z.enum(["draft", "confirmed"]).optional(),
    },
  }, async (entry) => json(await store.saveEntry(entry)));

  server.registerTool("library_delete", {
    description: "Delete a library entry. Only when the person asks.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => json({ deleted: await store.deleteEntry(id) }));

  server.registerTool("evidence_add", {
    description: "Store raw evidence of the person's work (commits, pull requests, issues, emails, docs, messages, notes) for later search. Keyed by source_type and source_ref, so re-adding refreshes instead of duplicating. Send up to about 100 items per call.",
    inputSchema: {
      items: z.array(z.object({
        source_type: z.string().describe("commit, pull_request, issue, email, doc, message or note"),
        source_ref: z.string().describe("A stable reference: repository and hash, a URL, a message id"),
        org: z.string().nullable().optional(),
        occurred_at: z.string().nullable().optional().describe("ISO date"),
        title: z.string(),
        body: z.string().nullable().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })).min(1),
    },
  }, async ({ items }) => json(await store.addEvidence(items)));

  server.registerTool("evidence_import", {
    description: "Import a local markdown file as evidence, one item per section, so a large write-up never passes through tool calls. Re-importing the same file refreshes its sections.",
    inputSchema: {
      path: z.string().describe("Absolute path to a markdown file on this machine"),
      org: z.string().nullable().optional(),
      heading_pattern: z.string().optional().describe("Regular expression for the lines that start a section. Default: level-2 headings, ^## "),
      source_type: z.string().optional().describe("Default: doc"),
    },
  }, async ({ path, org, heading_pattern, source_type }) => {
    const sections = splitSections(await readFile(path, "utf8"), heading_pattern);
    const { saved } = await store.addEvidence(sections.map((s, i) => ({
      source_type: source_type ?? "doc",
      source_ref: `${path}#${i + 1} ${s.heading}`,
      org: org ?? null,
      title: s.heading,
      body: s.body,
    })));
    return json({ saved, sections: sections.map((s) => s.heading) });
  });

  server.registerTool("evidence_search", {
    description: "Hybrid search of stored evidence. One focused query per question. Returns ids and relevance; fetch details with evidence_get.",
    inputSchema: {
      queries: z.array(z.string()).min(1),
      source_types: z.array(z.string()).optional(),
      org: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
      limit: z.number().int().min(1).max(100).optional(),
    },
  }, async (q) => json(await store.searchEvidence(q)));

  server.registerTool("evidence_get", {
    description: "Fetch evidence items in full.",
    inputSchema: { ids: z.array(z.string()).min(1) },
  }, async ({ ids }) => json(await store.getEvidence(ids)));

  server.registerTool("application_save", {
    description: "Create an application record, or update the fields given when id is set. Holds the listing, analysis, resume (markdown and HTML), cover letter, notes and tracker fields.",
    inputSchema: {
      id: z.string().optional(),
      company: z.string().optional(),
      role: z.string().optional(),
      url: z.string().nullable().optional(),
      listing: z.string().nullable().optional(),
      analysis: z.string().nullable().optional(),
      resume_md: z.string().nullable().optional(),
      resume_html: z.string().nullable().optional(),
      cover_letter: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
      status: z.enum(["decoded", "applied", "interviewing", "offer", "closed"]).optional(),
      fit: z.string().nullable().optional(),
      verdict: z.string().nullable().optional(),
      method: z.string().nullable().optional(),
      follow_up: z.string().nullable().optional(),
    },
  }, async (app) => json(await store.saveApplication(app)));

  server.registerTool("application_get", {
    description: "Read one application in full.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => json(await store.getApplication(id)));

  server.registerTool("application_list", {
    description: "The application tracker: one row per application, newest first.",
    inputSchema: {},
  }, async () => json(await store.listApplications()));

  server.registerTool("timeline_check", {
    description: "Check the roles a resume shows: no month uncovered from the first role to today, no month with more than two roles, and full-time roles overlapping only for a handover.",
    inputSchema: {
      roles: z.array(z.object({ label: z.string(), start: month, end: month.nullable().optional(), fullTime: z.boolean() })).min(1),
      today: month,
      handover_months: z.number().int().min(0).optional(),
    },
  }, async ({ roles, today, handover_months }) => json(checkTimeline(roles, today, handover_months)));

  const fileName = z.string().regex(/^[\w.-]+\.[a-z]+$/, "a plain file name with an extension");
  const workingCopy = (application_id: string, file_name: string) => join(outputDir, "applications", application_id, file_name);

  server.registerTool("pdf_render", {
    description: "Print resume or cover-letter HTML to a PDF with a local Chrome-family browser and keep it with the application in the database. Returns the path of a working copy on this machine, for uploading; the database copy is the one that lasts.",
    inputSchema: {
      html: z.string().min(1),
      file_name: z.string().regex(/^[\w.-]+\.pdf$/, "a plain file name ending in .pdf"),
      application_id: z.string().optional(),
    },
  }, async ({ html, file_name, application_id }) => {
    const id = application_id ?? "unfiled";
    const path = await renderPdf(html, workingCopy(id, file_name));
    await store.saveDocument({ application_id: id, file_name, content_base64: (await readFile(path)).toString("base64") });
    return json({ path, stored: { application_id: id, file_name } });
  });

  server.registerTool("document_list", {
    description: "List the files kept with applications in the database, such as resume PDFs: application id, file name, size and date. Give application_id for one application's files.",
    inputSchema: { application_id: z.string().optional() },
  }, async ({ application_id }) => json(await store.listDocuments(application_id)));

  server.registerTool("document_get", {
    description: "Write a file kept with an application in the database to a working copy on this machine, for uploading or reading. Returns its path.",
    inputSchema: { application_id: z.string(), file_name: fileName },
  }, async ({ application_id, file_name }) => {
    const { content_base64 } = await store.getDocument(application_id, file_name);
    const path = workingCopy(application_id, file_name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, Buffer.from(content_base64, "base64"));
    return json({ path });
  });
}
