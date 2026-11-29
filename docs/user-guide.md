# User guide

Each page of the results site at [interfacewars.pallabdas.me](https://interfacewars.pallabdas.me/) and what it does. The site reads the committed, redacted export in `web/public/data/` and makes no calls to Flagsmith.

## Navigation

The header links to Verdict, Arena, Trials, Findings and Method, and to the GitHub repository. The 8-bit switch in the header changes the 3D scenes between pixelated and smooth rendering. The choice is kept in the browser's local storage.

## Home (`/`)

The landing page tells the story from top to bottom:

- **Hero.** The claim from the kickoff stream, the `agent_interface` switch you can drag or click, and the score card of the arm that shipped. "Replay one job, three ways" opens the arena on the Start Experiment job with one trial from each arm.
- **Fight card.** The three interfaces, with the same model, jobs and turn limit.
- **Verdict.** The registered result for each arm and what changes the interpretation.
- **Weight.** How many tokens the MCP tool list adds to every request.
- **Battlefield.** Every trial as a block, with the failures shown.
- **How.** How Flagsmith assigned the arms, scored the trials and shipped the winner.
- **Findings.** The problems found in Flagsmith and their upstream status.
- **After.** The post-ship agents that read the winner from the flag.

Sources: `web/src/pages/Home.tsx`.

## Arena (`/arena` and `/arena/<template>`)

One job, three arms. Pick any of the 16 job templates, grouped into flags, targeting, experiments and repair. The page shows each arm's score on that job, an example task, and three trials side by side. "Race replay" plays the three transcripts at once.

Sources: `web/src/pages/Arena.tsx`.

## Trials (`/trials`)

Every trial in one list. Search by trial ID or job, and filter by arm and by result. Each row opens the trial page.

Sources: `web/src/pages/Trials.tsx`.

## One trial (`/trials/<id>`)

The task, the turns, tool calls, tool errors, tokens, cost, time and model, then the transcript turn by turn next to the verifier's outcome. Long tool outputs fold, with a link to show them in full. Arrows at the top step to the previous and next trial, and "compare with the other arms" opens the arena for the same job.

Sources: `web/src/pages/TrialPage.tsx`.

## Method (`/method`)

The three arms, then tabs for the pre-registration, the Agent Skill, the deviations and the Flagsmith findings, each rendered from the file in the repository.

Sources: `web/src/pages/Method.tsx`.

## Sharing a page

Every route has its own title, description and canonical address, so a shared link previews the page it points to. All pages share the same preview image. An unknown address shows the not-found page.
