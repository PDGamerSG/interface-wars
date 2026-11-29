import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, Crown, Flag, GitPullRequest, Bug, Play } from '@phosphor-icons/react';
import type { ArmKey } from '../data/types';
import { useCore, useText, type Core } from '../data/load';
import { ARM, ARMS, DEMO_VIDEO, FAMILY_LABEL, KICKOFF, REPO, blob, int, pct, secs, signedPct, signedPts, templateLabel, tree, usd } from '../lib/format';
import { useFlags } from '../lib/flags';
import { parseFindings, renderMarkdown } from '../lib/markdown';
import { ArmTag, CountUp, ErrorNote, HpBar, Reveal, SectionLabel } from '../components/ui';
import { PixelSprite } from '../components/pixel';
import { hasWebGL } from '../lib/webgl';
import type { HoverInfo } from '../three/BattlefieldScene';

const HeroScene = lazy(() => import('../three/HeroScene'));
const BattlefieldScene = lazy(() => import('../three/BattlefieldScene'));
const TokenScene = lazy(() => import('../three/TokenScene'));

export const SHOWCASE = '/arena/start_experiment?mcp=main-0138&cli=main-0074&cli_skill=main-0154';

export default function Home() {
  const { data, error } = useCore();
  useEffect(() => {
    document.title = 'Interface Wars · MCP vs CLI vs CLI + Skill, decided by Flagsmith';
  }, []);
  return (
    <>
      <Hero core={data} />
      <Ticker core={data} />
      {error && (
        <div className="container">
          <ErrorNote error={error} />
        </div>
      )}
      {data && (
        <>
          <FightCard core={data} />
          <Verdict core={data} />
          <WeightClass core={data} />
          <Battlefield core={data} />
          <Pipeline core={data} />
          <Findings />
          <AfterTheWar core={data} />
          <Finale />
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- hero

function Hero({ core }: { core: Core | null }) {
  const { pixelated } = useFlags();
  const [arm, setArm] = useState<ArmKey>('mcp');
  const touched = useRef(false);
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setArm('cli_skill');
      return;
    }
    const timers = [
      window.setTimeout(() => !touched.current && setArm('cli'), 1500),
      window.setTimeout(() => !touched.current && setArm('cli_skill'), 2900),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const choose = (next: ArmKey) => {
    touched.current = true;
    setArm(next);
  };
  const stats = core?.readout.perArm[arm];
  const shipped = core?.meta.approval.approvedArm;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__glow" aria-hidden="true" />
      <div className="container hero__grid">
        <div className="hero__copy">
          <div className="eyebrow">
            <span className="live-dot" aria-hidden="true" />
            Toggle Wars 2026 · Track 01 · Test something real
          </div>
          <h1 id="hero-title" className="hero__title">
            <span className="line">Interface</span>
            <span className="line">
              Wars<span className="hero__cursor" aria-hidden="true" />
            </span>
          </h1>
          <p className="hero__lede">
            On the kickoff stream the Flagsmith team said the CLI is <q>more performant</q> than their MCP server. We tested it.{' '}
            <strong>255 Claude agents</strong> did real release jobs in fresh Flagsmith sandboxes, a Flagsmith flag picked each agent’s interface, and
            Flagsmith Experimentation scored the fight and shipped the winner.
          </p>
          <div className="hero__ctas">
            <Link className="btn btn--primary" to={SHOWCASE}>
              <Play weight="fill" aria-hidden="true" /> Replay one job, three ways
            </Link>
            <Link className="btn btn--ghost" to="/#verdict">
              Read the verdict <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="hero__sources">
            <a className="hero__source" href={KICKOFF}>
              Kickoff stream at 23:28 <ArrowUpRight aria-hidden="true" />
            </a>
            {DEMO_VIDEO && (
              <a className="hero__source" href={DEMO_VIDEO}>
                Demo video <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            <a className="hero__source" href={REPO}>
              Source and evidence on GitHub <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero__stage">
          <div className="stage__frame">
            <span className="corner corner--tl" aria-hidden="true" />
            <span className="corner corner--tr" aria-hidden="true" />
            <span className="corner corner--bl" aria-hidden="true" />
            <span className="corner corner--br" aria-hidden="true" />
            <div className="stage__flag mono" aria-hidden="true">
              <Flag weight="fill" /> agent_interface
            </div>
            {webgl ? (
              <Suspense fallback={<StaticSwitch arm={arm} />}>
                <HeroScene arm={arm} onArm={choose} pixelated={pixelated} />
              </Suspense>
            ) : (
              <StaticSwitch arm={arm} />
            )}
            <p className="stage__hint mono" aria-hidden="true">
              drag or click the switch
            </p>
          </div>
          <div className="selector" role="radiogroup" aria-label="Show an arm's result">
            {ARMS.map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={arm === key}
                className={`selector__item ${arm === key ? 'is-on' : ''}`}
                style={{ '--c': ARM[key].color } as CSSProperties}
                onClick={() => choose(key)}
              >
                <span className="selector__value mono">{key}</span>
                <span className="selector__label">{ARM[key].label}</span>
              </button>
            ))}
          </div>
          <div className="hud" style={{ '--c': ARM[arm].color } as CSSProperties} aria-live="polite">
            {stats ? (
              <>
                <div className="hud__head">
                  <ArmTag arm={arm} />
                  <span className="hud__title">{ARM[arm].loadout}</span>
                  {shipped === arm && (
                    <span className="chip chip--gold">
                      <Crown weight="fill" aria-hidden="true" /> Shipped
                    </span>
                  )}
                </div>
                <div className="hud__stats">
                  <div>
                    <b className="tabular">
                      {stats.correct}/{stats.n}
                    </b>
                    <span>jobs correct</span>
                  </div>
                  <div>
                    <b className="tabular">{usd(stats.meanCost)}</b>
                    <span>mean cost / trial</span>
                  </div>
                  <div>
                    <b className="tabular">{int(stats.meanTokensIn)}</b>
                    <span>input tokens / trial</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="hud__loading mono">reading runs/main/readout.json…</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function StaticSwitch({ arm }: { arm: ArmKey }) {
  return (
    <div className="static-switch" data-arm={arm} aria-hidden="true">
      <span />
    </div>
  );
}

function Ticker({ core }: { core: Core | null }) {
  const items = core
    ? [
        `${core.meta.trials} trials`,
        '16 job templates',
        '3 arms',
        '1 feature flag',
        `Flagsmith ${core.meta.versions.flagsmith} self-hosted`,
        `model ${core.meta.model}`,
        `SRM p = ${core.readout.srm.pValue.toFixed(2)}`,
        `${usd(core.meta.runSpendUsd, 2)} for the whole main run`,
        `0 out-of-scope final changes`,
        `rollout_decision = ${core.meta.approval.experiment.rollout_decision}`,
      ]
    : ['Interface Wars', 'MCP vs CLI vs CLI + Skill', 'decided by Flagsmith'];
  const row = (
    <>
      {items.map((item) => (
        <span key={item}>
          {item}
          <i aria-hidden="true">✦</i>
        </span>
      ))}
    </>
  );
  return (
    <div className="ticker" aria-label={items.join(', ')}>
      <div className="ticker__track" aria-hidden="true">
        {row}
        {row}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- fight card

function FightCard({ core }: { core: Core }) {
  const { readout, trials, meta } = core;
  const meanMs = useMemo(() => {
    const out = {} as Record<ArmKey, number>;
    for (const arm of ARMS) {
      const rows = trials.filter((t) => t.arm === arm);
      out[arm] = rows.reduce((s, t) => s + t.ms, 0) / rows.length;
    }
    return out;
  }, [trials]);
  return (
    <section className="section" id="fight-card" aria-labelledby="fight-title">
      <div className="container">
        <SectionLabel index="01">The fight card</SectionLabel>
        <div className="section__head">
          <h2 id="fight-title">Three interfaces. Same model, same jobs, same 30-turn limit.</h2>
          <p>
            Every agent was Claude Haiku 5.5 at medium effort. Only the interface changed. Flagsmith’s multivariate flag <code>agent_interface</code> chose
            which one each trial got.
          </p>
        </div>
        <div className="fighters">
          {ARMS.map((arm, i) => {
            const s = readout.perArm[arm];
            const champ = meta.approval.approvedArm === arm;
            return (
              <Reveal key={arm} as="article" className={`fighter ${champ ? 'is-champ' : ''}`} style={{ '--c': ARM[arm].color, '--i': i } as CSSProperties}>
                <div className="fighter__top">
                  <span className="mono">P{i + 1}</span>
                  {champ ? (
                    <span className="chip chip--gold">
                      <Crown weight="fill" aria-hidden="true" /> Champion
                    </span>
                  ) : (
                    <span className="mono fighter__seed">{arm === 'mcp' ? 'control' : 'challenger'}</span>
                  )}
                </div>
                <div className="fighter__sprite">
                  <PixelSprite arm={arm} />
                  <span className="fighter__shadow" aria-hidden="true" />
                </div>
                <h3>{ARM[arm].label}</h3>
                <p className="fighter__alias pixel">{ARM[arm].title}</p>
                <p className="fighter__loadout mono">{ARM[arm].loadout}</p>
                <div className="fighter__record">
                  <span className="tabular">
                    <CountUp value={s.correct} />
                  </span>
                  <span className="fighter__dash">–</span>
                  <span className="tabular fighter__losses">{s.n - s.correct}</span>
                  <small>wins – losses</small>
                </div>
                <HpBar value={s.correctRate} color={ARM[arm].color} label={`${pct(s.correctRate)} of jobs correct`} />
                <dl className="fighter__stats">
                  <div>
                    <dt>Correct</dt>
                    <dd className="tabular">{pct(s.correctRate)}</dd>
                  </div>
                  <div>
                    <dt>Cost / trial</dt>
                    <dd className="tabular">{usd(s.meanCost)}</dd>
                  </div>
                  <div>
                    <dt>Turns</dt>
                    <dd className="tabular">{s.meanTurns.toFixed(1)}</dd>
                  </div>
                  <div>
                    <dt>Input tokens</dt>
                    <dd className="tabular">{int(s.meanTokensIn)}</dd>
                  </div>
                  <div>
                    <dt>Mean time</dt>
                    <dd className="tabular">{secs(meanMs[arm])}</dd>
                  </div>
                  <div>
                    <dt>Out of scope</dt>
                    <dd className="tabular">{s.collateral}</dd>
                  </div>
                </dl>
              </Reveal>
            );
          })}
          <span className="vs vs--1 pixel" aria-hidden="true">
            VS
          </span>
          <span className="vs vs--2 pixel" aria-hidden="true">
            VS
          </span>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- verdict

function Interval({ low, high, point, min, max, color, format }: { low: number; high: number; point: number; min: number; max: number; color: string; format: (v: number) => string }) {
  const x = (v: number) => `${((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 100}%`;
  return (
    <div className="interval" style={{ '--c': color } as CSSProperties}>
      <div className="interval__axis">
        <span className="interval__zero" style={{ left: x(0) }} />
        <span className="interval__bar" style={{ left: x(low), width: `calc(${x(high)} - ${x(low)})` }} />
        <span className="interval__point" style={{ left: x(point) }} />
      </div>
      <div className="interval__labels mono">
        <span>{format(low)}</span>
        <b>{format(point)}</b>
        <span>{format(high)}</span>
      </div>
    </div>
  );
}

function Verdict({ core }: { core: Core }) {
  const { readout, trials, meta } = core;
  const gap = useMemo(() => {
    const failing = new Set(trials.filter((t) => t.arm === 'mcp' && !t.correct).map((t) => t.template));
    const rest = trials.filter((t) => !failing.has(t.template));
    const score = (arm: ArmKey) => {
      const rows = rest.filter((t) => t.arm === arm);
      return `${rows.filter((t) => t.correct).length}/${rows.length}`;
    };
    const cliFails = trials.filter((t) => t.arm === 'cli' && !t.correct);
    return {
      templates: failing.size,
      mcpFails: trials.filter((t) => t.arm === 'mcp' && !t.correct).length,
      others: 16 - failing.size,
      mcp: score('mcp'),
      cli: score('cli'),
      skill: score('cli_skill'),
      cliFails: cliFails.length,
      cliClaimed: cliFails.filter((t) => t.claimedDone).length,
    };
  }, [trials]);
  const { cli, cli_skill: skill } = readout.perArm;
  const comparisons: { arm: 'cli_skill' | 'cli'; name: string }[] = [
    { arm: 'cli_skill', name: 'CLI + Skill vs MCP' },
    { arm: 'cli', name: 'CLI vs MCP' },
  ];
  return (
    <section className="section section--verdict" id="verdict" aria-labelledby="verdict-title">
      <div className="container">
        <SectionLabel index="02">The verdict</SectionLabel>
        <div className="verdict">
          <Reveal className="verdict__lead">
            <h2 id="verdict-title">
              <span style={{ color: 'var(--arm-skill)' }}>CLI + Skill</span> won the registered test. Bare CLI stayed <em>inconclusive</em>.
            </h2>
            <p>{readout.recommendation.reason}</p>
            <div className="approval">
              <div className="approval__row mono">
                <span>experiment #{meta.approval.experiment.id}</span>
                <span className="chip">{meta.approval.experiment.status}</span>
              </div>
              <div className="approval__decision">
                <span className="mono">rollout_decision</span>
                <b>= {meta.approval.experiment.rollout_decision}</b>
              </div>
              <p>
                Approved by {meta.approval.approver} on{' '}
                {new Date(meta.approval.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC after reading the
                registered evidence. <a href={blob('runs/main/approval.json')}>approval.json</a>
              </p>
            </div>
          </Reveal>
          <div className="verdict__cards">
            {comparisons.map(({ arm, name }, i) => {
              const decision = readout.decisions[arm];
              const cost = readout.flagsmith.metrics.cost_usd.inference[arm];
              const win = decision.verdict === 'WIN';
              return (
                <Reveal key={arm} as="article" className={`compare ${win ? 'is-win' : ''}`} style={{ '--c': ARM[arm].color, '--i': i } as CSSProperties}>
                  <header>
                    <h3>{name}</h3>
                    <span className={`verdict-chip ${win ? 'is-win' : 'is-open'}`}>{decision.verdict}</span>
                  </header>
                  <div className="compare__row">
                    <div className="compare__label">
                      <b>Flagsmith Bayesian lift</b>
                      <span>job_correct, relative, 95% interval</span>
                    </div>
                    <Interval low={decision.flagsmith.ci_low} high={decision.flagsmith.ci_high} point={decision.flagsmith.lift} min={-0.1} max={0.5} color={ARM[arm].color} format={(v) => signedPct(v)} />
                  </div>
                  <div className="compare__row">
                    <div className="compare__label">
                      <b>Template bootstrap</b>
                      <span>percentage points, 95% interval, {decision.bootstrap.iterations.toLocaleString('en-US')} draws</span>
                    </div>
                    <Interval low={decision.bootstrap.low} high={decision.bootstrap.high} point={decision.bootstrap.point} min={-0.1} max={0.5} color={ARM[arm].color} format={(v) => signedPts(v)} />
                  </div>
                  <dl className="compare__facts">
                    <div>
                      <dt>Chance to beat MCP</dt>
                      <dd className="tabular">{(decision.flagsmith.chance_to_win * 100).toFixed(decision.flagsmith.chance_to_win > 0.999 ? 4 : 1)}%</dd>
                    </div>
                    <div>
                      <dt>Cost lift</dt>
                      <dd className="tabular">{signedPct(cost.lift)}</dd>
                    </div>
                    <div>
                      <dt>Both analyses agree</dt>
                      <dd>{decision.flagsmithWin && decision.bootstrapWin ? 'yes' : 'no'}</dd>
                    </div>
                  </dl>
                </Reveal>
              );
            })}
            <p className="footnote">
              The pre-registered rule needs both analyses to clear zero with no guardrail breach. Harness sample-ratio test p = {readout.srm.pValue.toFixed(2)}.
              Held-out templates: {readout.heldOut.mcp.correct}/{readout.heldOut.mcp.n} MCP, {readout.heldOut.cli.correct}/{readout.heldOut.cli.n} CLI,{' '}
              {readout.heldOut.cli_skill.correct}/{readout.heldOut.cli_skill.n} skill.
            </p>
          </div>
        </div>

        <Reveal className="caveats">
          <h3 className="caveats__title">What changes the interpretation</h3>
          <div className="caveats__grid">
            <article style={{ '--i': 0 } as CSSProperties}>
              <span className="caveats__tag mono">staging safety</span>
              <p>
                Ten accepted experiment drafts left enrollment on in Production. Requiring it off gives MCP 64/87, CLI 75/82 and skill 80/86, and the skill’s lead
                over MCP becomes <b>+19.5 points [0.0, +42.6]</b>: inconclusive.
              </p>
              <a href={blob('runs/main/sensitivity.md')}>
                Trial records and calculations <ArrowUpRight aria-hidden="true" />
              </a>
            </article>
            <article style={{ '--i': 1 } as CSSProperties}>
              <span className="caveats__tag mono">job mix</span>
              <p>
                All {gap.mcpFails} MCP failures came from {gap.templates} templates with documented MCP capability gaps. On the other {gap.others} templates the
                scores were <b>{gap.mcp} MCP</b>, <b>{gap.cli} CLI</b> and <b>{gap.skill} skill</b>.
              </p>
              <Link to="/#findings">
                The capability gaps <ArrowRight aria-hidden="true" />
              </Link>
            </article>
            <article style={{ '--i': 2 } as CSSProperties}>
              <span className="caveats__tag mono">skill vs bare CLI</span>
              <p>
                The skill cut mean cost by <b>{Math.round((1 - skill.meanCost / cli.meanCost) * 100)}%</b> and mean turns from {cli.meanTurns.toFixed(1)} to{' '}
                {skill.meanTurns.toFixed(1)}. {gap.cliClaimed} of {gap.cliFails} failed bare-CLI agents still claimed they were done.
              </p>
              <a href={blob('docs/FLAGSMITH_FINDINGS.md#agent-behaviour-worth-knowing')}>
                Agent behaviour notes <ArrowUpRight aria-hidden="true" />
              </a>
            </article>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- weight class

function WeightClass({ core }: { core: Core }) {
  const { meta, readout } = core;
  const [webgl] = useState(hasWebGL);
  const tokens = meta.interfaceTokens;
  const piles = useMemo(
    () => [
      { key: 'mcp', label: `${tokens.mcpTools.tools} MCP tool schemas`, tokens: tokens.mcpTools.tokens, color: '#e07bb0', note: 'every request' },
      { key: 'cli', label: 'bash tool', tokens: tokens.bashTool.tokens, color: '#56b4e9', note: 'every request' },
      { key: 'skill', label: 'skill file', tokens: tokens.skill.tokens, color: '#f5a524', note: 'read once' },
    ],
    [tokens],
  );
  const ratio = readout.perArm.mcp.meanCost / readout.perArm.cli_skill.meanCost;
  const maxTokens = Math.max(...ARMS.map((arm) => readout.perArm[arm].meanTokensIn));
  return (
    <section className="section" id="weight" aria-labelledby="weight-title">
      <div className="container">
        <SectionLabel index="03">Weight class</SectionLabel>
        <div className="weight">
          <div className="weight__copy">
            <h2 id="weight-title">MCP walks into every request carrying {int(tokens.mcpTools.tokens)} tokens of tool schemas.</h2>
            <p>
              This client sent all {tokens.mcpTools.tools} official MCP tools ({Math.round(tokens.mcpTools.schemaBytes / 1024)} KB of JSON schema) on every model
              call. The CLI arms sent one bash tool. The skill is a {int(tokens.skill.tokens)}-token file the agent reads once.
            </p>
            <div className="weight__ratio">
              <b className="tabular">
                <CountUp value={ratio} format={(v) => `${v.toFixed(2)}×`} />
              </b>
              <span>mean cost per trial, MCP against CLI + Skill</span>
            </div>
            <div className="bars" role="table" aria-label="Mean input tokens per trial">
              {ARMS.map((arm) => (
                <div className="bars__row" role="row" key={arm} style={{ '--c': ARM[arm].color, '--w': readout.perArm[arm].meanTokensIn / maxTokens } as CSSProperties}>
                  <span role="cell" className="bars__label">
                    {ARM[arm].label}
                  </span>
                  <span role="cell" className="bars__track">
                    <i />
                  </span>
                  <span role="cell" className="bars__value tabular">
                    {int(readout.perArm[arm].meanTokensIn)}
                  </span>
                </div>
              ))}
              <p className="footnote">Mean input tokens per trial, including cache reads and writes.</p>
            </div>
          </div>
          <div className="weight__stage">
            {webgl ? (
              <Suspense fallback={<div className="token-scene" />}>
                <TokenScene piles={piles} />
              </Suspense>
            ) : null}
            <p className="stage__caption mono">1 block ≈ 250 tokens of context, rounded up</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- battlefield

function Battlefield({ core }: { core: Core }) {
  const { trials, jobs, readout } = core;
  const { pixelated } = useFlags();
  const navigate = useNavigate();
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [focus, setFocus] = useState<ArmKey | null>(null);
  const [webgl] = useState(hasWebGL);
  const families = useMemo(() => [...new Set(jobs.map((job) => job.family))], [jobs]);
  const byCell = useMemo(() => {
    const map = new Map<string, typeof trials>();
    for (const t of trials) {
      const key = `${t.template}:${t.arm}`;
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    return map;
  }, [trials]);

  return (
    <section className="section section--field" id="battlefield" aria-labelledby="field-title">
      <div className="container">
        <SectionLabel index="04">The battlefield</SectionLabel>
        <div className="section__head">
          <h2 id="field-title">Every trial is a block. The ones that fell over failed.</h2>
          <p>
            {trials.length} counted trials in formation: one lane per arm, one rank per job template. Hover a block to read it, click to open its full transcript and
            state diff.
          </p>
        </div>
      </div>
      <div className="container container--wide">
        <div className="field">
          <div className="field__filters" role="group" aria-label="Highlight an arm">
            <button type="button" className={`chip-btn ${focus === null ? 'is-on' : ''}`} onClick={() => setFocus(null)}>
              All arms
            </button>
            {ARMS.map((arm) => (
              <button
                key={arm}
                type="button"
                className={`chip-btn ${focus === arm ? 'is-on' : ''}`}
                style={{ '--c': ARM[arm].color } as CSSProperties}
                onClick={() => setFocus(focus === arm ? null : arm)}
              >
                <i className={`arm-glyph arm-glyph--${arm}`} aria-hidden="true" />
                {ARM[arm].label}
              </button>
            ))}
            <span className="field__legend mono">
              <i className="legend-pass" aria-hidden="true" /> correct <i className="legend-fail" aria-hidden="true" /> failed
            </span>
          </div>
          {webgl && (
            <div className="field__stage">
              <Suspense fallback={<div className="battlefield-scene" />}>
                <BattlefieldScene trials={trials} jobs={jobs} pixelated={pixelated} highlight={focus} onHover={setHover} onOpen={(id) => navigate(`/trials/${id}`)} />
              </Suspense>
              {hover && (
                <div className="tooltip" style={{ left: hover.x, top: hover.y, '--c': ARM[hover.trial.arm].color } as CSSProperties}>
                  <div className="tooltip__head">
                    <b className="mono">{hover.trial.id}</b>
                    <span className={hover.trial.correct ? 'is-pass' : 'is-fail'}>{hover.trial.correct ? 'PASS' : 'FAIL'}</span>
                  </div>
                  <div>{templateLabel(hover.trial.template)}</div>
                  <div className="tooltip__meta mono">
                    {ARM[hover.trial.arm].label} · {hover.trial.turns} turns · {usd(hover.trial.costUsd)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="container">
        <Reveal className="grid-table-wrap">
          <table className="grid-table">
            <caption>Correct jobs by template and arm. Each pip is one trial; open a template to compare the three arms side by side.</caption>
            <thead>
              <tr>
                <th scope="col">Job template</th>
                {ARMS.map((arm) => (
                  <th scope="col" key={arm}>
                    <ArmTag arm={arm} size="sm" />
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            {families.map((family) => (
              <tbody key={family}>
                <tr className="grid-table__family">
                  <th colSpan={5} scope="rowgroup">
                    {FAMILY_LABEL[family]}
                  </th>
                </tr>
                {jobs
                  .filter((job) => job.family === family)
                  .map((job) => (
                    <tr key={job.id} onClick={() => navigate(`/arena/${job.id}`)}>
                      <th scope="row">
                        <span className="grid-table__name">{templateLabel(job.id)}</span>
                        {job.heldOut && <span className="chip chip--xs">held out</span>}
                      </th>
                      {ARMS.map((arm) => {
                        const cell = readout.perTemplate[job.id][arm];
                        const rows = byCell.get(`${job.id}:${arm}`) ?? [];
                        return (
                          <td key={arm} className={cell.correct < cell.n ? 'has-fail' : ''} style={{ '--c': ARM[arm].color } as CSSProperties}>
                            <span className="pips" aria-hidden="true">
                              {rows.map((t) => (
                                <i key={t.id} className={t.correct ? 'on' : 'off'} />
                              ))}
                            </span>
                            <span className="tabular">
                              {cell.correct}/{cell.n}
                            </span>
                          </td>
                        );
                      })}
                      <td className="grid-table__go">
                        <Link to={`/arena/${job.id}`} aria-label={`Compare ${templateLabel(job.id)} across the three arms`} onClick={(e) => e.stopPropagation()}>
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            ))}
          </table>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- pipeline

function Pipeline({ core }: { core: Core }) {
  const { meta } = core;
  const steps = [
    {
      title: 'Assign',
      text: 'Each trial is a Flagsmith identity. Evaluating the multivariate flag agent_interface gives it an arm and records the exposure.',
      tags: ['multivariate flag', 'identities'],
    },
    {
      title: 'Sandbox',
      text: `A fresh organisation on self-hosted Flagsmith ${meta.versions.flagsmith} is seeded for one of 16 release jobs, with names and values seeded by the trial id.`,
      tags: ['self-hosted', 'organisations'],
    },
    {
      title: 'Fight',
      text: 'A Claude Haiku 5.5 agent does the job through its arm: the official MCP server, a locked bash with CLI v2, or the same bash plus the skill.',
      tags: [`MCP ${meta.versions.flagsmithMcp}`, `CLI v${meta.versions.flagsmithCli}`, 'Agent Skill'],
    },
    {
      title: 'Verify',
      text: 'The verifier diffs selected sandbox fields before and after. A pass needs every programmed check and zero changes outside the allowed paths.',
      tags: ['state diff', 'collateral check'],
    },
    {
      title: 'Measure',
      text: 'Outcome events go back to Flagsmith: job_correct is primary, no_collateral and cost_usd are guardrails.',
      tags: ['Experimentation', 'metrics', 'events'],
    },
    {
      title: 'Decide',
      text: 'Flagsmith’s Bayesian lift and chance to beat control are read next to a template bootstrap, under the rule fixed in the pre-registration.',
      tags: ['Bayesian results', 'prereg-v1'],
    },
    {
      title: 'Ship',
      text: `A human types the arm at the ship prompt. Flagsmith completes the experiment with rollout_decision=${meta.approval.experiment.rollout_decision}.`,
      tags: ['rollout decision'],
    },
    {
      title: 'Serve',
      text: `New agent sessions read the winner from the same flag. ${meta.afterShip.rows.filter((r) => r.correct).length} of ${meta.afterShip.trials} post-ship agents passed.`,
      tags: ['closed loop'],
    },
  ];
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = listRef.current?.querySelectorAll('li');
    if (!items) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach((item) => io.observe(item));
    return () => io.disconnect();
  }, []);
  return (
    <section className="section" id="how" aria-labelledby="how-title">
      <div className="container pipeline">
        <div className="pipeline__aside">
          <SectionLabel index="05">How Flagsmith ran the war</SectionLabel>
          <h2 id="how-title">Flagsmith was the referee and the arena.</h2>
          <p>It assigned every trial, collected the outcomes, computed the result and served the winner. The system under test ran the experiment on itself.</p>
          <div className="pipeline__progress" aria-hidden="true">
            <span className="mono">
              step {String(active + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
            </span>
            <div className="pipeline__bar">
              <i style={{ transform: `scaleX(${(active + 1) / steps.length})` }} />
            </div>
          </div>
        </div>
        <ol className="pipeline__steps" ref={listRef}>
          {steps.map((step, i) => (
            <li key={step.title} data-step={i} className={i <= active ? 'is-lit' : ''}>
              <span className="pipeline__num pixel">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <div className="pipeline__tags">
                  {step.tags.map((tag) => (
                    <span key={tag} className="chip chip--xs mono">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- findings

function Findings() {
  const { data } = useText('findings.md');
  const findings = useMemo(() => (data ? parseFindings(data) : []), [data]);
  const tracked = findings.filter((f) => f.upstream).length;
  return (
    <section className="section" id="findings" aria-labelledby="findings-title">
      <div className="container">
        <SectionLabel index="06">What broke in Flagsmith</SectionLabel>
        <div className="section__head">
          <h2 id="findings-title">{findings.length || 'Twelve'} problems found in the field. {tracked || 'Nine'} now tracked upstream.</h2>
          <p>
            Each finding points at the trials that show it. Our pull requests and issues are open in Flagsmith/flagsmith.{' '}
            <a href={blob('docs/FLAGSMITH_FINDINGS.md')}>Read the full write-up</a>.
          </p>
        </div>
        <div className="findings">
          {findings.map((finding, i) => {
            const isPr = finding.upstream?.includes('/pull/');
            return (
              <Reveal key={finding.n} as="article" className="finding" style={{ '--i': i % 3 } as CSSProperties}>
                <div className="finding__top">
                  <span className="finding__n pixel">{String(finding.n).padStart(2, '0')}</span>
                  <span className="finding__section mono">{finding.section.replace('Flagsmith API and Experimentation', 'API + Experimentation')}</span>
                </div>
                <h3 dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.title, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                <p dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.summary, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                {finding.evidence.length > 0 && (
                  <div className="finding__evidence">
                    {finding.evidence.slice(0, 6).map((id) => (
                      <Link key={id} to={`/trials/${id}`} className="mono">
                        {id}
                      </Link>
                    ))}
                  </div>
                )}
                {finding.upstream ? (
                  <div className={`finding__upstream ${isPr ? 'is-pr' : 'is-issue'}`}>
                    {isPr ? <GitPullRequest weight="bold" aria-hidden="true" /> : <Bug weight="bold" aria-hidden="true" />}
                    <span dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.upstream, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                  </div>
                ) : (
                  <div className="finding__upstream is-local mono">documented here</div>
                )}
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- after the war

function AfterTheWar({ core }: { core: Core }) {
  const { meta } = core;
  return (
    <section className="section" id="after" aria-labelledby="after-title">
      <div className="container after">
        <div>
          <SectionLabel index="07">After the war</SectionLabel>
          <h2 id="after-title">The flag now serves the winner.</h2>
          <p>
            Once the experiment completed, new agent sessions asked the same <code>agent_interface</code> flag which interface to use. All{' '}
            {meta.afterShip.trials} got <code>{meta.approval.approvedArm}</code>, and all {meta.afterShip.rows.filter((r) => r.correct).length} finished their
            jobs.
          </p>
          <a className="btn btn--ghost" href={tree('runs/after-ship/trials')}>
            Post-ship trial records <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <Reveal className="terminal" as="div">
          <div className="terminal__bar">
            <i />
            <i />
            <i />
            <span className="mono">runs/after-ship</span>
          </div>
          <ol className="terminal__rows">
            {meta.afterShip.rows.map((row, i) => (
              <li key={row.id} style={{ '--i': i } as CSSProperties}>
                <span className="mono dim">{row.id}</span>
                <span className="mono">
                  flag → <b style={{ color: 'var(--arm-skill)' }}>{row.arm}</b>
                </span>
                <span className="terminal__job">{templateLabel(row.template)}</span>
                <span className={`mono ${row.correct ? 'is-pass' : 'is-fail'}`}>{row.correct ? '✓ pass' : '✗ fail'}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

function Finale() {
  return (
    <section className="finale" aria-labelledby="finale-title">
      <div className="container finale__inner">
        <h2 id="finale-title">
          Don’t take our word for it.
          <br />
          <span>Open any trial.</span>
        </h2>
        <div className="hero__ctas">
          <Link className="btn btn--primary" to={SHOWCASE}>
            <Play weight="fill" aria-hidden="true" /> Watch one job, three ways
          </Link>
          <Link className="btn btn--ghost" to="/trials">
            Browse all 255 trials <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="btn btn--ghost" to="/method">
            Read the method <ArrowRight aria-hidden="true" />
          </Link>
          {DEMO_VIDEO && (
            <a className="btn btn--ghost" href={DEMO_VIDEO}>
              Watch the demo <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </div>
        <p className="finale__run">
          Or replay the recorded experiment offline, with no API key, Docker or network: <code>npm ci && npm run demo</code>{' '}
          <a href={`${REPO}#try-it`}>
            How to run it <ArrowUpRight aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  );
}
