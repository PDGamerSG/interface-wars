# Third-party notices

The results site in `web/` bundles the fonts and code below into its build. The harness uses the other components at run time. Each keeps its own license.

| Component | How it is used | License |
| --- | --- | --- |
| [Space Grotesk](https://github.com/floriankarsten/space-grotesk), [Inter](https://github.com/rsms/inter), [Geist Mono](https://github.com/vercel/geist-font), [Silkscreen](https://github.com/googlefonts/silkscreen) | Site fonts, bundled through the Fontsource packages | OFL-1.1 |
| [three.js](https://threejs.org) | The 3D scenes on the site | MIT |
| [React](https://react.dev), [React Router](https://reactrouter.com) | The site's interface and routes | MIT |
| [Phosphor Icons](https://phosphoricons.com) | Icons on the site | MIT |
| [marked](https://marked.js.org) | Renders the repository's Markdown files on the Method page | MIT |
| [Flagsmith](https://github.com/Flagsmith/flagsmith) 2.295.2 and its MCP server | Run unchanged in the local lab from the official Docker images. Not bundled | BSD-3-Clause |
| [Flagsmith CLI](https://github.com/Flagsmith/flagsmith-cli) 2.0.0 | Installed in the CLI sandbox image. Not bundled | MIT |
| [`@flagsmith/nodejs`](https://github.com/Flagsmith/flagsmith-nodejs-client) | Arm assignment and outcome events | MIT |
| [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript) | Calls to the Claude API | Apache-2.0 |
| [`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk) | The MCP client of the `mcp` arm | MIT |
