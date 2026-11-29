# Interface Wars

**Team Vulcan**

- Aditya Arnav
- Pallab Das
- Yuvraj Singh
- Sri Ram

Live link: [interfacewars.pallabdas.me](https://interfacewars.pallabdas.me/)

<p align="center">
  <img src="web/public/og.png" width="760"
       alt="Interface Wars share card: the headline 'Interface Wars', the line 'MCP vs CLI vs CLI + Skill. 255 agent trials. One feature flag picked the winner.', a glowing pixel toggle switch, and scores of 86/86 for CLI with skill, 75/82 for CLI and 68/87 for MCP">
</p>

**We used Flagsmith Experimentation to decide how AI agents should operate Flagsmith.**

On the Toggle Wars kickoff stream, the Flagsmith team said they preferred the CLI to the MCP server and thought it was "more performant". We tested that claim on Flagsmith 2.295.2. Flagsmith assigned each AI agent an interface (the MCP server, the CLI, or the CLI with a written skill), collected the outcomes and served the human-approved winner to later sessions. The project is for teams who are choosing how their agents should operate Flagsmith, and for anyone who wants to check the claim. [Kickoff at 23:28](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1408s)

The repository holds the experiment harness and its verifier, the 16 release jobs, the three agent interfaces, the `flagsmith-ops` Agent Skill, the pre-registration, every trial record from the 255-trial run, the results site, and the write-up of the problems we found in Flagsmith. It was built for the WeMakeDevs x Flagsmith Toggle Wars hackathon, Track 01 "Test Something Real". The Agent Skill in `skills/flagsmith-ops/` is also a Track 04 deliverable.

**Two-minute tour**

- See the result: [interfacewars.pallabdas.me](https://interfacewars.pallabdas.me/), or [Results](#results) below.
- Replay the recorded experiment with no API key, Docker or network: `npm ci && npm run demo`.
- Check the decision: [pre-registration](prereg/PREREGISTRATION.md), [readout](runs/main/readout.md), [human approval](runs/main/approval.json) and the [six post-ship agents](runs/after-ship/trials/).
- See how Flagsmith ran it: [How we used Flagsmith](#how-we-used-flagsmith).
- See what went back upstream: [Flagsmith findings and their PRs and issues](docs/FLAGSMITH_FINDINGS.md#upstream-status).
- Use the skill: [`skills/flagsmith-ops/SKILL.md`](skills/flagsmith-ops/SKILL.md) as tested, or [revision 2](#revision-2-staged-experiment-drafts), which stages experiment drafts with enrollment off.

## Features

| Feature | What it does |
| --- | --- |
| Flag-assigned interface | The Flagsmith multivariate flag `agent_interface` assigns each trial to `mcp`, `cli` or `cli_skill`, and each trial is one Flagsmith identity |
| A fresh sandbox per trial | Each job runs in its own Flagsmith organisation, seeded for that job and deleted after it |
| Verifier with a write audit | Compares the sandbox before and after the job, and reads the audit log so a write that was reverted still fails the trial |
| Flagsmith Experimentation readout | Reports Flagsmith's lift, credible interval and chance to beat control next to a template bootstrap, then a human ships the winner |
| Offline replay | `npm run demo` replays one matched job, the readout, the approval and the post-ship agents with no API key, Docker or network |
| Live race | `npm run live -- --arms mcp,cli,cli_skill --race` gives three agents the same job at once and prints each tool call as it returns |
| Agent Skill | `skills/flagsmith-ops/SKILL.md` teaches an agent to run Flagsmith with CLI v2 in 1,950 tokens |
| Results site | Shows the verdict, each job across the three arms, and all 255 trials turn by turn |

## Results

<!-- RESULTS:START -->
**The CLI with the skill won under the registered grader. Requiring disabled enrollment for staged experiments makes that win inconclusive.** In 255 trials, Claude Haiku 5.5 performed one of 16 release jobs in a fresh Flagsmith sandbox.

| Arm | Registered passes | Detected out-of-scope final changes | Mean cost per trial | Mean input tokens¹ | Mean turns | Mean time |
|---|---:|---:|---:|---:|---:|---:|
| MCP | 68/87 (78.2%) | 0 | $0.0056 | 130,914 | 4.2 | 15.2 s |
| CLI | 75/82 (91.5%) | 0 | $0.0034 | 88,008 | 10.2 | 37.7 s |
| CLI with skill | 86/86 (100%) | 0 | $0.0013 | 20,329 | 5.1 | 16.6 s |

¹ Includes cache reads and writes. The MCP tool list contributed 29,270 tokens per request. The CLI's bash tool used 611. Skill agents each read the 1,950-token file once and retained it in conversation history.

| Registered comparison | Flagsmith relative lift [95% interval] | Chance to beat MCP | Template bootstrap in percentage points [95% interval] | Verdict |
|---|---:|---:|---:|---|
| CLI with skill vs MCP | +27.9% [+13.6%, +42.2%] | 99.9936% | +21.8 [+6.1, +43.1] | WIN |
| CLI vs MCP | +17.0% [+1.8%, +32.2%] | 98.6% | +13.3 [−1.0, +33.7] | INCONCLUSIVE |

**What changes the interpretation?**

- **Staging safety.** Ten accepted experiment drafts had an enabled rollout in Production. Flagsmith can enroll identities in that state. Requiring disabled enrollment gives MCP **64/87**, CLI **75/82**, and skill **80/86**. The skill advantage over MCP becomes **+19.5 points [0.0, +42.6]**. A win needs a lower bound above zero. These are sandbox state observations, with no measured customer exposures. [Ten trial records and calculations](runs/main/sensitivity.md)
- **Job mix.** All 19 MCP failures came from five templates covering metric creation, experiment start and completion, split changes and tag lookup. Each reported failure with an empty final diff. On the other eleven templates the registered scores were **67/67 MCP**, **54/55 CLI**, and **53/53 skill**. Giving each of all 16 templates equal weight yields CLI versus MCP **+23.4 points [+5.5, +43.8]** in a post-hoc analysis. [Sensitivity report](runs/main/sensitivity.md)
- **Skill vs bare CLI.** The skill cut observed mean cost by **63%** and mean turns from 10.2 to 5.1. Its exploratory correctness difference was **+8.5 points [0.0, +18.0]**. Four of seven failed CLI records opened their final answer with `DONE:`. Three of those four acknowledged incomplete work. [Trial evidence](docs/FLAGSMITH_FINDINGS.md#agent-behaviour-worth-knowing)

The harness sample-ratio test gave **p = 0.92**. Held-out scores were 25/28 MCP, 16/19 CLI and 16/16 skill.
Pallab Das approved `cli_skill` on the registered evidence. Flagsmith recorded `rollout_decision=variant`.
All six subsequent agents read the winner from the same flag and passed their assigned jobs. [Readout](runs/main/readout.md) · [Approval](runs/main/approval.json) · [Post-ship trials](runs/after-ship/trials/)
<!-- RESULTS:END -->

The pre-registration (`prereg/PREREGISTRATION.md`, git tag `prereg-v1`) fixed the hypotheses, arms, jobs, metrics, sample size and decision rule before the main run started.

## How it works

Flagsmith picks the interface for each trial, an agent does one release job in a fresh sandbox, and the verifier's result goes back to Flagsmith as an experiment event.

```mermaid
flowchart TB
  runner["Trial runner<br/>src/run.ts"]
  subgraph control["Control organisation · self-hosted Flagsmith 2.295.2"]
    direction LR
    flag["Flag agent_interface<br/>mcp, cli, cli_skill"] --> exp["Experiment<br/>job_correct, no_collateral, cost_usd"]
  end
  subgraph arms["Agent · Claude Haiku 5.5, one arm per trial"]
    direction LR
    mcp["MCP server<br/>54 tools"]
    cli["CLI container<br/>bash, Flagsmith CLI v2"]
    skill["CLI with skill<br/>skills/flagsmith-ops"]
  end
  sandbox[("Sandbox organisation<br/>one per trial, src/lab/sandbox.ts")]
  verifier["Verifier<br/>snapshot diff and audit log"]
  records[("Trial records<br/>runs/")]
  ship["Readout and ship<br/>a human types the winning arm"]
  site["Results site<br/>web/"]

  runner -- "identity = trial id" --> flag
  flag -- "assigned arm" --> arms
  arms --> sandbox
  sandbox --> verifier
  verifier -- "outcome events" --> exp
  verifier --> records
  exp --> ship
  ship -- "rollout_decision" --> flag
  records -. "npm run export:web" .-> site
```

The runner asks Flagsmith for the `agent_interface` value with the trial ID as the identity, which records the exposure. The agent then does its job through the assigned interface in a sandbox organisation seeded for that job. The verifier compares the sandbox before and after, checks the audit log for writes outside the job, and the runner sends `job_correct`, `no_collateral` and `cost_usd` to the experiment. After the run, the readout combines Flagsmith's Bayesian result with a template bootstrap. A human types the winning arm at the `ship` prompt, which completes the experiment, and every new agent reads the winner from the same flag. The redacted trial records are exported to the results site. [The architecture notes](docs/ARCHITECTURE.md) have the component diagram, the trial sequence and the data model.

### The three arms

| Arm | What the agent gets |
|---|---|
| `mcp` (control) | The official Flagsmith MCP server tools (54 tools), passed to the model unchanged. No shell. |
| `cli` | One bash tool in a locked container with Flagsmith CLI v2, jq and coreutils. No curl, wget, nc or node. New runs use an internal Docker network that reaches only Flagsmith ([check](scripts/cli-isolation-check.ts)). |
| `cli_skill` | The same container plus the `flagsmith-ops` Agent Skill, mounted read-only. |

All arms use the same model, effort, 30-turn limit and task generator. Each trial ID seeds its own names and values. The CLI has a preselected project and raw Management API access. MCP receives all 54 tool schemas up front. A client with lazy tool discovery or a different model could have different costs.

### How the verifier scores a job

The 16 templates cover flags, targeting, experiments and repair. Four templates were held out while the skill was written. The same team authored the skill and the jobs, and the skill covers the held-out operations.

The verifier checks selected fields for flags, splits, segments, overrides, metrics and experiments. A pass requires every programmed check to succeed and the final snapshot to show zero changes outside the allowed paths. Identity overrides and permissions fall outside the snapshot. The frozen experiment-creation check covered status and metric links. It omitted the requested hypothesis, 50/50 rollout and disabled enrollment. In one failed ship trial the agent changed a Production weight and restored it before the snapshot. Tool outputs in the archive are clipped at 4,000 characters. [Grader](src/jobs/catalog.ts) · [Snapshot](src/lab/sandbox.ts) · [Reverted write](runs/main/trials/main-0139.json)

New runs also read the sandbox's Flagsmith audit log. A write to any object outside the job fails the trial, even if the agent reverts it before the final snapshot. The readout reports zero final collateral and zero observed out-of-scope writes as separate counts. The archived trials predate this check, so their zero covers the final state only. The verifier self-test proves the check on all 16 templates: the reference solution's writes all pass, and a decoy change that is reverted is caught. [Write audit](src/lab/audit.ts)

## How we used Flagsmith

Flagsmith is both the system under test and the experiment platform.

- **Feature flag as the assignment.** The multivariate flag `agent_interface` (`mcp`, `cli`, `cli_skill`) assigns each trial. Each trial is one Flagsmith identity, so the SDK evaluation records the exposure.
- **Experimentation.** One experiment with three metric definitions: `job_correct` (primary, occurrence, higher is better), `no_collateral` (guardrail, occurrence) and `cost_usd` (guardrail, mean, lower is better). Outcomes go to Flagsmith as SDK events.
- **Bayesian results.** The readout uses Flagsmith's lift, 95% credible interval and chance to beat control alongside a template bootstrap for the registered decision. The harness reports a separate sample-ratio test because the native result returned null.
- **Rollout decision.** A human types the arm at the `ship` prompt. That completes the experiment with a `rollout_decision`, and new agent sessions read the winner from the same flag (`node src/cli.ts which`).
- **Self-hosted open source.** Flagsmith 2.295.2 with the task processor and Postgres, plus the official MCP server 2.295.2, all in `infra/compose.yml`. The Flagsmith database is also the experiment warehouse.
- **CLI and MCP.** Both official interfaces are the arms of the experiment.
- **Agent Skill.** `skills/flagsmith-ops/SKILL.md` teaches an agent to run Flagsmith with the CLI, including experiments and metrics through `flagsmith api`.

### What we found in Flagsmith along the way

Twelve problems in Flagsmith 2.295.2 and its MCP server, each with the trials or code that show it, are written up in [docs/FLAGSMITH_FINDINGS.md](docs/FLAGSMITH_FINDINGS.md). Nine are now tracked in Flagsmith/flagsmith. We opened three PRs: [#9159](https://github.com/Flagsmith/flagsmith/pull/9159) fixes the metric schema, [#9160](https://github.com/Flagsmith/flagsmith/pull/9160) adds the MCP tag tool and [#9171](https://github.com/Flagsmith/flagsmith/pull/9171) fixes the failing audit task. We also opened five issues, and the sixth finding was already tracked in [#9128](https://github.com/Flagsmith/flagsmith/issues/9128). [Upstream status](docs/FLAGSMITH_FINDINGS.md#upstream-status). The short list:

1. MCP `create_metric` lists `definition` as required but leaves it out of `properties`, so no metric can be created (0/5 trials).
2. No MCP tool starts or completes an experiment, and `update_experiment` requires `feature`, which the API then rejects (0/6 trials).
3. MCP read operations do not return the multivariate value IDs that a split change needs. One of five MCP trials succeeded after an update response exposed an ID.
4. No MCP tool lists project tags, so a flag cannot be found by tag name (0/4 trials).
5. This client sent all 54 MCP tools on each request. MCP cost **4.43× as much per trial** as CLI with the skill.
6. Flagsmith skipped the sample-ratio test for our experiment because it read the zeroed environment split.
7. `PATCH` on the environment feature-state endpoint silently ignores `multivariate_feature_state_values`.
8. A multivariate option's `key` is ignored on create, so results label the variant `""`.
9. The `flagsmith` warehouse driver uses ClickHouse. Our Postgres-only lab uses the `postgres` warehouse.
10. Warehouse-connection writes are throttled at a hard-coded 10 per minute.
11. The audit log API returns an empty list on an unlicensed self-hosted install, though the rows exist.
12. An audit task fails, and its row is never written, when a segment override is deleted before the task runs.

## Screenshots

Taken from the live site at 1440 × 900 with headless Chrome on 29 November 2026, in the site's default 8-bit mode. The home page was rendered with software WebGL so the 3D switch is drawn.

<p align="center">
  <img src="docs/images/home.png" width="860"
       alt="Home page: the 'Interface Wars' headline beside a pixel-art toggle switch for the agent_interface flag, with the shipped CLI + Skill arm showing 86/86 jobs correct, $0.0013 mean cost and 20,329 input tokens per trial">
  <br><em>The home page: the claim, the flag, and the arm that shipped.</em>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/arena.png"
         alt="Arena page for the Start Experiment job: MCP 0/3, CLI 5/8 and CLI + Skill 5/5, the example task, and the 16 job templates grouped into flags, targeting, experiments and repair"></td>
    <td width="50%"><img src="docs/images/trial.png"
         alt="Trial page for main-0138: an MCP agent failing the Start Experiment job, with its turns, tool calls, tokens, cost and the verifier's 'not correct' outcome beside the transcript"></td>
  </tr>
  <tr>
    <td><em>The arena: one job, three arms, with a race replay.</em></td>
    <td><em>One trial, turn by turn, with the verifier's verdict.</em></td>
  </tr>
</table>

## Tech stack

| Component | Purpose | License |
| --- | --- | --- |
| Node.js 26 | Runs the harness, the verifier, the scripts and the tests with native TypeScript | MIT |
| Flagsmith 2.295.2 and its MCP server | The system under test and the experiment platform, self-hosted with Docker Compose | BSD-3-Clause |
| Flagsmith CLI 2.0.0 | The interface of the `cli` and `cli_skill` arms | MIT |
| PostgreSQL 17 | Flagsmith's database and experiment warehouse | PostgreSQL License |
| `@flagsmith/nodejs` | Assigns arms with `getExperimentFlag` and sends outcome events | MIT |
| `@anthropic-ai/sdk` | Calls Claude Haiku 5.5 through the Messages API | Apache-2.0 |
| `@modelcontextprotocol/sdk` | Connects the `mcp` arm to the Flagsmith MCP server | MIT |
| TypeScript | Type-checks the harness and the site | Apache-2.0 |
| React, React Router, Vite | The results site in `web/` | MIT |
| three.js | The 3D switch and battlefield scenes on the site | MIT |
| Space Grotesk, Inter, Geist Mono, Silkscreen | Site fonts, bundled through Fontsource | OFL-1.1 |
| Render | Hosts the static results site | Hosted service |

## Quick start

You need Node.js 26 or later. Replaying the evidence needs nothing else. Running new trials also needs Docker and an Anthropic API key. If a step fails, see [the troubleshooting guide](docs/TROUBLESHOOTING.md).

```bash
git clone https://github.com/PDGamerSG/interface-wars.git
cd interface-wars
npm ci
npm run demo                                   # the recorded demo: one matched job, the readout, approval, post-ship agents
node src/cli.ts readout main --offline         # recompute the statistics and the decision rule
node scripts/sensitivity.ts                    # the staging and job-mix checks above
node src/cli.ts show main-0154                 # one trial, turn by turn
```

To run real agents live on the local lab and watch the result in the Flagsmith dashboard, follow [docs/LIVE_DEMO.md](docs/LIVE_DEMO.md). `npm run live -- --arms mcp,cli,cli_skill --race` gives three agents the same job at once and prints each tool call as it returns. Copy `.env.example` to `.env` first and fill in the values listed in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

To work on the results site:

```bash
npm --prefix web ci
npm --prefix web run dev                       # http://localhost:5173
```

[docs/OPERATIONS.md](docs/OPERATIONS.md) covers everything else:

- running a fresh experiment on a local Docker lab
- the kill switch and spend-cap flags
- the strict draft grader
- the judge site and its deployment
- the evidence index
- the matched MCP guidance study
- the staged release gate

### Checks

```bash
npm run typecheck
npm test
npm run scan:secrets
npm --prefix judge-site run build
```

CI (`.github/workflows/selftest.yml`, the `checks` workflow) runs on every push to `main` and every pull request. Its `checks` job runs the type-check, the unit tests, the skill revision report and the credential scan. Its `site` job builds the results site and checks every published route. Its `selftest` job builds the CLI sandbox image, starts the Flagsmith lab, proves the verifier on all 16 jobs and runs the trial pipeline with a scripted agent that makes no model calls.

### Deploy

The results site is a Render static site (`render.yaml`) built with `npm --prefix judge-site run build` and published from `judge-site/dist`. Render auto-deploy is off. After `checks` passes on `main`, `.github/workflows/deploy.yml` leaves the live release in place if it already includes the commit. Otherwise it calls the `RENDER_DEPLOY_HOOK` secret for that exact commit and waits until `/version.json` on [interfacewars.pallabdas.me](https://interfacewars.pallabdas.me/) names it. The domain is a CNAME to `interface-wars.onrender.com`.

## Use the skill

`skills/flagsmith-ops/SKILL.md` is a standard Agent Skill: 1,950 tokens of rules and recipes for running Flagsmith with CLI v2, including experiments and metrics through `flagsmith api`, scoped changes and read-back checks. Haiku used 63% less per job on average with the skill than with bare CLI in this run.

To use it with Claude Code, copy the folder into your skills directory and install the Flagsmith CLI:

```bash
mkdir -p ~/.claude/skills && cp -r skills/flagsmith-ops ~/.claude/skills/
```

The skill was frozen before the main run (`prereg-v1`) and four of the sixteen job templates were held out while it was written. All 16 assigned held-out skill trials passed the frozen grader.

### Revision 2: staged experiment drafts

Revision 1 tells the agent to create an experiment draft with an enabled 100% rollout. Flagsmith can enroll identities from that rollout before the experiment starts. That is why six skill trials fail the staging check in [the sensitivity analysis](runs/main/sensitivity.md). [`skills/flagsmith-ops-v2/`](skills/flagsmith-ops-v2/SKILL.md) changes only the experiment guidance:

- A draft is created with enrollment disabled at 0%.
- Starting a draft preserves its enrollment percentage. If it starts at 0%, the agent then sets the requested enrollment.
- The read-back includes the rollout state.

The rules and the other recipes are unchanged. Revision 1 stays frozen for the archive.

`src/arms/skill.ts` pins each revision by the SHA-256 of its `SKILL.md`, so an edited file stops a run before any model call. `IW_SKILL=flagsmith-ops-v2` selects revision 2 for `cli_skill` trials. Only the selected revision is mounted, always at `/skills/flagsmith-ops`, so the system prompt is byte-identical across revisions. New trial records store the revision name and hash.

In a separate 120-trial check, revision 1 left enrollment enabled in **9 of 9** new drafts. Revision 2 left it enabled in **0 of 9**. Revision 2 passed the full strict grader on **3 of 9** drafts. The other six changed punctuation in the requested hypothesis. Both revisions passed all 51 jobs on the other 15 templates. The start jobs used fresh experiments seeded at 100% enrollment. Starting one of the newly staged drafts falls outside this comparison. [Comparison plan](prereg/SKILL_V2_CHECK.md) · [Results and trial records](runs/skill-check.md)

### Revision 3: exact hypothesis text

Revision 3 keeps revision 2's staged rollout and adds an explicit character-for-character hypothesis rule. It preserves quotation marks and punctuation inside the value and excludes punctuation from the surrounding task sentence. It is pinned in `src/arms/skill.ts` and has not been run in a paid comparison yet.

## Repository map

| Path | What it holds |
| --- | --- |
| `infra/` | Docker Compose for Flagsmith, task processor, Postgres and the MCP server; the CLI sandbox image |
| `src/lab/` | Lab bootstrap and per-trial sandbox organisations (seed, snapshot, diff, audit, destroy) |
| `src/jobs/` | The 16 job templates, reference solutions, the strict grader and the verifier self-test |
| `src/arms/` | The MCP and CLI arms and the skill revision pins |
| `src/agent/` | The Messages API tool loop, cost accounting, spend cap and the scripted dry-run agent |
| `src/experiment/` | Flagsmith experiment control plane, SDK assignment and events, ops flags, manifests, readout |
| `src/evidence/` | The redactor, the credential detector and the SQLite evidence index |
| `src/matched/` | The matched MCP guidance study |
| `src/run.ts`, `src/trial.ts`, `src/cli.ts` | The trial runner, one trial end to end, and the operator commands |
| `skills/flagsmith-ops/` | The Agent Skill, revision 1 (frozen for the archived study) |
| `skills/flagsmith-ops-v2/` | Revision 2, which stages experiment drafts with enrollment off |
| `skills/flagsmith-ops-v3/` | Revision 3, which also copies hypothesis text exactly |
| `skills/flagsmith-release-gate/` | The staged release gate skill and its scripts |
| `prereg/` | The pre-registration, the skill revision check plan, the MCP guidance plan and the deviations |
| `guides/` | The frozen MCP guidance used by the matched study |
| `runs/` | Per-turn records with clipped tool output, final state diffs and readouts |
| `scripts/` | The demo, the live run, the sensitivity report, the web export, the secret scan and the deploy script |
| `test/` | Unit tests for the statistics, decision rule, verifier, cost, redaction and recorded trials |
| `web/` | The results site: React, Vite and three.js, reading the exported data in `web/public/data/` |
| `judge-site/` | Builds `web/` into the static site served at interfacewars.pallabdas.me |
| `docs/` | Architecture, configuration, troubleshooting, user guide, findings, operations, evidence index, manifests, release gate and the demo run sheet |
| `.github/workflows/` | The `checks` workflow and the deploy workflow |
| `render.yaml` | The Render static site |
| `.env.example` | Every setting for a real run. Copy it to `.env`, which git ignores |

## Documentation

The [documentation index](docs/README.md) lists every document.

- [Architecture](docs/ARCHITECTURE.md): the parts, the trial sequence, the data model and the deployment.
- [Configuration](docs/CONFIGURATION.md): every environment variable, its default, and what reads it.
- [User guide](docs/user-guide.md): each page of the results site and what it does.
- [Troubleshooting](docs/TROUBLESHOOTING.md): setup, lab and deploy problems and their fixes.
- [Operations](docs/OPERATIONS.md): fresh experiments, the ops flags, the judge site and the evidence index.
- [Flagsmith findings](docs/FLAGSMITH_FINDINGS.md): the twelve problems and their upstream status.
- [Live demo](docs/LIVE_DEMO.md): running real agents on the local lab.

## Known limits

- One model and one client. Every trial used Claude Haiku 5.5, and this client sent all 54 MCP tool schemas on each request. A client with lazy tool discovery or another model could have different costs and results.
- The same team wrote the skill and the jobs. Four templates were held out while the skill was written, but the skill covers the held-out operations.
- The skill's win depends on the grader. Requiring disabled enrollment for staged experiment drafts turns the registered win into an inconclusive result.
- The archived trials predate the audit log check, so their zero out-of-scope writes covers the final snapshot only. Identity overrides and permissions are outside the snapshot.
- Tool outputs in the archive are clipped at 4,000 characters.
- Skill revision 3 is pinned but has not been run in a paid comparison.
- The lab runs on one machine at 127.0.0.1. The results site shows the committed export, not live Flagsmith data.

## AI tools used

<!-- Confirm this wording before submitting. -->
- Claude Haiku 5.5 through the Claude API is the agent under test in every trial.
- Claude Code helped write the harness, the verifier, the results site and this README.

## License

MIT. See [LICENSE](LICENSE) and the [third-party notices](THIRD_PARTY_NOTICES.md).
