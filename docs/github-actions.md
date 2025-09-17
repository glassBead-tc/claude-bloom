# GitHub Actions Setup Guide

This repository ships several automation workflows that rely on the Claude Code SDK and optional telemetry integrations. Use the following checklist to ensure GitHub Actions runs succeed when new contributors fork or when you introduce new secrets at the repository/organization level.

## Required secrets

| Secret | Used by | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | All Claude-driven scripts (`agentic-evolution.yml`, `github-discovery.yml`, `agentic-enhancement.yml`, `self-improvement-orchestration.yml`) | Authenticates CLI calls to the Claude Code SDK. Without it AI-enhanced review, test generation, and evolution steps will be skipped or fail. |
| `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` | `agentic-enhancement.yml`, `self-improvement-orchestration.yml` | Allows the Supabase integration steps to upload evolution telemetry and orchestration results. |
| `CI_SUPABASE_URL`, `CI_SUPABASE_ANON_KEY`, `CI_SUPABASE_SERVICE_ROLE_KEY` *(optional)* | `collective-intelligence-telemetry.yml` | Provide production credentials for the telemetry collector. The workflow falls back to demo values if these are absent. |
| `CI_SUPABASE_DB_URL`, `CI_DATABASE_URL`, `CI_DIRECT_URL` *(optional)* | `collective-intelligence-telemetry.yml` | Support the optional Postgres database connection tests. |

> **Note:** GitHub automatically provisions `GITHUB_TOKEN` for workflows. You only need to add custom tokens if you require elevated permissions beyond the defaults.

## Common setup steps inside workflows

Most workflows share a consistent bootstrap sequence:

1. **Checkout the repository**
   ```yaml
   - uses: actions/checkout@v4
     with:
       fetch-depth: 0  # required for git diff based scripts
   ```
2. **Install the Claude CLI** – required whenever a script shells out to `claude`:
   ```yaml
   - name: Install Claude CLI
     env:
       ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
     run: |
       curl -fsSL https://claude.ai/install.sh | sh
       echo "$HOME/.local/bin" >> $GITHUB_PATH
   ```
3. **Install supporting utilities** – several scripts expect `jq`, `curl`, and occasionally the GitHub CLI:
   ```yaml
   - run: sudo apt-get update && sudo apt-get install -y jq curl gh
   ```
4. **Make the target script executable before invoking it**:
   ```yaml
   - run: chmod +x dev-tools/code-review-advanced.sh
   ```

## Minimal CI workflow

The repository now includes a lightweight pull request workflow (`core-scripts-ci.yml`) that demonstrates the recommended setup. It:

1. Installs the Claude CLI and runs `dev-tools/code-review-advanced.sh --security-audit` to verify shell tooling is executable without calling the API.
2. Installs Node.js dependencies for the `mcp-server` package and executes `npm test` to validate the MCP server endpoints.

Use this workflow as a reference when authoring additional checks so that all Claude-integrated scripts share the same bootstrap steps and secrets.

## Troubleshooting tips

- Missing or empty `ANTHROPIC_API_KEY` will cause Claude CLI calls to fail with authentication errors. Double check that the secret is defined for both pull request and scheduled workflows.
- For forked pull requests, GitHub does not expose repository secrets by default. Consider running scripts in "audit" or "dry-run" modes (as in `--security-audit`) so community contributions can still pass CI without full access.
- Supabase credentials are optional in development. The telemetry workflows provide defaults, but production deployments should override them with project-specific secrets to avoid sending data to the demo instance.
