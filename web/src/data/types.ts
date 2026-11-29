export type ArmKey = 'mcp' | 'cli' | 'cli_skill';
export type Family = 'flags' | 'targeting' | 'experiments' | 'repair';

export interface ArmStats {
  n: number;
  correct: number;
  collateral: number;
  costTotal: number;
  meanCost: number;
  correctRate: number;
  collateralRate: number;
  costPerCorrect: number | null;
  meanTurns: number;
  meanTokensIn: number;
}

export type PerArm = Record<ArmKey, ArmStats>;

export interface Interval {
  point: number;
  low: number;
  high: number;
  iterations: number;
}

export interface Inference {
  lift: number;
  ci_low: number;
  ci_high: number;
  chance_to_win: number;
}

export interface Decision {
  verdict: 'WIN' | 'INCONCLUSIVE' | 'LOSS' | string;
  flagsmithWin: boolean;
  bootstrapWin: boolean;
  guardrailBreach: Record<string, boolean>;
  flagsmith: Inference;
  bootstrap: Interval;
}

export interface Readout {
  run: string;
  generatedAt: string;
  trials: number;
  model: string;
  effort: string;
  perArm: PerArm;
  perFamily: Record<Family, PerArm>;
  perTemplate: Record<string, PerArm>;
  heldOut: PerArm;
  srm: { total: number; observed: Record<ArmKey, number>; chiSquare: number; df: number; pValue: number };
  bootstrap: Record<'cli' | 'cli_skill', Record<string, Interval>>;
  flagsmith: {
    asOf: string;
    srmPValue: number | null;
    metrics: Record<string, { inference: Record<'cli' | 'cli_skill', Inference> }>;
  };
  decisions: Record<'cli' | 'cli_skill', Decision>;
  recommendation: { ship: ArmKey; reason: string };
  metrics: { name: string; event: string; aggregation: string; direction: string; expected: string; role: string }[];
}

export interface TrialRow {
  id: string;
  index: number;
  arm: ArmKey;
  template: string;
  family: Family;
  heldOut: boolean;
  correct: boolean;
  collateral: number;
  outcome: 'done' | 'failed' | 'turn_limit' | string;
  claimedDone: boolean;
  costUsd: number;
  turns: number;
  toolCalls: number;
  toolErrors: number;
  ms: number;
  tokensIn: number;
  tokensOut: number;
}

export interface Meta {
  run: string;
  model: string;
  effort: string;
  trials: number;
  firstTrialAt: string;
  lastTrialAt: string;
  runSpendUsd: number;
  projectSpendUsd: number;
  versions: { flagsmith: string; flagsmithMcp: string; flagsmithCli: string };
  interfaceTokens: {
    mcpTools: { tools: number; schemaBytes: number; tokens: number };
    bashTool: { tokens: number };
    skill: { bytes: number; tokens: number };
  };
  approval: {
    approvedArm: ArmKey;
    approver: string;
    at: string;
    experiment: { id: number; status: string; rollout_decision: string };
  };
  pilot: { trials: number; byArm: Record<ArmKey, { n: number; correct: number; costUsd: number }> };
  afterShip: { trials: number; rows: TrialRow[] };
}

export interface Job {
  id: string;
  family: Family;
  heldOut: boolean;
  exampleTask: string;
}

export interface ToolCall {
  name: string;
  input: unknown;
  output: unknown;
  isError: boolean;
  ms?: number;
}

export interface Turn {
  turn: number;
  text: string;
  calls: ToolCall[];
  usage: { input: number; output: number; cacheRead: number; cacheWrite: number };
  costUsd: number;
  stopReason: string;
}

export interface Change {
  path: string;
  before: unknown;
  after: unknown;
}

export interface Trial {
  trialId: string;
  index: number;
  arm: ArmKey;
  model: string;
  template: string;
  family: Family;
  heldOut: boolean;
  task: string;
  correct: boolean;
  reasons: string[];
  collateral: Change[];
  changes: Change[];
  outcome: string;
  finalText: string;
  costUsd: number;
  usage: { input: number; output: number; cacheRead: number; cacheWrite: number };
  toolCalls: number;
  toolErrors: number;
  turns: number;
  ms: number;
  transcript: Turn[];
  startedAt: string;
}
