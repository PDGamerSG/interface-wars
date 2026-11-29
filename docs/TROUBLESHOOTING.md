# Troubleshooting

Problems the setup makes likely, and their fixes. Settings are in [CONFIGURATION.md](CONFIGURATION.md). The lab and the run commands are in [OPERATIONS.md](OPERATIONS.md).

## Install and replay

| Problem | Fix |
| --- | --- |
| `npm ci` warns about the engine, or `node src/cli.ts` fails on TypeScript syntax | The harness needs Node.js 26 or later, which runs `.ts` files directly. Check with `node --version` |
| `npm run demo` or the offline readout fails | Both read only committed files. Run them from the repository root after `npm ci`, and check that `runs/main/` is present and unchanged (`git status runs/main`) |

## Local lab

| Problem | Fix |
| --- | --- |
| `Lab not bootstrapped. Run: npm run lab:up` | Start Docker, then run `npm run lab:up`. It writes `runs/lab.local.json` |
| `Flagsmith did not become healthy at http://127.0.0.1:8300` | Another process may hold port 8300 or 8301. Free the ports, then run `npm run lab:up` again. `docker compose -p interface-wars -f infra/compose.yml logs flagsmith` shows the server log |
| The lab is in a bad state after a failed run | `npm run lab:reset` deletes the lab, its database included, and recreates it with a fresh experiment that has not started. Archived records in `runs/main/` are not touched |
| A CLI-arm trial cannot start its container | Build the image with `npm run cli:image`. `npm run cli:isolation` checks that the container reaches only Flagsmith |
| `npm run live -- --check` reports a failed requirement | Fix the line it names. The host CLI line needs `npm i -g @flagsmith/cli@2.0.0` |

## Real runs

| Problem | Fix |
| --- | --- |
| `Set ANTHROPIC_API_KEY in .env first.` | Copy `.env.example` to `.env` and set the key. To test the plumbing without a key, run `IW_DRY_RUN=1 node src/run.ts --run dryrun --count 6 --pilot` |
| `Set IW_MAX_SPEND_USD in .env to a dollar amount before a real run.` | Set a finite dollar amount in `.env`. The cap counts spend across all runs in `runs/spend.local.json` |
| The run stops with a budget message | The total spend reached the lower of `IW_MAX_SPEND_USD` and the `spend_cap_usd` flag. Raise the cap only on purpose. Rerunning the same `--run` retries the missing trials |
| `No agent started: the trials_enabled flag is off in Flagsmith.` | The kill switch is off. Run `node src/cli.ts ops:resume` or turn the flag on in the control project |
| The runner says the ops flags are unavailable and starts no trial | Run `node src/cli.ts ops:setup` to create the flags. To run on the machine cap alone, set `IW_OPS_OFFLINE=1` for that run |
| `IW_SKILL must be one of ...` | Use one of the names the message lists, or unset `IW_SKILL` for revision 1 |
| A `cli_skill` run stops before any model call after a skill edit | `src/arms/skill.ts` pins each `SKILL.md` by SHA-256. Restore the file with `git checkout -- skills/`, or add a new revision and pin it |

## Results site and deploy

| Problem | Fix |
| --- | --- |
| `npm --prefix judge-site run build` fails in `tsc` | The build type-checks `web/` first. Run `npm --prefix web run build` to see the error in place |
| `Export refused` from `npm run export:web` | A credential-shaped value would reach the site data. The message lists each one. Fix the source record's redaction rather than the export |
| `npm run scan:secrets` fails in CI | A tracked file holds a credential-shaped value. Remove it from the file and from the commit |
| The deploy workflow fails | An unreadable live `/version.json` or commit comparison fails the automatic run. Check the site is up, then run `deploy` by hand from the Actions tab for the commit you want |
