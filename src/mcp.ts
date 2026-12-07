#!/usr/bin/env node
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { openLocalDb } from "./db.js";
import { localEmbedder, localReranker } from "./models.js";
import { createStore } from "./store.js";
import { registerTools } from "./tools.js";

const home = process.env.RESUME_AGENT_HOME ?? join(homedir(), ".resume-agent");
await mkdir(home, { recursive: true });

const sql = await openLocalDb(join(home, "db"));
const reranker = process.env.RESUME_AGENT_RERANK === "off" ? null : localReranker();
const store = createStore(sql, localEmbedder(), reranker);

const server = new McpServer({ name: "resume-agent", version: "0.1.1" });
registerTools(server, store, home);
await server.connect(new StdioServerTransport());
