#!/usr/bin/env node
import { homedir } from "node:os";
import { join } from "node:path";
import { copyDb, openLocalDb, openRemoteDb } from "./db.js";

// Copies the local library into the hosted database named by RESUME_AGENT_DATABASE_URL (README, Storage).
const url = process.env.RESUME_AGENT_DATABASE_URL?.trim();
if (!url) {
  console.error("Set RESUME_AGENT_DATABASE_URL to the hosted Postgres to copy into.");
  process.exit(1);
}
const home = process.env.RESUME_AGENT_HOME ?? join(homedir(), ".resume-agent");
const from = await openLocalDb(join(home, "db"));
const to = await openRemoteDb(url);
try {
  console.log(JSON.stringify(await copyDb(from, to)));
} finally {
  await from.close();
  await to.close();
}
