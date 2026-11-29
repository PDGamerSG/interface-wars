// Builds the judge site served at interfacewars.pallabdas.me. The site itself is the React app in web/; this script
// keeps Render's build command (npm --prefix judge-site run build) and publish path (judge-site/dist) unchanged.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const web = resolve(root, '..', 'web');
const data = join(web, 'public', 'data');
const dist = join(root, 'dist');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (args) => execFileSync(npm, args, { cwd: web, stdio: 'inherit' });

// Install the site's own dependencies (dev dependencies included: the build needs Vite and TypeScript).
if (process.env.CI || process.env.RENDER || !existsSync(join(web, 'node_modules'))) run(['ci', '--include=dev', '--no-audit', '--no-fund']);
run(['run', 'build']);

rmSync(dist, { recursive: true, force: true });
cpSync(join(web, 'dist'), dist, { recursive: true });

// The deploy workflow checks these three files at the site root.
for (const name of ['readout.json', 'meta.json', 'trials.json']) cpSync(join(data, name), join(dist, name));

// Client-side routes get their own index.html so a refresh or a shared link works on any static host. Each copy
// carries its own title, description and canonical URL, so a shared link previews the page it points to.
const SITE = 'https://interfacewars.pallabdas.me';
const ARM_LABEL = { mcp: 'MCP', cli: 'CLI', cli_skill: 'CLI + Skill' };
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const jobs = JSON.parse(readFileSync(join(data, 'jobs.json'), 'utf8'));
const trials = JSON.parse(readFileSync(join(data, 'trials.json'), 'utf8'));
const label = (id) => id.replace(/_/g, ' ');
const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (text, max = 200) => (text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text);

function head(html, { path, title, description, noindex = false }) {
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${attr(title)}</title>`],
    [/(<meta name="description" content=")[^"]*/, `$1${attr(description)}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${attr(title)}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${attr(title)}`],
    [/(<meta property="og:description" content=")[^"]*/, `$1${attr(description)}`],
    [/(<meta name="twitter:description" content=")[^"]*/, `$1${attr(description)}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${SITE}${path}`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${SITE}${path}`],
  ];
  for (const [pattern, value] of swaps) {
    if (!pattern.test(html)) throw new Error(`web/index.html lost the tag matched by ${pattern}`);
    html = html.replace(pattern, value);
  }
  if (noindex) html = html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace('</title>', '</title>\n    <meta name="robots" content="noindex" />');
  return html;
}

const score = (rows) =>
  Object.entries(ARM_LABEL)
    .map(([arm, name]) => {
      const mine = rows.filter((t) => t.arm === arm);
      return `${name} ${mine.filter((t) => t.correct).length}/${mine.length}`;
    })
    .join(', ');

const pages = [
  {
    path: '/arena',
    title: 'Arena · Interface Wars',
    description: 'Pick any of the 16 Flagsmith release jobs and replay how MCP, the CLI and the CLI with the Agent Skill handled it, side by side.',
  },
  {
    path: '/trials',
    title: 'All trials · Interface Wars',
    description: `All ${trials.length} counted trials of the main run in the order Flagsmith assigned them. Open any one to read its transcript and the state diff the verifier saw.`,
  },
  {
    path: '/method',
    title: 'Method · Interface Wars',
    description: 'The pre-registration, the Agent Skill, the deviations and the Flagsmith findings behind the Interface Wars experiment.',
  },
  ...jobs.map((job) => ({
    path: `/arena/${job.id}`,
    title: `${label(job.id)} · Arena · Interface Wars`,
    description: clip(`${score(trials.filter((t) => t.template === job.id))} on this job. Example task: ${job.exampleTask}`),
  })),
  ...trials.map((t) => ({
    path: `/trials/${t.id}`,
    title: `${t.id} · Interface Wars`,
    description: `${ARM_LABEL[t.arm]} agent on "${label(t.template)}": ${t.correct ? 'passed' : 'failed'} in ${t.turns} turns and ${t.toolCalls} tool calls for $${t.costUsd.toFixed(4)}. Full transcript and verifier diff.`,
  })),
];
for (const page of pages) {
  const dir = join(dist, ...page.path.slice(1).split('/'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), head(shell, page));
}
writeFileSync(join(dist, '404.html'), head(shell, { path: '/404', title: 'Not found · Interface Wars', description: 'This page is not served in any environment.', noindex: true }));
const routes = pages.map((page) => page.path);

// Crawlers get every route from the sitemap.
const urls = ['/', ...routes].map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n');
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// The deploy workflow polls this file to confirm which commit the live site serves.
// Render sets RENDER_GIT_COMMIT during a build. Local builds fall back to git.
function commit() {
  if (process.env.RENDER_GIT_COMMIT) return process.env.RENDER_GIT_COMMIT;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}
writeFileSync(join(dist, 'version.json'), JSON.stringify({ commit: commit(), builtAt: new Date().toISOString() }) + '\n');
console.log(`Built ${dist} with ${routes.length} route entry points`);
