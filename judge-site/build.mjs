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

// Client-side routes get their own index.html so a refresh or a shared link works on any static host.
const shell = readFileSync(join(dist, 'index.html'));
const jobs = JSON.parse(readFileSync(join(data, 'jobs.json'), 'utf8'));
const trials = JSON.parse(readFileSync(join(data, 'trials.json'), 'utf8'));
const routes = ['arena', 'trials', 'method', ...jobs.map((job) => `arena/${job.id}`), ...trials.map((trial) => `trials/${trial.id}`)];
for (const route of routes) {
  const dir = join(dist, ...route.split('/'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), shell);
}
writeFileSync(join(dist, '404.html'), shell);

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
