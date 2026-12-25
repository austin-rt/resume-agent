import { fork } from "node:child_process";

/**
 * Sends `request` to `module` in a process of its own and returns its answer. The process ends once it
 * has answered, which is the only way to give back all the memory the database and the models take.
 */
export function runInChild<T>(module: URL, request: object): Promise<T> {
  return new Promise((resolve, reject) => {
    // stdout carries the MCP protocol, so the child's output goes to stderr.
    const child = fork(module, { stdio: ["ignore", 2, 2, "ipc"] });
    child.once("message", (reply: { result: T } | { error: string }) => {
      if ("error" in reply) reject(new Error(reply.error));
      else resolve(reply.result);
    });
    child.once("error", reject);
    // "exit" can fire before the answer is read; "disconnect" fires after it.
    child.once("disconnect", () => reject(new Error(`${module.pathname} ended without answering.`)));
    child.send(request);
  });
}
