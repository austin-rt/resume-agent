import { dirname } from "node:path";
import { databaseUrl, withLocalDb, withRemoteDb, type Sql } from "./db.js";
import { localEmbedder, localReranker } from "./models.js";
import { createStore, type Store } from "./store.js";

export interface StoreCall {
  dbDir: string;
  method: keyof Store;
  args: unknown[];
}

const reranker = process.env.RESUME_AGENT_RERANK === "off" ? null : localReranker();

/** Runs one store call for the MCP server, answers and ends (child.ts, runInChild). */
process.once("message", async ({ dbDir, method, args }: StoreCall) => {
  let reply: { result: unknown } | { error: string };
  try {
    // A hosted database is shared (db.ts, databaseUrl). Otherwise every Claude session with the plugin starts
    // its own server on the same folder, so each call takes the folder's lock and opens the database only for
    // that call (db.ts, withLocalDb).
    const url = databaseUrl(dirname(dbDir));
    const call = (sql: Sql) => (createStore(sql, localEmbedder(), reranker)[method] as (...a: unknown[]) => Promise<unknown>)(...args);
    const result = await (url ? withRemoteDb(url, call) : withLocalDb(dbDir, call));
    reply = { result };
  } catch (error) {
    reply = { error: (error as Error).message };
  }
  process.send!(reply, () => process.exit());
});
