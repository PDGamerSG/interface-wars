# Architecture

How the parts of Interface Wars fit together, for anyone reading the code for the first time. The [README](../README.md) shows how to run it, [CONFIGURATION.md](CONFIGURATION.md) lists every setting, and [TROUBLESHOOTING.md](TROUBLESHOOTING.md) helps with setup problems.

Each part below has a status: **Implemented** (works end to end), **Partial** (code exists but is not wired up) or **Planned** (only the docs expect it). Every diagram is followed by the files it was drawn from.

## The parts

```mermaid
flowchart LR
  subgraph harness["Harness · Node.js 26"]
    RUN["Trial runner<br/>src/run.ts"]
    TRIAL["One trial<br/>src/trial.ts"]
    ARMS["Arms<br/>src/arms/"]
    AGENT["Agent loop<br/>src/agent/loop.ts"]
    JOBS["Jobs and verifier<br/>src/jobs/, src/lab/"]
    EXP["Experiment control<br/>src/experiment/"]
  end
  subgraph lab["Local lab · infra/compose.yml"]
    FS["Flagsmith 2.295.2<br/>API and task processor"]
    MCP["Flagsmith MCP server"]
    PG[("Postgres 17")]
    CLI["CLI sandbox container<br/>infra/cli.Dockerfile"]
  end
  CLAUDE["Claude API<br/>Claude Haiku 5.5"]
  RUNS[("Trial records<br/>runs/")]
  WEB["Results site<br/>web/, judge-site/"]

  RUN --> EXP
  RUN --> TRIAL
  TRIAL --> JOBS
  TRIAL --> ARMS --> AGENT
  AGENT --> CLAUDE
  ARMS --> MCP --> FS
  ARMS --> CLI --> FS
  JOBS --> FS
  EXP --> FS
  FS --> PG
  TRIAL --> RUNS
  RUNS -. "npm run export:web" .-> WEB
```

Sources: `src/run.ts`, `src/trial.ts`, `src/arms/mcp.ts`, `src/arms/cli.ts`, `src/agent/loop.ts`, `src/experiment/control.ts`, `infra/compose.yml`, `scripts/export-web-data.ts`.

- **`src/run.ts`**: the batch runner. It asks Flagsmith for each trial's arm, runs the trial, sends the outcome events, and stops on the kill switch or the spend cap.
- **`src/trial.ts`**: one trial end to end. It creates the sandbox, takes a snapshot, opens the arm, runs the agent, takes a second snapshot, reads the audit log, grades the job, writes the redacted record and deletes the sandbox.
- **`src/arms/`**: the three interfaces. `mcp.ts` connects to the Flagsmith MCP server with the sandbox key. `cli.ts` starts a container from the CLI image, with the skill mounted read-only for `cli_skill`. `skill.ts` pins each skill revision by SHA-256.
- **`src/agent/`**: the Messages API tool loop, cost accounting, the spend cap and the scripted dry-run agent used in CI.
- **`src/jobs/` and `src/lab/`**: the 16 job templates, their reference solutions, the graders, sandbox seeding, snapshots, diffs and the audit log check.
- **`src/experiment/`**: the experiment control plane, SDK assignment and events, the ops flags, manifests and the readout.
- **Local lab**: Flagsmith, its task processor, Postgres and the MCP server, bound to 127.0.0.1. Postgres is also the experiment warehouse.

| Folder | What it holds | Status |
| --- | --- | --- |
| `src/` | The harness | Implemented |
| `infra/` | The lab and the CLI sandbox image | Implemented |
| `skills/flagsmith-ops/`, `skills/flagsmith-ops-v2/` | Skill revisions 1 and 2, both run in paid trials | Implemented |
| `skills/flagsmith-ops-v3/` | Skill revision 3, pinned but not run in a paid comparison | Partial |
| `skills/flagsmith-release-gate/` | The staged release gate skill, with a credential-free demo and a local smoke test | Implemented |
| `src/matched/`, `guides/` | The matched MCP guidance study, planned by manifest, with a synthetic dry run | Partial |
| `web/`, `judge-site/` | The results site and its static build | Implemented |

## Context

Who uses Interface Wars and which outside services it talks to.

```mermaid
flowchart LR
  operator["Operator<br/>runs trials, ships the winner"]
  visitor["Visitor<br/>reads the results site"]
  subgraph sys["Interface Wars"]
    harness["Harness<br/>src/"]
    lab["Local Flagsmith lab<br/>127.0.0.1:8300"]
    site["Results site<br/>interfacewars.pallabdas.me"]
  end
  claude["Claude API"]
  render["Render<br/>static hosting"]
  github["GitHub Actions"]

  operator --> harness
  harness --> lab
  harness --> claude
  visitor --> site
  github --> render --> site
```

*C4 level 1, system context: Interface Wars and the outside services it calls.*

| Outside service | Data sent | When |
| --- | --- | --- |
| Claude API | The system prompt, the job task, the tool schemas and the tool results of one trial | Each agent turn (`src/agent/loop.ts`) |
| Render | A deploy request for one commit | After `checks` passes on `main` (`scripts/deploy-judge-site.mjs`) |
| GitHub Actions | The repository | Every push to `main` and every pull request (`.github/workflows/selftest.yml`) |

Flagsmith runs on the operator's machine, so trial data never leaves it except through the Claude API calls and the committed, redacted records.

## Main request: one trial

What happens when the runner starts a trial.

```mermaid
sequenceDiagram
  autonumber
  participant R as Runner
  participant F as Flagsmith control org
  participant S as Sandbox org
  participant A as Agent and arm
  participant C as Claude API
  R->>F: getExperimentFlag agent_interface, identity = trial id
  F-->>R: mcp, cli or cli_skill
  R->>S: create and seed the sandbox for the job
  R->>S: snapshot before
  R->>A: open the arm, send the task
  loop up to 30 turns
    A->>C: messages and tool schemas
    C-->>A: tool calls
    A->>S: MCP tool call or CLI command
    S-->>A: result
  end
  R->>S: snapshot after, read the audit log
  R->>R: grade the job, write the trial record to runs/
  R->>F: job_correct, no_collateral, cost_usd events
  R->>S: delete the sandbox
```

Sources: `src/run.ts`, `src/trial.ts`, `src/experiment/control.ts`, `src/lab/sandbox.ts`, `src/lab/audit.ts`.

## Data model

Trial records are JSON files in `runs/<run>/trials/`. `npm run evidence -- build main` projects them into a read-only SQLite index, which Git ignores.

```mermaid
erDiagram
  TRIALS ||--o{ TURNS : has
  TURNS ||--o{ CALLS : makes
  TRIALS ||--o{ CHANGES : records
  TRIALS {
    text trial_id PK
    text arm
    text template
    integer correct
    real cost_usd
    integer turns
  }
  TURNS {
    text trial_id FK
    integer turn_index
    text usage_json
    real cost_usd
  }
  CALLS {
    text trial_id FK
    integer turn_index FK
    integer call_index
    text name
    integer is_error
  }
  CHANGES {
    text trial_id FK
    integer change_index
    text path
    text before_json
    text after_json
  }
```

Sources: `src/evidence/schema.sql`, `src/evidence/index.ts`, `runs/main/trials/main-0138.json`.

| Entity | Stored in | What it holds |
| --- | --- | --- |
| Trial | `runs/<run>/trials/<id>.json`, table `trials` | Arm, model, template, task, grade, reasons, collateral, outcome, final text, cost, usage, turns and time |
| Turn | The `transcript` field, table `turns` | The model's text, token usage, cost and stop reason for each turn |
| Call | The `transcript` field, table `calls` | Each tool call's name, input, clipped output, error flag and time |
| Change | The `changes` field, table `changes` | Each changed sandbox path with its value before and after |
| Experiment state | Flagsmith's Postgres database | Identities, the `agent_interface` exposures, metric events and the rollout decision |

## Deployment

```mermaid
flowchart LR
  dev["Push to main"] --> ci["checks workflow<br/>typecheck, tests, site, selftest"]
  ci --> deploy["deploy workflow<br/>scripts/deploy-judge-site.mjs"]
  deploy -- "RENDER_DEPLOY_HOOK" --> host["Render static site<br/>judge-site/dist"]
  host --> domain["interfacewars.pallabdas.me<br/>CNAME"]
```

Sources: `.github/workflows/selftest.yml`, `.github/workflows/deploy.yml`, `render.yaml`, `judge-site/build.mjs`.

Render auto-deploy is off. The deploy workflow reads `/version.json` from the live site. If the live release already includes the commit, it leaves it in place. Otherwise it calls the deploy hook for that commit, waits for `/version.json` to name it, and checks the home page, its data files, `robots.txt`, `sitemap.xml` and one trial page.

## What is not built yet

| Part | Status | Evidence |
| --- | --- | --- |
| Paid run of skill revision 3 | Partial | `skills/flagsmith-ops-v3/SKILL.md`, `src/arms/skill.ts` |
| Paid run of the matched MCP guidance study | Partial | `prereg/MCP_GUIDANCE_V1.md`, `src/matched/` |
| Audit log check on the archived `main` trials | Not possible | The archive predates `src/lab/audit.ts`. The check runs on new trials only |
