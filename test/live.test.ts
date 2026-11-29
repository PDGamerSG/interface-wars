import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cliEnv, describeCall, maskSecrets, parseArms } from '../scripts/live.ts';
import type { Sandbox } from '../src/lab/sandbox.ts';

test('live output masks every sandbox credential', () => {
  const out = maskSecrets('key abc123 and env xyz789 and abc123 again', [['abc123', '[org-key]'], ['xyz789', '[prod-env-key]'], ['', '[empty]']]);
  assert.equal(out, 'key [org-key] and env [prod-env-key] and [org-key] again');
});

test('arms default to the flag and reject unknown or repeated arms', () => {
  assert.equal(parseArms(undefined), 'flag');
  assert.equal(parseArms('flag'), 'flag');
  assert.deepEqual(parseArms('mcp, cli_skill'), ['mcp', 'cli_skill']);
  assert.throws(() => parseArms('mcp,shell'), /Unknown arm "shell"/);
  assert.throws(() => parseArms('cli,cli'), /once/);
});

test('a bash call shows its command and an MCP call shows its tool and arguments', () => {
  assert.equal(describeCall('bash', { command: 'flagsmith   flag list\n| jq .' }), '$ flagsmith flag list | jq .');
  assert.equal(describeCall('list_experiments', { q: 'x' }), 'list_experiments({"q":"x"})');
  const long = describeCall('bash', { command: 'x'.repeat(300) }, 40);
  assert.equal(long.length, 40);
  assert.ok(long.endsWith('…'));
});

test('the host CLI env file points at the sandbox on the local lab', () => {
  const sandbox = {
    // The credential scan accepts a [REDACTED] placeholder after the key variable, so it stands in for the org key.
    trialId: 'live-1-cli_skill', organisationId: 7, projectId: 9, apiKey: '[REDACTED]',
    env: { Production: { id: 2, key: 'prod-key' }, Development: { id: 1, key: 'dev-key' } },
  } as unknown as Sandbox;
  const lines = cliEnv(sandbox, 'http://127.0.0.1:8300').split('\n');
  assert.ok(lines.includes('export FLAGSMITH_PROJECT=9'));
  assert.ok(lines.includes('export FLAGSMITH_ENVIRONMENT=prod-key'));
  assert.ok(lines.includes('export FLAGSMITH_API_KEY_127_0_0_1_8300=[REDACTED]'));
  assert.ok(lines.includes('export FLAGSMITH_NO_INPUT=1'));
});
