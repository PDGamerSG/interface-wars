// Runs real agents on one Flagsmith job in front of an audience, against the local lab.
//   node scripts/live.ts                                        # one agent; the agent_interface flag picks its interface
//   node scripts/live.ts --arms mcp,cli,cli_skill               # the same job in all three arms, one after another
//   node scripts/live.ts --arms mcp,cli,cli_skill --race        # the same, all three at once
//   node scripts/live.ts --template create_flag                 # any of the 16 job templates (default start_experiment)
//   node scripts/live.ts --cleanup                              # delete the sandboxes that live runs kept
//
// Each tool call is printed as it returns. The sandbox organisation stays in Flagsmith after grading, so the result
// can be opened in the dashboard, and runs/live.local.env points the host Flagsmith CLI at the last sandbox.
// Trial records go to runs/live/, which is ignored by Git. Spend goes to the same ledger and cap as every run.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARMS, type ArmName } from '../src/arms/types.ts';
import type { AgentEvent } from '../src/agent/loop.ts';
import type { Sandbox } from '../src/lab/sandbox.ts';

export type Secret = [value: string, label: string];

export function maskSecrets(text: string, secrets: readonly Secret[]) {
  let out = text;
  for (const [value, label] of secrets) if (value) out = out.replaceAll(value, label);
  return out;
}

export function parseArms(raw: string | undefined): ArmName[] | 'flag' {
  if (!raw || raw === 'flag') return 'flag';
  const arms = raw.split(',').map((a) => a.trim()).filter(Boolean);
  for (const a of arms) if (!(ARMS as readonly string[]).includes(a)) throw new Error(`Unknown arm "${a}". Use ${ARMS.join(', ')} or flag.`);
  if (new Set(arms).size !== arms.length) throw new Error('Each arm can appear once.');
  return arms as ArmName[];
}

const oneLine = (s: string, max: number) => {
  const flat = s.replace(/\s+/g, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
};

// A bash call shows its command; an MCP call shows the tool name and its arguments.
export function describeCall(name: string, input: unknown, max = 110) {
  const command = (input as { command?: unknown } | null)?.command;
  if (typeof command === 'string') return '$ ' + oneLine(command, max - 2);
  return oneLine(`${name}(${JSON.stringify(input ?? {})})`, max);
}

export function cliEnv(s: Sandbox, flagsmithUrl: string) {
  const host = new URL(flagsmithUrl).host.replace(/[^A-Za-z0-9]/g, '_');
  return [
    `# Host Flagsmith CLI against live sandbox ${s.trialId} (organisation ${s.organisationId}). Local lab only.`,
    `export FLAGSMITH_API_URL=${flagsmithUrl}`,
    `export FLAGSMITH_SDK_API_URL=${flagsmithUrl}`,
    `export FLAGSMITH_ORGANISATION=${s.organisationId}`,
    `export FLAGSMITH_PROJECT=${s.projectId}`,
    `export FLAGSMITH_ENVIRONMENT=${s.env.Production.key}`,
    `export FLAGSMITH_API_KEY_${host}=${s.apiKey}`,
    'export FLAGSMITH_NO_INPUT=1',
    '',
  ].join('\n');
}

if (import.meta.main) await main();

async function main() {
  const { loadEnvFile, RUNS, FLAGSMITH_URL, readLab } = await import('../src/lab/config.ts');
  loadEnvFile();
  const { createAdmin } = await import('../src/flagsmith/admin.ts');
  const args = process.argv.slice(2);
  const opt = (name: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const color = process.stdout.isTTY && !process.env.NO_COLOR;
  const paint = (code: string, s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  const ARM_COLOR: Record<ArmName, string> = { mcp: '38;5;175', cli: '38;5;75', cli_skill: '38;5;214' };
  const ARM_LABEL: Record<ArmName, string> = { mcp: 'MCP', cli: 'CLI', cli_skill: 'CLI + skill' };
  const dryRun = process.env.IW_DRY_RUN === '1';

  if (args.includes('--check')) {
    const { execFileSync } = await import('node:child_process');
    const { readOpsFlags } = await import('../src/experiment/ops.ts');
    const { spentUsd, capUsd } = await import('../src/agent/budget.ts');
    const { MCP_URL } = await import('../src/lab/config.ts');
    const run = (bin: string, a: string[]) => {
      try { return execFileSync(bin, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
    };
    const status = async (url: string) => (await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null))?.status ?? 0;
    const ops = await readOpsFlags();
    const checks: [string, boolean, string][] = [
      ['Flagsmith API', (await status(`${FLAGSMITH_URL}/health`)) === 200, FLAGSMITH_URL],
      // The MCP server answers 401 without an organisation key, which proves it is up.
      ['Flagsmith MCP server', [200, 401, 405, 406].includes(await status(MCP_URL)), MCP_URL],
      ['CLI arm image', run('docker', ['image', 'inspect', 'interface-wars-cli:2.0.0', '--format', 'ok']) === 'ok', 'interface-wars-cli:2.0.0'],
      ['Anthropic key in .env', Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN), 'ANTHROPIC_API_KEY'],
      ['Ops flags', ops.source === 'flagsmith' && ops.trialsEnabled, `trials_enabled ${ops.trialsEnabled ? 'on' : 'off'}, spend_cap_usd ${ops.spendCapUsd ?? 'unread'}`],
      ['Spend under cap', spentUsd() < capUsd(), `$${spentUsd().toFixed(4)} of $${capUsd()}`],
      ['Host Flagsmith CLI', run('flagsmith', ['--version']).includes('v2.'), run('flagsmith', ['--version']) || 'npm i -g @flagsmith/cli@2.0.0'],
    ];
    for (const [name, ok, detail] of checks) console.log(`${ok ? paint('32', 'ok  ') : paint('31', 'FAIL')}  ${name.padEnd(22)} ${detail}`);
    process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
  }

  if (args.includes('--links')) {
    const lab = readLab();
    const base = `${FLAGSMITH_URL}/project/${lab.control.projectId}/environment/${lab.control.environmentKey}`;
    console.log(`Flagsmith dashboard: ${FLAGSMITH_URL}  (log in as ${lab.admin.email})`);
    console.log('Copy the password to the clipboard: node -p "require(\'./runs/lab.local.json\').admin.password" | pbcopy\n');
    console.log(`The shipped experiment and its results:  ${base}/experiments${lab.experiment ? '/' + lab.experiment.experimentId : ''}`);
    console.log(`Its three metrics:                       ${base}/metrics`);
    console.log(`agent_interface and the ops flags:       ${base}/features`);
    console.log(`Every trial identity:                    ${base}/identities`);
    return;
  }

  if (args.includes('--cleanup')) {
    const admin = createAdmin(FLAGSMITH_URL, { kind: 'token', value: readLab().admin.token });
    const list = await admin.get('/api/v1/organisations/');
    const orgs: { id: number; name: string }[] = Array.isArray(list) ? list : list.results ?? [];
    const kept = orgs.filter((o) => o.name.startsWith('sbx-live-'));
    for (const o of kept) await admin.del(`/api/v1/organisations/${o.id}/`);
    console.log(`Deleted ${kept.length} live sandbox organisation${kept.length === 1 ? '' : 's'}.`);
    return;
  }

  const { TEMPLATES, jobFor } = await import('../src/jobs/catalog.ts');
  const { runTrial } = await import('../src/trial.ts');
  const { checkBudget, setRemoteCap, spentUsd, capUsd } = await import('../src/agent/budget.ts');
  const { lockProject } = await import('../src/agent/project.ts');
  const { readOpsFlags, trialGate, KILL_SWITCH } = await import('../src/experiment/ops.ts');
  const { createAssigner, FLAG } = await import('../src/experiment/control.ts');

  const templateId = opt('template') ?? 'start_experiment';
  const index = TEMPLATES.findIndex((t) => t.id === templateId);
  if (index < 0) throw new Error(`Unknown template ${templateId}. Templates: ${TEMPLATES.map((t) => t.id).join(', ')}`);
  const requested = parseArms(opt('arms'));
  const race = args.includes('--race');

  if (!dryRun && !process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.error('Set ANTHROPIC_API_KEY in .env first.');
    process.exit(2);
  }
  if (!dryRun) process.once('exit', lockProject());

  // The same kill switch and spend cap as a batch run, read from the control organisation in Flagsmith.
  const ops = await readOpsFlags();
  if (ops.source === 'flagsmith') setRemoteCap(ops.spendCapUsd);
  const gate = trialGate(ops, { dryRun, allowOffline: process.env.IW_OPS_OFFLINE === '1' });
  if (!gate.start) {
    console.log(paint('1;31', `No agent started: ${gate.reason}.`));
    console.log(`Turn ${KILL_SWITCH} back on in Flagsmith, or run: node src/cli.ts ops:resume`);
    process.exit(2);
  }
  if (!dryRun) checkBudget();

  const stamp = 'live-' + new Date().toISOString().replace(/\D/g, '').slice(2, 14);
  const job = jobFor(index, stamp);
  let arms: { arm: ArmName; trialId: string }[];
  console.log(paint('1', `\nJob ${job.template} (${job.family}${job.heldOut ? ', held out' : ''})`));
  console.log(paint('2', oneLine(job.task, 400)));
  if (requested === 'flag') {
    const trialId = `${stamp}-agent`;
    const assigner = createAssigner();
    const arm = await assigner.assign(trialId);
    await assigner.close();
    console.log(`\nFlagsmith served ${paint('1', `${FLAG} = ${arm}`)} to identity ${trialId}.`);
    arms = [{ arm, trialId }];
  } else {
    arms = requested.map((arm) => ({ arm, trialId: `${stamp}-${arm}` }));
  }
  console.log(`Ops: ${KILL_SWITCH} on, spend so far $${spentUsd().toFixed(4)} of cap $${capUsd()}.${dryRun ? ' Dry run: scripted agent, no model calls.' : ''}\n`);

  const sandboxes = new Map<ArmName, Sandbox>();
  const tag = (arm: ArmName) => paint(ARM_COLOR[arm], `[${ARM_LABEL[arm]}]`.padEnd(14));

  async function one({ arm, trialId }: { arm: ArmName; trialId: string }) {
    let secrets: Secret[] = [];
    let calls = 0;
    const say = (line: string) => console.log(`${tag(arm)}${maskSecrets(line, secrets)}`);
    say(paint('2', `sandbox sbx-${trialId}, agent starting`));
    const record = await runTrial({
      run: 'live', index, trialId, arm, jobSeed: stamp, keepSandbox: true,
      onSandbox(s) {
        sandboxes.set(arm, s);
        secrets = [[s.apiKey, '[org-key]'], [s.env.Production.key, '[prod-env-key]'], [s.env.Development.key, '[dev-env-key]']];
      },
      onEvent(e: AgentEvent) {
        if (e.kind === 'text') {
          say(paint('2;3', oneLine(e.text, 120)));
          return;
        }
        calls++;
        const status = e.isError ? paint('31', 'error') : paint('32', 'ok');
        say(`${String(calls).padStart(2)} ${describeCall(e.name, e.input)}  ${status} ${paint('2', `${e.ms} ms`)}`);
        if (e.isError) say(paint('31', '   ' + oneLine(e.output, 140)));
      },
    });
    const verdict = record.correct ? paint('1;32', 'CORRECT') : paint('1;31', 'WRONG');
    const audit = record.writeAudit ? `, out-of-scope writes ${record.writeAudit.outOfScope.length}` : '';
    say(`${verdict}  ${record.toolCalls} calls, ${record.toolErrors} errors, ${record.turns} turns, $${record.costUsd.toFixed(4)}, ${Math.round(record.ms / 1000)} s, collateral ${record.collateral.length}${audit}`);
    for (const reason of [...record.reasons, ...record.collateral.map((c) => 'collateral ' + c.path)].slice(0, 4)) say(paint('31', '   ' + oneLine(reason, 140)));
    return record;
  }

  const records = race ? await Promise.all(arms.map(one)) : [];
  if (!race) for (const a of arms) records.push(await one(a));

  const page = job.template === 'create_metric' ? 'metrics' : job.family === 'experiments' ? 'experiments' : 'features';
  console.log(paint('1', '\nOpen the final state in Flagsmith') + ` (${FLAGSMITH_URL}, organisation switcher shows each sandbox):`);
  for (const r of records) {
    const s = sandboxes.get(r.arm)!;
    console.log(`  ${tag(r.arm)}${r.correct ? 'CORRECT' : 'WRONG  '}  ${FLAGSMITH_URL}/project/${s.projectId}/environment/${s.env.Production.key}/${page}`);
  }
  const last = sandboxes.get(records.find((r) => r.arm === 'cli_skill')?.arm ?? records.at(-1)!.arm)!;
  const envFile = join(RUNS, 'live.local.env');
  writeFileSync(envFile, cliEnv(last, FLAGSMITH_URL), { mode: 0o600 });
  console.log(`\nHost CLI: source runs/live.local.env && flagsmith feature list   (sandbox sbx-${last.trialId})`);
  console.log(`Records: runs/live/trials/. Spend now $${spentUsd().toFixed(4)} of cap $${capUsd()}. Remove kept sandboxes: npm run live -- --cleanup`);
}
