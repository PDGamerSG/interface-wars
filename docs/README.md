# Documentation

Where to find each part of the Interface Wars documentation. Everything here describes the repository as it is, and statements cite the file they come from.

## Start here

| Document | What it covers |
| --- | --- |
| [README](../README.md) | What Interface Wars is, the team, the live link, the results, how it works and the quick start |
| [User guide](user-guide.md) | Each page of the results site and what it does |
| [Troubleshooting](TROUBLESHOOTING.md) | Install, lab, run, build and deploy problems |

## Suggested reading order

1. [README](../README.md): the results and the "How it works" diagram.
2. [Pre-registration](../prereg/PREREGISTRATION.md): what was fixed before the main run.
3. [Flagsmith findings](FLAGSMITH_FINDINGS.md): the problems found and their upstream status.
4. [Architecture](ARCHITECTURE.md): how the parts connect and what is not built yet.
5. [Operations](OPERATIONS.md): how to run a fresh experiment.

## Reference

| Document | What it covers |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | The parts, outside services, one trial step by step, the data model and deployment |
| [Configuration](CONFIGURATION.md) | Every environment variable, its default and what reads it |
| [Operations](OPERATIONS.md) | Replay, fresh experiments, the ops flags, the judge site, the evidence index, manifests and the release gate |
| [Flagsmith findings](FLAGSMITH_FINDINGS.md) | Twelve problems in Flagsmith 2.295.2 and its MCP server, with trials and upstream status |
| [Live demo](LIVE_DEMO.md) | Running real agents on the local lab while recording |
| [Demo run sheet](DEMO_STORYBOARD.md) | The timed demo presentation |
| [Evidence index](EVIDENCE_INDEX.md) | Building and querying the SQLite projection of the trial records |
| [Experiment manifests](EXPERIMENT_MANIFESTS.md) | The manifest fields and the matched MCP study |
| [Release gate](RELEASE_GATE.md) | The staged release gate skill and its tests |
| [Website plan](WEBSITE_PLAN.md) | The original plan for the results site |
