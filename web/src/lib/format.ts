import type { ArmKey } from '../data/types';

export const ARMS: ArmKey[] = ['mcp', 'cli', 'cli_skill'];

export const ARM: Record<ArmKey, { label: string; short: string; color: string; loadout: string; title: string }> = {
  mcp: { label: 'MCP', short: 'MCP', color: 'var(--arm-mcp)', loadout: '54 official MCP tools, no shell', title: 'The Toolbelt' },
  cli: { label: 'CLI', short: 'CLI', color: 'var(--arm-cli)', loadout: 'bash + Flagsmith CLI v2 + jq', title: 'The Terminal' },
  cli_skill: { label: 'CLI + Skill', short: 'CLI+SKILL', color: 'var(--arm-skill)', loadout: 'bash + CLI v2 + flagsmith-ops skill', title: 'The Scholar' },
};

export const FAMILY_LABEL: Record<string, string> = {
  flags: 'Flags',
  targeting: 'Targeting',
  experiments: 'Experiments',
  repair: 'Repair',
};

export const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
export const signedPct = (value: number, digits = 1) => `${value >= 0 ? '+' : '−'}${Math.abs(value * 100).toFixed(digits)}%`;
export const signedPts = (value: number, digits = 1) => `${value >= 0 ? '+' : '−'}${Math.abs(value * 100).toFixed(digits)}`;
export const usd = (value: number, digits = 4) => `$${value.toFixed(digits)}`;
export const int = (value: number) => Math.round(value).toLocaleString('en-US');
export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export const templateLabel = (id: string) => id.replace(/_/g, ' ');

export const REPO = 'https://github.com/PDGamerSG/interface-wars';
export const blob = (path: string) => `${REPO}/blob/main/${path}`;
export const tree = (path: string) => `${REPO}/tree/main/${path}`;
export const KICKOFF = 'https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1408s';
// Set to the demo video's URL once it is published; the hero, finale and footer then link to it.
export const DEMO_VIDEO: string | null = null;
