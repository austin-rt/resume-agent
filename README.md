# resume-agent

An agent layer for writing truthful resumes tailored to each job listing. It installs into Claude Code, Codex, GitHub Copilot CLI, Gemini CLI and any agent that reads Agent Skills.

- **Skills.** `tailor-resume` decodes a listing, scores your fit with an apply-or-skip verdict, interviews you for experience your resumes leave out, writes an ATS-safe resume and PDF, and tracks the application. `resume-evidence` mines your git history, pull requests, tickets, docs and messages for what you built and its impact.
- **Agents.** `evidence-gatherer` pulls one source into the evidence store. `truth-checker` checks a finished resume against your library with no knowledge of how it was written.
- **MCP server.** Your experience library, evidence and applications in a local Postgres database ([PGlite](https://pglite.dev)), searched with hybrid retrieval: BM25 keyword search plus embeddings, fused by reciprocal rank, reranked by a cross-encoder, and thinned of near-duplicates. The models run locally, so nothing about you leaves your machine and nothing costs money.

Every resume line is quoted from an entry you approved. Nothing is invented, and no number appears that you have not confirmed.

## Install

See [INSTALL.md](INSTALL.md). In Claude Code:

```
/plugin marketplace add austin-rt/resume-agent
```
```
/plugin install resume-agent@resume-agent
```

## Use

1. "Build my experience library from my resumes," with the files attached or pasted.
2. Optionally, "gather evidence of my work from these repositories."
3. Paste a job listing.

## Data

Stored in `~/.resume-agent` (set `RESUME_AGENT_HOME` to move it). The first search downloads two small models from Hugging Face, about 60 MB in all. Set `RESUME_AGENT_RERANK=off` to skip the reranker. PDFs print through any installed Chrome, Chromium, Edge or Brave (set `CHROME_PATH` for another location).

## Use it in an app

The package exports the store, search and tools without MCP, so a web app can serve many people from one Postgres database:

```ts
import { createStore, localEmbedder, localReranker, SCHEMA } from "@austin-rt/resume-agent";

const store = createStore(sql, localEmbedder(), localReranker(), userId);
const hits = await store.searchLibrary({ queries: ["React performance work"], status: "confirmed" });
```

`sql` is any client with `query(text, params)` and `exec(text)`. Apply `SCHEMA` once (it needs the `vector` extension). The skills ship in the package under `skills/`.

## License

MIT. The method draws on four open projects, credited in [CREDITS.md](CREDITS.md).
