# resume-agent

Builds truthful resumes tailored to one job listing at a time, from a library of experience the user has confirmed.

## How to work

- Follow `skills/tailor-resume/SKILL.md` for anything about a job listing, a resume, a cover letter or the experience library. Asked for nothing specific, it finds the next listing to apply to (`find.md`).
- Follow `skills/resume-evidence/SKILL.md` to gather evidence of the user's work from repositories, trackers, docs, email or chat.
- Everything is stored through the `resume-agent` MCP server (`npx -y @austinrt/resume-agent`). Search the library with `library_search`, one focused query per need, and quote every resume line from `library_get`, never from memory.
- Never add a fact, number, title or skill the user has not confirmed. A new entry stays a draft until the user approves its wording.

## Developing this repository

- The npm package is in `server/`. Keep `package.json` and its lockfile out of the root: Claude Code installs npm packages into every version of a plugin whose root holds both. `npm pack` copies in the skills, agents and docs it ships.
- `npm test` in `server/` builds with `tsc` and runs `node --test` on `dist/`.
- `server/src/` holds the store (`store.ts`), hybrid search (`search.ts`, `rank.ts`), the timeline check (`timeline.ts`), PDF printing (`pdf.ts`) and the MCP tools (`tools.ts`). The MCP server (`mcp.ts`) runs each store call in a child process (`child.ts`, `worker.ts`) that ends once it has answered, so the server holds none of the memory the database and models take. `index.ts` exports all of it for apps that use the store without MCP.
- Every table has an `owner` column and every query filters on it, so one database can serve many people.
- Skills and agents are plain markdown, shared by every agent's manifest: `.claude-plugin/`, `.codex-plugin/`, `.github/plugin/`, `gemini-extension.json`.
