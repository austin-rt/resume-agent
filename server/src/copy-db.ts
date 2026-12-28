#!/usr/bin/env node
import { homedir } from "node:os";
import { join } from "node:path";
import { copyDb, databaseUrl, openLocalDb, openRemoteDb } from "./db.js";

// Copies the local library into the hosted database (README, Storage).
const home = process.env.RESUME_AGENT_HOME ?? join(homedir(), ".resume-agent");
const url = databaseUrl(home);
if (!url) {
  console.error(`Set RESUME_AGENT_DATABASE_URL, or put the connection string in ${join(home, "database-url")}.`);
  process.exit(1);
}
const from = await openLocalDb(join(home, "db"));
const to = await openRemoteDb(url);
try {
  console.log(JSON.stringify(await copyDb(from, to)));
} finally {
  await from.close();
  await to.close();
}
