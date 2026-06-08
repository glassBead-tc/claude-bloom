# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project overview

This repo is an **Agentic Scripts Collection**: Bash scripts (Claude Code SDK) for evolution, debugging, code review, and memory management, plus a **TypeScript MCP HTTP server** in `mcp-server/` that exposes orchestration endpoints.

There is no root `package.json`. Node dependencies live only under `mcp-server/`.

## Cursor Cloud specific instructions

### What runs locally

| Component | Purpose | How to start |
|-----------|---------|--------------|
| **MCP Server** (`mcp-server/`) | REST API on port 3000 (or `PORT`) | `cd mcp-server && npm start` |
| **Bash scripts** | Core agentic tooling | Run directly from repo root after `chmod +x */*.sh` |

Optional: **Supabase telemetry** (`collective-intelligence/`) — only needed when `TELEMETRY_ENABLED=true`. Not required for MCP server or Jest tests.

### Standard commands

See `mcp-server/package.json` and `.github/workflows/core-scripts-ci.yml` for the canonical CI path:

```bash
# MCP server — install, test, dev
cd mcp-server
npm ci
npm test -- --runInBand
npm run build
npm start          # port 3000
npm run dev        # nodemon

# Quick API smoke test (server must be running)
curl -s -X POST http://127.0.0.1:3000/sequential-thoughts \
  -H 'Content-Type: application/json' \
  -d '{"thoughts":[{"kind":"goal","content":"test"}]}'
```

Shell validation (no Node): `chmod +x evolution/*.sh dev-tools/*.sh optimization/*.sh memory/*.sh && bash -n <script>.sh`

### Gotchas

- **`/design-agent` and `/run-script`** invoke Bash scripts that may call the Claude CLI and need `ANTHROPIC_API_KEY`. `/sequential-thoughts` and Jest integration tests do **not** need the API key.
- **`./test-workflows.sh`** sources `collective-intelligence/enhanced-telemetry-collector.sh` and can exit early under `set -e` (e.g. `((TESTS_PASSED++))` when the counter is 0). Prefer `npm test` in `mcp-server/` for reliable automated verification; set `TELEMETRY_ENABLED=false` if you only need the shell checks without Supabase.
- **`dev-tools/code-review-advanced.sh --security-audit`** can run for a long time; it is not required to verify the MCP server.
- **System deps** expected on PATH: `bash` 4+, `jq`, `curl`, `git` (already present on Cloud VMs).
- **Long-running processes**: use a tmux session (e.g. `mcp-server`) for `npm start` / `npm run dev` so the server stays up across commands.

### Endpoints (`mcp-server/src/server.ts`)

- `POST /sequential-thoughts` — no external API; best smoke test
- `POST /design-agent` — runs `evolution/adas-meta-agent.sh` (needs Claude)
- `GET /design-agent/:sessionId`
- `POST /run-script` — body: `{ "mode", "scriptPath", "params" }`; `scriptPath` must be under `evolution/`, `dev-tools/`, `memory/`, or `optimization/`
- `POST /evolve` — hybrid controller; may invoke shell scripts
