# Interface Wars demo run sheet

The target runtime is 2 minutes 45 seconds, under the 3-minute limit. Everything on screen is real: the live judge site,
the Flagsmith dashboard of the lab that ran the experiment, and real agents running in the terminal. A face-cam bubble
sits in one corner. Record each scene as its own take, then join the takes.

## Before recording

1. Check the lab and print the dashboard links ([live demo runbook](LIVE_DEMO.md)):

   ```bash
   npm run live -- --check
   npm run live -- --links
   ```

2. Rehearse the live race once, then delete its sandboxes:

   ```bash
   npm run live -- --arms mcp,cli,cli_skill --race
   npm run live -- --cleanup
   ```

3. Set up the screen:
   - Use a clean Chrome window with the bookmarks bar hidden, 125% zoom and Do Not Disturb on.
   - Log in to the Flagsmith dashboard at http://127.0.0.1:8300 as `lab@interface-wars.test`.
   - Use a terminal with a large font, in the repository folder.

4. Open these tabs, in this order:
   1. The kickoff stream at 23:28: https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1408s
   2. The judge site: https://interfacewars.pallabdas.me/
   3. The shipped experiment in Flagsmith: the first `--links` line, ending in `/experiments/1`.
   4. The control project's features in Flagsmith: the `--links` line ending in `/features`.
   5. The matched arena replay: https://interfacewars.pallabdas.me/arena/start_experiment?mcp=main-0138&cli=main-0074&cli_skill=main-0154
   6. The upstream metric fix: https://github.com/Flagsmith/flagsmith/pull/9159

5. Keep these off camera:
   - `.env` and `runs/lab.local.json`.
   - The Flagsmith SDK keys page and the organisation API keys page.
   - Raw trial JSON.

   The live runner masks sandbox keys in its output. The dashboard links it prints contain a local sandbox
   environment key. Keep them in the terminal, or click them instead of showing the address bar up close.

## Takes

| Time | Screen and action | Line | Leave visible |
|---|---|---|---|
| 0:00–0:15 | Face cam, then tab 1 playing at 23:28 | "On the Toggle Wars kickoff, the Flagsmith team said they prefer the CLI to the MCP server for agents. We tested that claim on real Flagsmith jobs." | The kickoff stream |
| 0:15–0:35 | Tab 2: hero, then scroll to the verdict | "Two hundred fifty-five trials. Claude Haiku did one of sixteen real release jobs in a fresh Flagsmith sandbox, through MCP, the CLI, or the CLI plus our Agent Skill." | Hero, verdict |
| 0:35–1:05 | Tab 3: hypothesis, winner banner, results cards, rollout. Click Metrics in the sidebar. | "Flagsmith ran the experiment itself. A multivariate flag assigned every trial, the outcomes came back as events, and Flagsmith's own Bayesian result puts the skill at plus 27.9 percent over MCP." | `> 99% Winner Probability`, `255` enrolled, `cli_skill rolled out`, three metrics |
| 1:05–1:40 | Terminal: `npm run live -- --arms mcp,cli,cli_skill --race`. Then click the MCP link and the skill link it prints. | "Now live: the same job, three agents at once. MCP has no tool that starts an experiment, and its update is rejected. The skill agent reads the skill and starts it in about five calls, for less than a fifth of a cent." | MCP `error` lines, `CORRECT` for CLI + skill, Draft and Running in the two sandboxes |
| 1:40–2:05 | Tab 2: the results section | "Under the registered grader: MCP 68 of 87, CLI 75 of 82, CLI plus skill 86 of 86. The skill wins and bare CLI is inconclusive. If staged drafts must have enrollment off, the skill's win is inconclusive too. The MCP tool list alone is 29,270 tokens per request; bash is 611." | Both readings, the token line |
| 2:05–2:30 | Tab 4: turn `trials_enabled` off. Terminal: `npm run live`. Turn it back on. Terminal: `npm run live`. | "The kill switch and the spend cap are Flagsmith flags. With it off, no agent starts. A person approved the winner, so every new agent now gets the skill from the same flag." | `No agent started`, `agent_interface = cli_skill`, `CORRECT` |
| 2:30–2:45 | Tab 6, then the end card | "We sent twelve findings back to Flagsmith as three PRs and five issues. The repo replays every trial, and the site shows each one." | PR #9159, repo URL, site URL |

The live race takes about 45 seconds because the bare CLI explores longest. Speed up or trim the middle in the edit.
Keep the final `CORRECT` and `WRONG` lines and the links on screen.

## If a live take fails

- **The race misbehaves.** Use tab 5 instead. It is the archived matched job: MCP `main-0138` failed with 2 tool errors, CLI `main-0074` used 18 calls and left the experiment created, and CLI + skill `main-0154` passed in 4 calls for $0.0014.
- **The lab or the API is down.** Record the offline replay for the comparison and closed-loop beats. It needs no API key, Docker or network:

  ```bash
  npm ci
  npm run demo
  ```

  It prints the matched comparison, both readings, the approval and the six post-ship jobs.

## After recording

```bash
npm run live -- --cleanup
```
