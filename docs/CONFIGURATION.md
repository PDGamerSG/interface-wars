# Configuration

Every setting Interface Wars reads. Replaying the archive (`npm run demo`, `node src/cli.ts readout main --offline`) needs none of them. A real run reads `.env`: copy `.env.example` to `.env`, which Git ignores, and fill in the values. Never commit `.env`.

## Real runs

| Variable | Default | Read by | What it does |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | None | `src/run.ts`, `scripts/live.ts`, `src/matched/run.ts` | The Claude API key. A real run stops before any trial without it or `ANTHROPIC_AUTH_TOKEN` |
| `ANTHROPIC_AUTH_TOKEN` | None | Same as above | Alternative credential for the Claude API |
| `IW_MAX_SPEND_USD` | `15` in `.env.example`, no default in code | `src/agent/budget.ts` | Hard stop for real API spend across all runs, checked before each model request. The ledger is `runs/spend.local.json`. A real run refuses to start without a finite dollar amount |
| `IW_MODEL` | `claude-haiku-5-5` | `src/agent/loop.ts` | The model every arm uses |
| `IW_EFFORT` | `medium` | `src/agent/loop.ts` | The model's effort: `low`, `medium` or `high` |
| `IW_MAX_TURNS` | `30` | `src/agent/loop.ts` | The turn limit for each trial |
| `IW_SKILL` | `flagsmith-ops` (revision 1) | `src/arms/skill.ts` | The skill revision mounted for `cli_skill` trials: `flagsmith-ops`, `flagsmith-ops-v2` or `flagsmith-ops-v3` |
| `IW_GRADER` | `registered-v1` | `src/run.ts`, `src/trial.ts`, `src/jobs/reference.ts` | The grader. `strict-draft-v1` also requires the exact hypothesis, a disabled rollout and a 50/50 split for new drafts. `node src/run.ts --grader` sets it too |
| `IW_WRITE_AUDIT` | On | `src/trial.ts` | `0` turns off the audit log check and grades the final snapshot only, as the registered protocol did |
| `IW_OPS_OFFLINE` | Off | `src/run.ts`, `scripts/live.ts`, `src/experiment/ops.ts` | `1` lets a run continue on the machine cap alone when the `trials_enabled` and `spend_cap_usd` flags cannot be read |
| `IW_DRY_RUN` | Off | `src/run.ts`, `src/agent/dryrun.ts`, `scripts/live.ts` | `1` replaces the model with a scripted agent. No API key is needed and no model calls are made |
| `IW_SANDBOX_WAREHOUSE` | Off | `src/lab/sandbox.ts` | `1` also creates a warehouse connection in each sandbox |

## Lab addresses

The defaults match `infra/compose.yml`. Change them only if you run the lab elsewhere.

| Variable | Default | Read by | What it does |
| --- | --- | --- | --- |
| `IW_FLAGSMITH_URL` | `http://127.0.0.1:8300` | `src/lab/config.ts` | The Flagsmith API and dashboard as the harness sees it |
| `IW_MCP_URL` | `http://127.0.0.1:8301/mcp` | `src/lab/config.ts` | The Flagsmith MCP server |
| `IW_FLAGSMITH_URL_CONTAINER` | `http://flagsmith:8000` | `src/lab/config.ts` | Flagsmith as a CLI sandbox container sees it |
| `IW_COMPOSE_PROJECT` | `interface-wars` | `src/lab/config.ts`, `src/matched/control.ts` | The Docker Compose project name |
| `IW_CLI_NETWORK` | `<compose project>_cli-sandbox` | `src/lab/config.ts` | The internal Docker network a CLI container joins |

`npm run lab:up` writes the lab's keys and the admin login to `runs/lab.local.json`, which Git ignores. The harness reads the control organisation and the sandbox root key from there.

## Release gate

Used only by `skills/flagsmith-release-gate/scripts/`. `npm run release:smoke` sets them for its own temporary files.

| Variable | Read by | What it does |
| --- | --- | --- |
| `IW_RELEASE_SIGNING_KEY` | `release.ts` | Path to the key that signs a release plan |
| `IW_RELEASE_SIGNERS` | `release.ts` | Path to the file of trusted signers |
| `IW_RELEASE_SPEND_FILE` | `flagsmith.ts` | Path to the spend ledger the gate checks before each write |

## Deploy

| Name | Where | What it does |
| --- | --- | --- |
| `RENDER_DEPLOY_HOOK` | GitHub Actions secret | The Render deploy hook URL that `scripts/deploy-judge-site.mjs` calls for one commit |
| `RENDER`, `CI` | Set by Render and GitHub Actions | `judge-site/build.mjs` runs `npm ci` in `web/` when either is set or `web/node_modules` is missing |

## Lab services

`infra/compose.yml` holds the lab's own settings, such as Flagsmith's database URL, `EXPERIMENTATION_ENABLED` and zero cache times. Its secrets are fixed local-only values, and every port binds to 127.0.0.1, so the lab is not reachable from other machines.
