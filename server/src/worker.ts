import { withLocalDb } from "./db.js";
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
    // Every Claude session with the plugin starts its own server on the same folder, so each call
    // takes the folder's lock and opens the database only for that call (db.ts, withLocalDb).
    const result = await withLocalDb(dbDir, (sql) =>
      (createStore(sql, localEmbedder(), reranker)[method] as (...a: unknown[]) => Promise<unknown>)(...args));
    reply = { result };
  } catch (error) {
    reply = { error: (error as Error).message };
  }
  process.send!(reply, () => process.exit());
});
