#!/usr/bin/env node
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { withLocalDb } from "./db.js";
import { localEmbedder, localReranker } from "./models.js";
import { createStore, type Store } from "./store.js";
import { registerTools } from "./tools.js";

const home = process.env.RESUME_AGENT_HOME ?? join(homedir(), ".resume-agent");
await mkdir(home, { recursive: true });

const dbDir = join(home, "db");
const embedder = localEmbedder();
const reranker = process.env.RESUME_AGENT_RERANK === "off" ? null : localReranker();
// Every Claude session with the plugin starts its own server on the same folder, so each call
// takes the folder's lock and opens the database only for that call (db.ts, withLocalDb).
const store = new Proxy({} as Store, {
  get: (_target, method: keyof Store) =>
    (...args: unknown[]) =>
      withLocalDb(dbDir, (sql) => (createStore(sql, embedder, reranker)[method] as (...a: unknown[]) => Promise<unknown>)(...args)),
});

const server = new McpServer({ name: "resume-agent", version: "0.1.2" });
registerTools(server, store, home);
await server.connect(new StdioServerTransport());
