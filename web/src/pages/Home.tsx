import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, Bug, CaretDown, GitPullRequest, Play, Quotes, SealCheck } from '@phosphor-icons/react';
import type { ArmKey } from '../data/types';
import { useCore, useText, type Core } from '../data/load';
import { ARM, ARMS, FAMILY_LABEL, blob, int, pct, secs, signedPct, signedPts, templateLabel, usd } from '../lib/format';
import { parseFindings, renderMarkdown } from '../lib/markdown';
import { ArmTag, CountUp, ErrorNote, RateBar, Reveal } from '../components/ui';
import { ArmMark } from '../components/marks';
import { hasWebGL } from '../lib/webgl';
import type { HoverInfo } from '../three/BattlefieldScene';

const HeroScene = lazy(() => import('../three/HeroScene'));
const BattlefieldScene = lazy(() => import('../three/BattlefieldScene'));
const TokenScene = lazy(() => import('../three/TokenScene'));

export const SHOWCASE = '/arena/start_experiment?mcp=main-0138&cli=main-0074&cli_skill=main-0154';

const CHAPTERS = [
  ['contenders', 'Contenders'],
  ['verdict', 'Verdict'],
  ['weight', 'Weight'],
  ['battlefield', 'Battlefield'],
  ['how', 'How it ran'],
  ['findings', 'Findings'],
  ['after', 'After'],
] as const;

export default function Home() {
  const { data, error } = useCore();
  useEffect(() => {
    document.title = 'Interface Wars · MCP vs CLI vs CLI + Skill, decided by Flagsmith';
  }, []);
  return (
    <>
      <Hero core={data} />
      {error && (
        <div className="container">
          <ErrorNote error={error} />
        </div>
      )}
      {data && (
        <>
          <Bento core={data} />
          <ChapterRail />
          <Contenders core={data} />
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

function ChapterHead({ n, kicker, children, intro }: { n: string; kicker: string; children: ReactNode; intro?: ReactNode }) {
  return (
    <Reveal className="chapter__head">
      <div className="chapter__kicker">
        <span className="chapter__n mono">{n}</span>
        <span>{kicker}</span>
      </div>
      <h2>{children}</h2>
      {intro && <p className="chapter__intro">{intro}</p>}
    </Reveal>
  );
}

// ---------------------------------------------------------------- chapter rail

function ChapterRail() {
  const [active, setActive] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const sections = CHAPTERS.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((section) => io.observe(section));
    const onScroll = () => {
      const first = sections[0];
      const last = sections[sections.length - 1];
      if (!first || !last) return;
      const start = first.offsetTop - innerHeight / 2;
      const end = last.offsetTop + last.offsetHeight - innerHeight / 2;
      const p = Math.max(0, Math.min(1, (scrollY - start) / (end - start)));
      setProgress(p);
      if (scrollY < start || scrollY > end + innerHeight * 0.3) setActive(null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return (
    <nav className={`rail ${active ? 'is-on' : ''}`} aria-label="Chapters">
      <span className="rail__line" aria-hidden="true">
        <i style={{ transform: `scaleY(${progress})` }} />
      </span>
      {CHAPTERS.map(([id, label], i) => (
        <a key={id} href={`#${id}`} className={active === id ? 'is-active' : ''}>
          <span className="mono">{String(i + 1).padStart(2, '0')}</span>
          <em>{label}</em>
        </a>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------- hero

function Hero({ core }: { core: Core | null }) {
  const [arm, setArm] = useState<ArmKey>('mcp');
  const touched = useRef(false);
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setArm('cli_skill');
      return;
    }
    const timers = [
      window.setTimeout(() => !touched.current && setArm('cli'), 1600),
      window.setTimeout(() => !touched.current && setArm('cli_skill'), 3000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const choose = (next: ArmKey) => {
    touched.current = true;
    setArm(next);
  };
  const stats = core?.readout.perArm[arm];
  const shipped = core?.meta.approval.approvedArm === arm;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__top">
        <span className="badge">
          <i className="badge__dot" aria-hidden="true" />
          Flagsmith Experimentation · Toggle Wars 2026 · Track 01
        </span>
        <h1 id="hero-title" className="hero__title">
          <span>Interface</span> <em>Wars</em>
        </h1>
        <p className="hero__q">
          Which interface should an AI agent use to run Flagsmith? <span>We let Flagsmith decide.</span>
        </p>
      </div>

      <div className="hero__stage">
        {webgl ? (
          <Suspense fallback={<div className="hero-canvas" />}>
            <HeroScene arm={arm} onArm={choose} />
          </Suspense>
        ) : (
          <div className="hero-canvas static-switch" data-arm={arm} aria-hidden="true">
            <span />
          </div>
        )}

        <a className="float float--quote" href="https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1408s">
          <Quotes weight="fill" aria-hidden="true" />
          <span>
            The Flagsmith team on the kickoff stream: the CLI is <q>more performant</q> than MCP.
          </span>
          <small className="mono">
            watch at 23:28 <ArrowUpRight aria-hidden="true" />
          </small>
        </a>

        <div className="float float--hud" style={{ '--c': ARM[arm].color } as CSSProperties} aria-live="polite">
          {stats ? (
            <>
              <div className="hud__head">
                <ArmTag arm={arm} size="sm" />
                {shipped && (
                  <span className="badge badge--green badge--sm">
                    <SealCheck weight="fill" aria-hidden="true" /> shipped
                  </span>
                )}
              </div>
              <div className="hud__big">
                <b className="tabular">{stats.correct}</b>
                <span>/{stats.n} jobs correct</span>
              </div>
              <dl className="hud__rows">
                <div>
                  <dt>cost / trial</dt>
                  <dd className="tabular">{usd(stats.meanCost)}</dd>
                </div>
                <div>
                  <dt>input tokens</dt>
                  <dd className="tabular">{int(stats.meanTokensIn)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <span className="mono dim">reading readout.json…</span>
          )}
        </div>

        <div className="selector" role="radiogroup" aria-label="Flip the agent_interface flag">
          <span className="selector__flag mono">agent_interface =</span>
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
              <i className={`arm-glyph arm-glyph--${key}`} aria-hidden="true" />
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="container hero__bottom">
        <p className="hero__lede">
          <strong>255 Claude agents</strong> did real release jobs in fresh Flagsmith sandboxes. A multivariate flag picked each agent’s interface: the
          official MCP server, the Flagsmith CLI, or the CLI with an Agent Skill. Flagsmith Experimentation measured the outcome, and a human shipped the
          winner through the same flag.
        </p>
        <div className="hero__ctas">
          <Link className="btn btn--ink" to={SHOWCASE}>
            <Play weight="fill" aria-hidden="true" /> Replay one job, three ways
          </Link>
          <Link className="btn btn--line" to="/#verdict">
            Read the verdict <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- bento

function Bento({ core }: { core: Core }) {
  const { readout, meta } = core;
  const skill = readout.perArm.cli_skill;
  const ratio = readout.perArm.mcp.meanCost / skill.meanCost;
  const lift = readout.decisions.cli_skill.flagsmith;
  return (
    <section className="container bento" aria-label="Results at a glance">
      <Reveal as="article" className="tile tile--win" style={{ '--i': 0 } as CSSProperties}>
        <div className="tile__top">
          <ArmMark arm="cli_skill" size={44} />
          <span className="badge badge--green badge--sm">
            <SealCheck weight="fill" aria-hidden="true" /> shipped by Flagsmith
          </span>
        </div>
        <h3>
          CLI + <em>Skill</em>
        </h3>
        <div className="tile__num">
          <CountUp value={skill.correct} />
          <span className="tile__den">/{skill.n}</span>
        </div>
        <p>jobs correct, the only arm with a perfect record</p>
      </Reveal>
      <Reveal as="article" className="tile" style={{ '--i': 1 } as CSSProperties}>
        <div className="tile__num">
          <CountUp value={ratio} format={(v) => `${v.toFixed(2)}×`} />
        </div>
        <p>MCP’s mean cost per trial against CLI + Skill</p>
      </Reveal>
      <Reveal as="article" className="tile" style={{ '--i': 2 } as CSSProperties}>
        <div className="tile__num">
          <CountUp value={lift.lift * 100} format={(v) => `+${v.toFixed(1)}%`} />
        </div>
        <p>
          Flagsmith Bayesian lift on <code>job_correct</code>, {(lift.chance_to_win * 100).toFixed(2)}% chance to beat MCP
        </p>
      </Reveal>
      <Reveal as="article" className="tile" style={{ '--i': 3 } as CSSProperties}>
        <div className="tile__num">
          <CountUp value={meta.interfaceTokens.mcpTools.tokens} />
        </div>
        <p>tokens of MCP tool schemas sent with every request</p>
      </Reveal>
      <Reveal as="article" className="tile" style={{ '--i': 4 } as CSSProperties}>
        <div className="tile__num">
          <CountUp value={meta.trials} />
        </div>
        <p>trials · 16 job templates · 3 arms · {usd(meta.runSpendUsd, 2)} in model spend</p>
      </Reveal>
      <Reveal as="article" className="tile tile--ink" style={{ '--i': 5 } as CSSProperties}>
        <span className="mono tile__label">
          experiment #{meta.approval.experiment.id} · {meta.approval.experiment.status}
        </span>
        <div className="tile__code mono">
          rollout_decision = <b>{meta.approval.experiment.rollout_decision}</b>
        </div>
        <p>Approved by {meta.approval.approver}. New agents read the winner from the same flag.</p>
      </Reveal>
    </section>
  );
}

// ---------------------------------------------------------------- contenders

function Contenders({ core }: { core: Core }) {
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
    <section className="chapter" id="contenders">
      <div className="container">
        <ChapterHead
          n="01"
          kicker="The contenders"
          intro={
            <>
              Every agent was Claude Haiku 5.5 at medium effort with the same 30-turn limit. Only the interface changed, and Flagsmith’s flag{' '}
              <code>agent_interface</code> chose it.
            </>
          }
        >
          Same model, same jobs. <em>Different hands.</em>
        </ChapterHead>
        <div className="contenders">
          {ARMS.map((arm, i) => {
            const s = readout.perArm[arm];
            const champ = meta.approval.approvedArm === arm;
            return (
              <Reveal key={arm} as="article" className={`contender ${champ ? 'is-champ' : ''}`} style={{ '--c': ARM[arm].color, '--i': i } as CSSProperties}>
                <header>
                  <ArmMark arm={arm} size={52} />
                  <span className="mono contender__role">{arm === 'mcp' ? 'control' : 'variant'}</span>
                  {champ && (
                    <span className="badge badge--green badge--sm">
                      <SealCheck weight="fill" aria-hidden="true" /> shipped
                    </span>
                  )}
                </header>
                <h3>
                  {ARM[arm].label} <em>{ARM[arm].title}</em>
                </h3>
                <p className="contender__loadout mono">{ARM[arm].loadout}</p>
                <div className="contender__score">
                  <b className="tabular">
                    <CountUp value={s.correct} />
                  </b>
                  <span className="contender__den">/ {s.n}</span>
                </div>
                <RateBar correct={s.correct} n={s.n} color={ARM[arm].color} label={`${pct(s.correctRate)} of jobs correct`} />
                <dl className="rows">
                  {[
                    ['Correct', pct(s.correctRate)],
                    ['Cost per trial', usd(s.meanCost)],
                    ['Cost per correct job', s.costPerCorrect === null ? '–' : usd(s.costPerCorrect)],
                    ['Mean turns', s.meanTurns.toFixed(1)],
                    ['Mean input tokens', int(s.meanTokensIn)],
                    ['Mean time', secs(meanMs[arm])],
                    ['Out-of-scope changes', String(s.collateral)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd className="tabular">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- verdict

const AXIS = { min: -0.1, max: 0.5, ticks: [-0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5] };
const ax = (v: number) => `${((Math.max(AXIS.min, Math.min(AXIS.max, v)) - AXIS.min) / (AXIS.max - AXIS.min)) * 100}%`;

function ForestRow({ label, sub, low, high, point, color, format }: { label: string; sub: string; low: number; high: number; point: number; color: string; format: (v: number) => string }) {
  return (
    <div className="forest__row" style={{ '--c': color } as CSSProperties}>
      <div className="forest__label">
        <b>{label}</b>
        <span>{sub}</span>
      </div>
      <div className="forest__plot">
        <span className="forest__ci" style={{ left: ax(low), width: `calc(${ax(high)} - ${ax(low)})` }} />
        <span className="forest__point" style={{ left: ax(point) }} />
      </div>
      <div className="forest__value mono">
        <b>{format(point)}</b>
        <span>
          [{format(low)}, {format(high)}]
        </span>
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
    <section className="chapter chapter--tint" id="verdict">
      <div className="container">
        <ChapterHead n="02" kicker="The verdict" intro={readout.recommendation.reason}>
          CLI + Skill <em>won</em> the registered test. Bare CLI stayed inconclusive.
        </ChapterHead>
        <div className="verdict">
          <Reveal className="forest">
            <div className="forest__axis" aria-hidden="true">
              <span />
              <div className="forest__ticks">
                {AXIS.ticks.map((t) => (
                  <i key={t} style={{ left: ax(t) }} className={t === 0 ? 'is-zero' : ''}>
                    <span className="mono">{t === 0 ? '0' : `${t > 0 ? '+' : '−'}${Math.round(Math.abs(t * 100))}`}</span>
                  </i>
                ))}
              </div>
              <span />
            </div>
            {comparisons.map(({ arm, name }) => {
              const d = readout.decisions[arm];
              return (
                <div key={arm} className="forest__group">
                  <div className="forest__title">
                    <ArmMark arm={arm} size={26} />
                    <h3>{name}</h3>
                    <span className={`verdict-chip ${d.verdict === 'WIN' ? 'is-win' : ''}`}>{d.verdict.toLowerCase()}</span>
                    <span className="mono dim forest__chance">
                      {(d.flagsmith.chance_to_win * 100).toFixed(d.flagsmith.chance_to_win > 0.999 ? 4 : 1)}% chance to beat MCP
                    </span>
                  </div>
                  <ForestRow label="Flagsmith Bayesian" sub="relative lift, 95% interval" low={d.flagsmith.ci_low} high={d.flagsmith.ci_high} point={d.flagsmith.lift} color={ARM[arm].color} format={(v) => signedPct(v)} />
                  <ForestRow
                    label="Template bootstrap"
                    sub={`points, ${d.bootstrap.iterations.toLocaleString('en-US')} draws`}
                    low={d.bootstrap.low}
                    high={d.bootstrap.high}
                    point={d.bootstrap.point}
                    color={ARM[arm].color}
                    format={(v) => signedPts(v)}
                  />
                </div>
              );
            })}
            <p className="forest__note">
              A win needs both intervals above zero and no guardrail breach. Cost lift: CLI + Skill {signedPct(readout.flagsmith.metrics.cost_usd.inference.cli_skill.lift)}, CLI{' '}
              {signedPct(readout.flagsmith.metrics.cost_usd.inference.cli.lift)}. Harness sample-ratio test p = {readout.srm.pValue.toFixed(2)}.
            </p>
          </Reveal>

          <Reveal className="receipt" style={{ '--i': 1 } as CSSProperties}>
            <div className="receipt__head mono">
              <span>FLAGSMITH · EXPERIMENT #{meta.approval.experiment.id}</span>
              <span>{meta.approval.experiment.status.toUpperCase()}</span>
            </div>
            <dl className="receipt__rows mono">
              {[
                ['flag', 'agent_interface'],
                ['primary metric', 'job_correct ↑'],
                ['guardrails', 'no_collateral, cost_usd'],
                ['suggested', readout.recommendation.ship],
                ['approved', meta.approval.approvedArm],
                ['approver', meta.approval.approver],
                ['at', `${meta.approval.at.replace('T', ' ').slice(0, 16)} UTC`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="receipt__total mono">
              <span>rollout_decision</span>
              <b>{meta.approval.experiment.rollout_decision}</b>
            </div>
            <span className="receipt__stamp" aria-hidden="true">
              shipped
            </span>
            <a className="receipt__link mono" href={blob('runs/main/approval.json')}>
              approval.json <ArrowUpRight aria-hidden="true" />
            </a>
          </Reveal>
        </div>

        <div className="notes">
          <Reveal as="article" className="note" style={{ '--i': 0 } as CSSProperties}>
            <span className="note__n mono">a</span>
            <h4>Staging safety</h4>
            <p>
              Ten accepted experiment drafts left enrollment on in Production. Requiring it off gives MCP 64/87, CLI 75/82 and skill 80/86. The skill’s lead
              becomes <b>+19.5 points [0.0, +42.6]</b>: inconclusive.
            </p>
            <a href={blob('runs/main/sensitivity.md')}>
              Sensitivity report <ArrowUpRight aria-hidden="true" />
            </a>
          </Reveal>
          <Reveal as="article" className="note" style={{ '--i': 1 } as CSSProperties}>
            <span className="note__n mono">b</span>
            <h4>Job mix</h4>
            <p>
              All {gap.mcpFails} MCP failures came from {gap.templates} templates with documented MCP gaps. On the other {gap.others} the scores were{' '}
              <b>{gap.mcp}</b> MCP, <b>{gap.cli}</b> CLI and <b>{gap.skill}</b> skill.
            </p>
            <Link to="/#findings">
              The capability gaps <ArrowRight aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal as="article" className="note" style={{ '--i': 2 } as CSSProperties}>
            <span className="note__n mono">c</span>
            <h4>Skill vs bare CLI</h4>
            <p>
              The skill cut mean cost by <b>{Math.round((1 - skill.meanCost / cli.meanCost) * 100)}%</b> and mean turns from {cli.meanTurns.toFixed(1)} to{' '}
              {skill.meanTurns.toFixed(1)}. {gap.cliClaimed} of {gap.cliFails} failed bare-CLI agents still claimed they were done.
            </p>
            <a href={blob('docs/FLAGSMITH_FINDINGS.md#agent-behaviour-worth-knowing')}>
              Agent behaviour notes <ArrowUpRight aria-hidden="true" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- weight

function WeightClass({ core }: { core: Core }) {
  const { meta, readout } = core;
  const [webgl] = useState(hasWebGL);
  const tokens = meta.interfaceTokens;
  const piles = useMemo(
    () => [
      { key: 'mcp', label: `${tokens.mcpTools.tools} MCP tool schemas`, tokens: tokens.mcpTools.tokens, color: '#d55e00', note: 'every request' },
      { key: 'cli', label: 'bash tool', tokens: tokens.bashTool.tokens, color: '#0072b2', note: 'every request' },
      { key: 'skill', label: 'skill file, read once', tokens: tokens.skill.tokens, color: '#009e73', note: 'read once' },
    ],
    [tokens],
  );
  const maxTokens = Math.max(...ARMS.map((arm) => readout.perArm[arm].meanTokensIn));
  return (
    <section className="chapter" id="weight">
      <div className="container">
        <ChapterHead
          n="03"
          kicker="Weight class"
          intro={
            <>
              This client sent all {tokens.mcpTools.tools} official MCP tools ({Math.round(tokens.mcpTools.schemaBytes / 1024)} KB of JSON schema) with every
              model call. The CLI arms sent one bash tool. The skill is a file the agent reads once.
            </>
          }
        >
          MCP carries <em>{int(tokens.mcpTools.tokens)} tokens</em> into every request.
        </ChapterHead>
        <div className="weight">
          <div className="weight__stage">
            {webgl && (
              <Suspense fallback={<div className="token-scene" />}>
                <TokenScene piles={piles} />
              </Suspense>
            )}
            <p className="caption mono">one block ≈ 250 tokens of context, rounded up</p>
          </div>
          <div className="weight__side">
            <div className="bars" role="table" aria-label="Mean input tokens per trial">
              <p className="bars__title mono">mean input tokens per trial</p>
              {ARMS.map((arm) => (
                <div className="bars__row" role="row" key={arm} style={{ '--c': ARM[arm].color, '--w': readout.perArm[arm].meanTokensIn / maxTokens } as CSSProperties}>
                  <span role="cell" className="bars__label">
                    <i className={`arm-glyph arm-glyph--${arm}`} aria-hidden="true" />
                    {ARM[arm].label}
                  </span>
                  <span role="cell" className="bars__value tabular">
                    {int(readout.perArm[arm].meanTokensIn)}
                  </span>
                  <span role="cell" className="bars__track">
                    <i />
                  </span>
                </div>
              ))}
              <p className="caption">Includes cache reads and writes.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- battlefield

function Battlefield({ core }: { core: Core }) {
  const { trials, jobs, readout } = core;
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
    <section className="chapter" id="battlefield">
      <div className="container">
        <ChapterHead
          n="04"
          kicker="The battlefield"
          intro={`${trials.length} counted trials, one block each: a lane per arm, a rank per job template. Hover a block to read it, click it to open the transcript and state diff.`}
        >
          Every trial is a block. <em>The fallen ones failed.</em>
        </ChapterHead>
      </div>
      <div className="container container--wide">
        <div className="field">
          <div className="field__bar">
            <div className="segmented" role="group" aria-label="Highlight an arm">
              <button type="button" className={focus === null ? 'is-on' : ''} onClick={() => setFocus(null)}>
                All arms
              </button>
              {ARMS.map((arm) => (
                <button key={arm} type="button" className={focus === arm ? 'is-on' : ''} style={{ '--c': ARM[arm].color } as CSSProperties} onClick={() => setFocus(focus === arm ? null : arm)}>
                  <i className={`arm-glyph arm-glyph--${arm}`} aria-hidden="true" />
                  {ARM[arm].label}
                </button>
              ))}
            </div>
            <span className="field__legend mono">
              <i className="legend-pass" aria-hidden="true" /> correct <i className="legend-fail" aria-hidden="true" /> failed, toppled
            </span>
          </div>
          {webgl && (
            <div className="field__stage">
              <Suspense fallback={<div className="battlefield-scene" />}>
                <BattlefieldScene trials={trials} jobs={jobs} highlight={focus} onHover={setHover} onOpen={(id) => navigate(`/trials/${id}`)} />
              </Suspense>
              {hover && (
                <div className="tooltip" style={{ left: hover.x, top: hover.y, '--c': ARM[hover.trial.arm].color } as CSSProperties}>
                  <div className="tooltip__head">
                    <b className="mono">{hover.trial.id}</b>
                    <span className={hover.trial.correct ? 'is-pass' : 'is-fail'}>{hover.trial.correct ? 'pass' : 'fail'}</span>
                  </div>
                  <div className="tooltip__job">{templateLabel(hover.trial.template)}</div>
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
        <details className="grid-details" open={!webgl}>
          <summary>
            <span>Template by template</span>
            <span className="mono dim">16 jobs × 3 arms, one pip per trial</span>
            <CaretDown aria-hidden="true" />
          </summary>
          <div className="grid-table-wrap">
            <table className="grid-table">
              <thead>
                <tr>
                  <th scope="col">Job template</th>
                  {ARMS.map((arm) => (
                    <th scope="col" key={arm}>
                      <ArmTag arm={arm} size="sm" />
                    </th>
                  ))}
                  <th scope="col">
                    <span className="sr-only">Compare</span>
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
          </div>
        </details>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- pipeline (horizontal scroll)

function Pipeline({ core }: { core: Core }) {
  const { meta } = core;
  const steps: [string, string, string[]][] = [
    ['Assign', 'Each trial is a Flagsmith identity. Evaluating the multivariate flag agent_interface gives it an arm and records the exposure.', ['multivariate flag', 'identities']],
    ['Sandbox', `A fresh organisation on self-hosted Flagsmith ${meta.versions.flagsmith} is seeded for one of 16 release jobs, with names and values seeded by the trial id.`, ['self-hosted', 'organisations']],
    ['Work', 'A Claude Haiku 5.5 agent does the job through its arm: the official MCP server, a locked bash with CLI v2, or the same bash plus the skill.', [`MCP ${meta.versions.flagsmithMcp}`, `CLI v${meta.versions.flagsmithCli}`, 'Agent Skill']],
    ['Verify', 'The verifier diffs selected sandbox fields before and after. A pass needs every programmed check and zero changes outside the allowed paths.', ['state diff', 'collateral check']],
    ['Measure', 'Outcome events go back to Flagsmith: job_correct is primary, no_collateral and cost_usd are guardrails.', ['Experimentation', 'metrics', 'events']],
    ['Decide', 'Flagsmith’s Bayesian lift and chance to beat control are read next to a template bootstrap, under the rule fixed in the pre-registration.', ['Bayesian results', 'prereg-v1']],
    ['Ship', `A human types the arm at the ship prompt. Flagsmith completes the experiment with rollout_decision=${meta.approval.experiment.rollout_decision}.`, ['rollout decision']],
    ['Serve', `New agent sessions read the winner from the same flag. ${meta.afterShip.rows.filter((r) => r.correct).length} of ${meta.afterShip.trials} post-ship agents passed.`, ['closed loop']],
  ];
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = steps.length;

  useEffect(() => {
    const section = sectionRef.current!;
    const track = trackRef.current!;
    const wide = matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!wide.matches) {
        track.style.transform = '';
        return;
      }
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - innerHeight;
      const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, total)));
      const distance = Math.max(0, track.scrollWidth - track.parentElement!.clientWidth);
      track.style.transform = `translate3d(${-p * distance}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      setActive(Math.min(count - 1, Math.floor(p * count)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    wide.addEventListener('change', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      wide.removeEventListener('change', onScroll);
    };
  }, [count]);

  return (
    <section className="chapter hscroll" id="how" ref={sectionRef} style={{ '--steps': count } as CSSProperties}>
      <div className="hscroll__sticky">
        <div className="container hscroll__head">
          <ChapterHead n="05" kicker="How Flagsmith ran it">
            Flagsmith was the <em>referee</em> and the arena.
          </ChapterHead>
          <div className="hscroll__progress mono" aria-hidden="true">
            <span>
              {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <span className="hscroll__bar">
              <i ref={barRef} />
            </span>
          </div>
        </div>
        <div className="hscroll__viewport">
          <ol className="hscroll__track" ref={trackRef}>
            {steps.map(([title, text, tags], i) => (
              <li key={title} className={`step ${i === active ? 'is-active' : ''}`}>
                <span className="step__n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <div className="step__tags">
                  {tags.map((tag) => (
                    <span key={tag} className="chip chip--xs mono">
                      {tag}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </div>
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
    <section className="chapter" id="findings">
      <div className="container">
        <ChapterHead
          n="06"
          kicker="What broke in Flagsmith"
          intro={
            <>
              Each finding points at the trials that show it. <a href={blob('docs/FLAGSMITH_FINDINGS.md')}>Read the full write-up</a>.
            </>
          }
        >
          {findings.length || 'Twelve'} problems found. <em>{tracked || 'Nine'} now tracked upstream.</em>
        </ChapterHead>
        <ol className="findings">
          {findings.map((finding, i) => {
            const isPr = finding.upstream?.includes('/pull/');
            return (
              <Reveal key={finding.n} as="li" className="finding" style={{ '--i': i % 4 } as CSSProperties}>
                <span className="finding__n">{String(finding.n).padStart(2, '0')}</span>
                <div className="finding__main">
                  <span className="finding__section mono">{finding.section.replace('Flagsmith API and Experimentation', 'API + Experimentation')}</span>
                  <h3 dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.title, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                  <p dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.summary, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                </div>
                <div className="finding__side">
                  {finding.upstream ? (
                    <div className={`finding__upstream ${isPr ? 'is-pr' : 'is-issue'}`}>
                      {isPr ? <GitPullRequest weight="bold" aria-hidden="true" /> : <Bug weight="bold" aria-hidden="true" />}
                      <span dangerouslySetInnerHTML={{ __html: renderMarkdown(finding.upstream, 'docs/FLAGSMITH_FINDINGS.md', true) }} />
                    </div>
                  ) : (
                    <div className="finding__upstream is-local mono">documented in the repo</div>
                  )}
                  {finding.evidence.length > 0 && (
                    <div className="finding__evidence">
                      {finding.evidence.slice(0, 6).map((id) => (
                        <Link key={id} to={`/trials/${id}`} className="mono">
                          {id}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- after

function AfterTheWar({ core }: { core: Core }) {
  const { meta } = core;
  return (
    <section className="chapter chapter--tint" id="after">
      <div className="container after">
        <ChapterHead
          n="07"
          kicker="After the war"
          intro={
            <>
              Once the experiment completed, new agent sessions asked the same <code>agent_interface</code> flag which interface to use. All{' '}
              {meta.afterShip.trials} got <code>{meta.approval.approvedArm}</code>, and all {meta.afterShip.rows.filter((r) => r.correct).length} finished their
              jobs. <a href={blob('runs/after-ship/trials/')}>Post-ship records</a>.
            </>
          }
        >
          The flag now <em>serves the winner.</em>
        </ChapterHead>
        <Reveal className="console">
          <div className="console__bar mono">
            <span>runs/after-ship</span>
            <span>{meta.afterShip.trials} sessions</span>
          </div>
          <ol>
            {meta.afterShip.rows.map((row, i) => (
              <li key={row.id} style={{ '--i': i } as CSSProperties}>
                <span className="mono dim">{row.id}</span>
                <span className="mono">
                  flag → <b>{row.arm}</b>
                </span>
                <span className="console__job">{templateLabel(row.template)}</span>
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
    <section className="finale">
      <div className="container finale__inner">
        <p className="finale__kicker mono">don’t take our word for it</p>
        <h2>
          Open <em>any</em> trial.
        </h2>
        <div className="hero__ctas">
          <Link className="btn btn--ink" to={SHOWCASE}>
            <Play weight="fill" aria-hidden="true" /> Watch one job, three ways
          </Link>
          <Link className="btn btn--line" to="/trials">
            Browse all 255 trials <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="btn btn--line" to="/method">
            Read the method <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
