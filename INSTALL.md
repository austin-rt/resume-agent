# Install

Node.js 22 or later (22.15 on an Intel Mac) must be on your PATH: the MCP server runs with `npx -y @austinrt/resume-agent`.

## Claude Code

```
/plugin marketplace add austin-rt/resume-agent
```
```
/plugin install resume-agent@resume-agent
```

Send the two commands as separate prompts. The plugin brings the skills, the agents and the MCP server.

## Codex

```bash
codex plugin marketplace add austin-rt/resume-agent
codex plugin add resume-agent@resume-agent
```

## GitHub Copilot CLI

```bash
copilot plugin marketplace add austin-rt/resume-agent
copilot plugin install resume-agent@resume-agent
```

## Gemini CLI

```bash
gemini extensions install https://github.com/austin-rt/resume-agent
```

## Any other agent

1. Add the skills with the [skills CLI](https://github.com/vercel-labs/skills): `npx skills add austin-rt/resume-agent`, or copy the folders in `skills/` to where your agent loads skills.
2. Add the MCP server to your agent's MCP config:

```json
{ "mcpServers": { "resume-agent": { "command": "npx", "args": ["-y", "@austinrt/resume-agent"] } } }
```

Agents that only read project instructions can use `AGENTS.md`.
