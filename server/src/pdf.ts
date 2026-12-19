import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

const CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/microsoft-edge",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

export function findChrome(): string | null {
  const fromEnv = process.env.CHROME_PATH;
  if (fromEnv && existsSync(fromEnv)) return fromEnv;
  return CANDIDATES.find((p) => existsSync(p)) ?? null;
}

/** Prints HTML to a PDF with a local Chrome-family browser in headless mode. */
export async function renderPdf(html: string, outPath: string): Promise<string> {
  const chrome = findChrome();
  if (!chrome) throw new Error("No Chrome, Chromium, Edge or Brave found. Set CHROME_PATH, or hand over the HTML for printing from a browser.");
  const work = await mkdtemp(join(tmpdir(), "resume-agent-"));
  try {
    const htmlPath = join(work, "resume.html");
    await writeFile(htmlPath, html);
    await mkdir(dirname(outPath), { recursive: true });
    await run(chrome, [
      "--headless",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--user-data-dir=${join(work, "profile")}`,
      `--print-to-pdf=${outPath}`,
      `file://${htmlPath}`,
    ], { timeout: 60_000 });
    if (!existsSync(outPath)) throw new Error("The browser exited without writing the PDF.");
    return outPath;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
