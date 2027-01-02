# resume-agent

An agent layer that writes a truthful resume for each job you apply to, built only from experience you have confirmed. It installs into Claude Code, Codex, GitHub Copilot CLI, Gemini CLI and any agent that reads [Agent Skills](https://github.com/agentskills/agentskills).

## What it is

Three parts that install together:

- **Skills.** The method your agent follows, written as plain markdown: how to read a job listing, score your fit, interview you for missing experience, choose and word each line, and check the result.
- **Agents.** Two helpers your agent hands work to: one gathers evidence of your work from a single source, the other checks a finished resume for anything untrue.
- **An MCP server.** A local database of your experience, your evidence and your applications, with the tools your agent uses to search and update it.

Your own agent does the thinking, on the subscription or API key it already uses. The database and its search models run on your machine, so your resume data stays with you and the layer itself costs nothing to run.

## What it does

- **Builds your experience library** from your existing resumes, then asks for what they leave out: missing dates, newer roles, and what you are proudest of in each job. Every line stays a draft until you approve its wording.
- **Gathers evidence of your work** (`resume-evidence`) from git history, pull requests, tickets, docs, email and chat you connect. It checks what actually shipped, finds real numbers, and writes it up as user-facing changes, bug impact, STAR stories, measured impact, delivery speed and more.
- **Finds the next listing.** Started with nothing specific, it searches for open listings that match your target roles and location, opens each posting to confirm it is live, drops the ones in your tracker, and shows the best five with a fit score.
- **Tailors a resume to each listing** (`tailor-resume`):
  1. Decodes the listing: what the hiring manager needs, must-haves, nice-to-haves, hidden signals, level, red flags and exact keywords.
  2. Scores your fit with a weighted formula and caps, then gives an apply-or-skip verdict with three reasons each way.
  3. States the strategy and waits for your go.
  4. Interviews you about each gap, and saves any new experience you confirm.
  5. Writes the resume: which roles to show, which lines lead, a summary and skills in the listing's own words, every line traced to an entry you approved. Each bullet shows what the work proves about you, and a feature the listing names gets its own bullet instead of a place in a list. The listing's needs are ranked, the page gives the top ones the most weight without proving any point twice, and the draft arrives with the reason for every line.
  6. Checks it: no invented facts or numbers, exact titles and dates, keyword coverage, page count, no employment gaps or overlapping jobs, no wording that reads as machine-written, and a number or named thing in every bullet. The truth-checker agent reads it independently, and you read the PDF aloud once before sending.
  7. Prints an ATS-safe PDF, writes a cover letter when asked, fills the application form in a window you can see when you ask (leaving any question about your use of AI to you), researches the company once you've applied and drafts an email each to its most senior leader you can reach, the role's manager and your closest peer (three per company, however many of its listings you apply to, after checking your past mail with each), each with genuine questions only that person can answer, written from your rough take on what to ask each, tightened into direct, sincere wording and run through the bundled [humanizer](https://github.com/blader/humanizer) skill so they sound like you, saved as drafts in your mail when you've connected it, and tracks the application, with interview stories mined from your library and evidence for each risk the listing raises.
    8. Prepares you when a company calls back: a prep document, in Google Docs when you've connected it, that takes every claim on every resume you sent them and explains what each term means, what you actually did with the evidence and links, the numbers and their caveats, the questions you are likely to get with answers in your voice, what an interviewer could catch as overstated, where your resumes differ and how to reconcile them honestly, and questions to ask.

It never adds a skill you lack, changes a number, inflates a title or uses a stronger verb than the fact supports.

## How it works

```
your agent ──follows──▶ skills (tailor-resume, resume-evidence)
     │                        │
     │ delegates              │ calls
     ▼                        ▼
agents (evidence-gatherer,   MCP server ──▶ local Postgres (PGlite + pgvector)
        truth-checker)         │              in ~/.resume-agent
                               └──▶ local models: embeddings + reranker
```

**Storage.** Everything lives in [PGlite](https://pglite.dev), Postgres compiled to WebAssembly, running inside Node with the [pgvector](https://github.com/pgvector/pgvector) extension. Every row carries an owner, so the same code can serve one person locally or many people from a hosted Postgres.

To share one library across machines and cloud sessions, set `RESUME_AGENT_DATABASE_URL` to a hosted Postgres that has the pgvector extension, such as a free Supabase or Neon project, or put the connection string on the first line of `~/.resume-agent/database-url`. The environment variable wins when both are set. Resume and cover-letter PDFs are kept with their applications in the same database, so nothing has to stay on one machine. The server sets up the tables on start, and Postgres handles sessions working at the same time. Copy an existing local library into it once with `npx -p @austinrt/resume-agent resume-agent-copy-db`, which reads `~/.resume-agent/db` and writes to that address, skipping rows already there.

**Retrieval.** The library and evidence are never pasted into the prompt whole. That would waste your agent's usage and invite it to blur facts together. Each step searches for what it needs:

1. **Query per need.** The skill writes one query per must-have in the listing.
2. **Keyword search.** [Okapi BM25](https://en.wikipedia.org/wiki/Okapi_BM25) over Postgres full-text vectors finds exact terms like a framework or a feature name.
3. **Meaning search.** [bge-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5) embeddings find the same idea in different words.
4. **Fusion.** [Reciprocal rank fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf) merges the two rankings by position.
5. **Reranking.** The [ms-marco-MiniLM-L-6-v2](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L-6-v2) cross-encoder scores the top candidates against every query.
6. **Variety.** [Maximal marginal relevance](https://www.cs.cmu.edu/~jgc/publication/The_Use_MMR_Diversity_Based_LTMIR_1998.pdf) keeps near-duplicates from filling every slot.
7. **Context.** Each entry is indexed with its role and organization, after Anthropic's [contextual retrieval](https://www.anthropic.com/news/contextual-retrieval), so "Initech" finds a bullet that never names it.

The agent then fetches only the entries it chose, and quotes every resume line from that fetch, never from memory.

**Tools.** The MCP server exposes 19 tools:

| Area | Tools |
|---|---|
| Profile | `profile_get`, `profile_update` |
| Roles | `role_save`, `role_list`, `role_delete` |
| Library | `library_index`, `library_search`, `library_get`, `library_save`, `library_delete` |
| Evidence | `evidence_add`, `evidence_import` (a whole markdown file, one item per section), `evidence_search`, `evidence_get` |
| Applications | `application_save`, `application_get`, `application_list` |
| Checks and output | `timeline_check`, `pdf_render` |

## Install

Requires Node.js 22 or later (22.15 on an Intel Mac). PDFs print through any installed Chrome, Chromium, Edge or Brave.

**Claude Code**, as two separate prompts:

```
/plugin marketplace add austin-rt/resume-agent
```
```
/plugin install resume-agent@resume-agent
```

**Codex**

```bash
codex plugin marketplace add austin-rt/resume-agent
codex plugin add resume-agent@resume-agent
```

**GitHub Copilot CLI**

```bash
copilot plugin marketplace add austin-rt/resume-agent
copilot plugin install resume-agent@resume-agent
```

**Gemini CLI**

```bash
gemini extensions install https://github.com/austin-rt/resume-agent
```

**Any other agent:** add the skills with `npx skills add austin-rt/resume-agent` ([skills CLI](https://github.com/vercel-labs/skills)), and add the MCP server to the agent's config:

```json
{ "mcpServers": { "resume-agent": { "command": "npx", "args": ["-y", "@austinrt/resume-agent"] } } }
```

[INSTALL.md](INSTALL.md) has the same steps per agent.

## Use

The first time you use it, the agent runs a short setup: it checks what your agent can already reach (web search, a browser for PDFs, email, your code host and trackers, a password manager), says what each one adds, and records which you want. Nothing comes connected. You add any connector or MCP server you want in your own agent's settings, and every step works without them, asking you instead. Say "change my resume agent setup" to run it again.

1. "Build my experience library from my resumes," with the files attached or pasted.
2. Optionally, "Gather evidence of my work from these repositories."
3. Start the skill with nothing after it to find the next listing to apply to. In Claude Code that is `claude "/resume-agent:tailor-resume"`.
4. Or give it something specific: paste or link a job listing, or ask "Should I apply to this?"

## Data and privacy

- Stored in `~/.resume-agent`. Set `RESUME_AGENT_HOME` to move it.
- The first search downloads the two models from Hugging Face, about 60 MB in all, and runs them locally from then on. Set `RESUME_AGENT_RERANK=off` to skip the reranker.
- Set `CHROME_PATH` when your browser is somewhere unusual.
- Nothing from your library goes into a web search query. A search for listings uses only your target roles, your location and the kind of employment you want. Your pay floor, employers and other preferences are applied to the results on your machine.

## Use it in an app

The npm package [`@austinrt/resume-agent`](https://www.npmjs.com/package/@austinrt/resume-agent) exports the store, search and tools without MCP, so a web app can serve many people from one Postgres database:

```ts
import { createStore, localEmbedder, localReranker, SCHEMA } from "@austinrt/resume-agent";

const store = createStore(sql, localEmbedder(), localReranker(), userId);
const hits = await store.searchLibrary({ queries: ["React performance work"], status: "confirmed" });
```

`sql` is any client with `query(text, params)` and `exec(text)`. Apply `SCHEMA` once: it needs the `vector` extension. The skills ship in the package under `skills/`.

## Develop

```bash
cd server
npm install
npm test
```

The npm package is in `server/`, so an installed plugin, which is the rest of the repository, brings no packages of its own. `npm test` compiles with TypeScript and runs `node --test`. [AGENTS.md](AGENTS.md) maps the source.

## Built on

**Method.** The skills are written in their own words from ideas in these projects ([CREDITS.md](CREDITS.md) has the details and license notices):

| Project | License | Ideas taken |
|---|---|---|
| [varunr89/resume-tailoring-skill](https://github.com/varunr89/resume-tailoring-skill) | MIT | The experience library, the branching interview for undocumented experience, truth-preserving rules, a shared gap list for a batch of listings |
| [Paramchoudhary/ResumeSkills](https://github.com/Paramchoudhary/ResumeSkills) | MIT | Keyword coverage, required and preferred cues, the technical bullet shape, estimates flagged for confirmation, cover letter structure, the application tracker |
| [yanliudesign/job-description-skill](https://github.com/yanliudesign/job-description-skill) | None stated | The layered listing decode, phrase and signal tables, the weighted fit score with caps and bands, gaps kept apart from risks, three reasons not to apply |
| [javiera-vasquez/claude-code-job-tailor](https://github.com/javiera-vasquez/claude-code-job-tailor) | CC BY-NC 4.0 | Weighted focus areas, choosing lines by tag against those weights, the lead-with and downplay plan, title and summary variants per focus. Ideas only: no text is copied |

**Packaging.** The plugin layout across agents follows [ponytail](https://github.com/DietrichGebert/ponytail).

**Libraries and models.**

| Package | Used for |
|---|---|
| [@electric-sql/pglite](https://github.com/electric-sql/pglite) | Local Postgres in Node |
| [@electric-sql/pglite-pgvector](https://github.com/electric-sql/pglite) | pgvector for PGlite |
| [@huggingface/transformers](https://github.com/huggingface/transformers.js) | Running the embedding and reranking models locally |
| [Xenova/bge-small-en-v1.5](https://huggingface.co/Xenova/bge-small-en-v1.5) | Embeddings (ONNX build of [BAAI/bge-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5)) |
| [Xenova/ms-marco-MiniLM-L-6-v2](https://huggingface.co/Xenova/ms-marco-MiniLM-L-6-v2) | Reranking (ONNX build of [cross-encoder/ms-marco-MiniLM-L-6-v2](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L-6-v2)) |
| [@modelcontextprotocol/sdk](https://github.com/modelcontextprotocol/typescript-sdk) | The MCP server |
| [zod](https://github.com/colinhacks/zod) | Tool input schemas |

## License

MIT. See [LICENSE](LICENSE).
