#!/usr/bin/env node
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { runInChild } from "./child.js";
import type { Store } from "./store.js";
import { registerTools } from "./tools.js";
import type { StoreCall } from "./worker.js";

const home = process.env.RESUME_AGENT_HOME ?? join(homedir(), ".resume-agent");
await mkdir(home, { recursive: true });

const dbDir = join(home, "db");
const { databaseUrl, openRemoteDb } = await import("./db.js");
const url = databaseUrl(home);
// Sets up a hosted database's schema once; each call's child then opens its own connection (worker.ts).
if (url) await (await openRemoteDb(url)).close();
const worker = new URL("./worker.js", import.meta.url);
const store = new Proxy({} as Store, {
  get: (_target, method: keyof Store) =>
    (...args: unknown[]) => runInChild(worker, { dbDir, method, args } satisfies StoreCall),
});

const server = new McpServer({ name: "resume-agent", version: "0.1.8" });
registerTools(server, store, home);
await server.connect(new StdioServerTransport());
