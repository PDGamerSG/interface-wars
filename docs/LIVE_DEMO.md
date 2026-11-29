# Live demo

This runbook shows the experiment working for real on the local lab: real agents, the real Flagsmith dashboard and
the official Flagsmith CLI. It is the live companion to the offline replay (`npm run demo`) in
[the demo storyboard](DEMO_STORYBOARD.md). Use the offline replay if Docker or the Anthropic API is unavailable.

## Before recording

The lab from [OPERATIONS.md](OPERATIONS.md) must be running, with `.env` holding the Anthropic key and spend cap.
Install the official Flagsmith CLI once if `flagsmith --version` does not print v2.

```bash
npm i -g @flagsmith/cli@2.0.0
npm run live -- --check
npm run live -- --links
```

`--check` prints one line for each requirement and exits non-zero if any fails:

- the Flagsmith API and MCP server
- the CLI arm image
- the Anthropic key
- the kill switch and remote spend cap
- spend against the cap
- the host CLI

`--links` prints the dashboard login and the pages to open in the browser. Log in to http://127.0.0.1:8300 as
`lab@interface-wars.test`. To copy the password to the clipboard without printing it, run
`node -p "require('./runs/lab.local.json').admin.password" | pbcopy`.

Open these browser tabs before recording:

1. The shipped experiment in the Flagsmith dashboard (first `--links` line). It shows `cli_skill` beating control
   by +27.9%, over 99% probability, 255 users enrolled, and the completed rollout.
2. The control project's features page, which holds `agent_interface`, `trials_enabled` and `spend_cap_usd`.
3. The judge site, https://interfacewars.pallabdas.me.

## Live beats

| Beat | Run or click | What the audience sees |
|---|---|---|
| Flagsmith picks the interface | `npm run live` | Flagsmith serves `agent_interface = cli_skill` to a new identity. One Haiku agent does a real `start_experiment` job in a fresh sandbox organisation. Each CLI call prints as it returns, then the verifier prints `CORRECT` and the cost (about $0.0014). |
| Same job, three interfaces | `npm run live -- --arms mcp,cli,cli_skill --race` | Three agents get the same job at once. MCP has no tool that starts an experiment, and `update_experiment` is rejected because it sends `feature` (finding 2). The skill agent reads `SKILL.md` and starts the experiment in about five calls. |
| Check the result in Flagsmith | Open the links printed at the end | Each arm's sandbox organisation is kept. The skill sandbox shows the experiment Running. The MCP sandbox still shows Draft. |
| Kill switch | Turn off `trials_enabled` in the control project, then `npm run live` | `No agent started: the trials_enabled flag is off in Flagsmith.` Turn it back on in the dashboard, or with `node src/cli.ts ops:resume`. |
| Same sandbox, official CLI | `source runs/live.local.env && flagsmith flag list` | The host Flagsmith CLI reads the sandbox the skill agent just changed. |
| The full evidence | Judge site, Arena page | The archived 255-trial replay, with every trial page. |

`--template <id>` runs any of the 16 job templates, for example `create_flag` or `find_maintenance_flag`. Use
`start_experiment` for the comparison beat. It is the job where the MCP failure is structural, not a matter of chance.
A live run is a single real trial, so on other templates any arm can pass or fail. The archived rates are in the README.

## Cost and records

A three-arm run costs about $0.013 and a single skill agent about $0.0014. Live runs use the same spend ledger, project
lock, machine cap and Flagsmith kill switch as a batch run. Trial records go to `runs/live/`, which Git ignores. They
pass through the same redactor as the archive. Live terminal output masks the organisation key and both environment keys.
The dashboard links contain a sandbox environment key. That key works only on this machine's lab and stops working at cleanup.

## After recording

```bash
npm run live -- --cleanup
```

This deletes every sandbox organisation whose name starts with `sbx-live-`. The control organisation, the shipped
experiment and the archive are unchanged.
