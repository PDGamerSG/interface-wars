import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowRight, ArrowCounterClockwise, Flag, Pause, Play } from '@phosphor-icons/react';
import type { ArmKey, TrialRow } from '../data/types';
import { useCore, useTrial } from '../data/load';
import { ARM, ARMS, FAMILY_LABEL, int, secs, templateLabel, usd } from '../lib/format';
import { ArmTag, ErrorNote, Loading, ResultTag, SectionLabel } from '../components/ui';
import { PixelSprite } from '../components/pixel';
import { Outcome, Transcript } from '../components/transcript';

const SHOWCASE: Record<string, Record<ArmKey, string>> = {
  start_experiment: { mcp: 'main-0138', cli: 'main-0074', cli_skill: 'main-0154' },
};
const STEP_MS = 1100;

export default function Arena() {
  const { template = 'start_experiment' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { data, error } = useCore();
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const job = data?.jobs.find((j) => j.id === template);
  const rowsByArm = useMemo(() => {
    const out = { mcp: [], cli: [], cli_skill: [] } as Record<ArmKey, TrialRow[]>;
    data?.trials.filter((t) => t.template === template).forEach((t) => out[t.arm].push(t));
    return out;
  }, [data, template]);

  const selected = useMemo(() => {
    const out = {} as Record<ArmKey, string | undefined>;
    for (const arm of ARMS) {
      const fromQuery = params.get(arm);
      const rows = rowsByArm[arm];
      out[arm] = rows.find((r) => r.id === fromQuery)?.id ?? (SHOWCASE[template]?.[arm] && rows.some((r) => r.id === SHOWCASE[template][arm]) ? SHOWCASE[template][arm] : rows[0]?.id);
    }
    return out;
  }, [params, rowsByArm, template]);

  const maxTurns = Math.max(0, ...ARMS.map((arm) => rowsByArm[arm].find((r) => r.id === selected[arm])?.turns ?? 0));

  useEffect(() => {
    document.title = `${templateLabel(template)} · Arena · Interface Wars`;
    setStep(null);
    setPlaying(false);
  }, [template]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep((current) => {
        const next = (current ?? 0) + 1;
        if (next > maxTurns) {
          setPlaying(false);
          return null;
        }
        return next;
      });
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [playing, maxTurns]);

  if (error) return <div className="container page-pad"><ErrorNote error={error} /></div>;
  if (!data) return <Loading />;
  if (!job) {
    return (
      <div className="container page-pad">
        <p>
          No job template named <code>{template}</code>. <Link to="/arena">Back to the arena</Link>.
        </p>
      </div>
    );
  }

  const families = [...new Set(data.jobs.map((j) => j.family))];
  const startRace = () => {
    setStep(0);
    setPlaying(true);
    window.scrollTo({ top: document.getElementById('lanes')!.offsetTop - 80, behavior: 'smooth' });
  };
  const choose = (arm: ArmKey, id: string) => {
    const next = new URLSearchParams(params);
    next.set(arm, id);
    setParams(next, { replace: true });
    setStep(null);
    setPlaying(false);
  };

  return (
    <div className="arena">
      <section className="arena__hero container">
        <SectionLabel index="VS">The arena</SectionLabel>
        <div className="arena__title">
          <div>
            <h1>{templateLabel(job.id)}</h1>
            <div className="arena__chips">
              <span className="chip">{FAMILY_LABEL[job.family]}</span>
              {job.heldOut && <span className="chip chip--gold">held out from skill writing</span>}
              {ARMS.map((arm) => {
                const cell = data.readout.perTemplate[job.id][arm];
                return (
                  <span key={arm} className="chip" style={{ '--c': ARM[arm].color } as CSSProperties}>
                    <i className={`arm-glyph arm-glyph--${arm}`} aria-hidden="true" /> {ARM[arm].label} {cell.correct}/{cell.n}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="arena__actions">
            {playing ? (
              <button type="button" className="btn btn--primary" onClick={() => setPlaying(false)}>
                <Pause weight="fill" aria-hidden="true" /> Pause
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={step === null ? startRace : () => setPlaying(true)}>
                <Play weight="fill" aria-hidden="true" /> {step === null ? 'Race replay' : 'Resume'}
              </button>
            )}
            {step !== null && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setPlaying(false);
                  setStep(null);
                }}
              >
                <ArrowCounterClockwise aria-hidden="true" /> Show all
              </button>
            )}
          </div>
        </div>
        <p className="arena__task">
          <Flag weight="fill" aria-hidden="true" />
          <span>
            <small>example task for this template</small>
            {job.exampleTask}
          </span>
        </p>
        <p className="arena__note">
          Task names and values are seeded by each trial id, so the three columns can differ in detail.
          {SHOWCASE[template] && ' By default this job shows three trials that received the same rendered task.'}
        </p>
      </section>

      <nav className="picker container" aria-label="Job templates">
        {families.map((family) => (
          <div key={family} className="picker__group">
            <span className="picker__family mono">{FAMILY_LABEL[family]}</span>
            <div className="picker__items">
              {data.jobs
                .filter((j) => j.family === family)
                .map((j) => (
                  <button key={j.id} type="button" className={`picker__item ${j.id === template ? 'is-on' : ''}`} onClick={() => navigate(`/arena/${j.id}`)} aria-current={j.id === template ? 'page' : undefined}>
                    <span>{templateLabel(j.id)}</span>
                    <span className="picker__dots" aria-hidden="true">
                      {ARMS.map((arm) => {
                        const cell = data.readout.perTemplate[j.id][arm];
                        return <i key={arm} className={cell.correct === cell.n ? 'ok' : 'bad'} style={{ '--c': ARM[arm].color } as CSSProperties} />;
                      })}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </nav>

      {step !== null && (
        <div className="race-bar container" aria-live="polite">
          <span className="mono">
            turn {step} / {maxTurns}
          </span>
          <div className="race-bar__track">
            <i style={{ transform: `scaleX(${maxTurns ? step / maxTurns : 0})` }} />
          </div>
        </div>
      )}

      <div className="lanes container container--wide" id="lanes">
        {ARMS.map((arm) => (
          <Lane key={arm} arm={arm} rows={rowsByArm[arm]} id={selected[arm]} step={step} onChoose={(id) => choose(arm, id)} />
        ))}
      </div>
      <div className="container arena__foot">
        <Link className="btn btn--ghost" to="/trials">
          Browse all trials <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function Lane({ arm, rows, id, step, onChoose }: { arm: ArmKey; rows: TrialRow[]; id?: string; step: number | null; onChoose: (id: string) => void }) {
  const { data: trial, error } = useTrial(id);
  const racing = step !== null;
  const finished = trial ? !racing || step >= trial.transcript.length : false;
  return (
    <section className={`lane ${finished ? 'is-done' : ''}`} style={{ '--c': ARM[arm].color } as CSSProperties} aria-label={`${ARM[arm].label} trial`}>
      <header className="lane__head">
        <PixelSprite arm={arm} className="lane__sprite" />
        <div className="lane__who">
          <ArmTag arm={arm} />
          <label className="lane__select">
            <span className="sr-only">Trial for {ARM[arm].label}</span>
            <select value={id ?? ''} onChange={(e) => onChoose(e.target.value)}>
              {rows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.id} · {row.correct ? 'pass' : 'fail'} · {row.turns} turns
                </option>
              ))}
            </select>
          </label>
        </div>
        {trial && (finished ? <ResultTag correct={trial.correct} outcome={trial.outcome} /> : <span className="result-tag is-live">turn {Math.min(step ?? 0, trial.transcript.length)}</span>)}
      </header>
      {error && <ErrorNote error={error} />}
      {!trial && !error && <Loading label="Loading trial" />}
      {trial && (
        <>
          <dl className="lane__stats">
            <div>
              <dt>Turns</dt>
              <dd className="tabular">{trial.turns}</dd>
            </div>
            <div>
              <dt>Tool calls</dt>
              <dd className="tabular">
                {trial.toolCalls}
                {trial.toolErrors > 0 && <em> ({trial.toolErrors} err)</em>}
              </dd>
            </div>
            <div>
              <dt>Input tokens</dt>
              <dd className="tabular">{int(trial.usage.input + trial.usage.cacheRead + trial.usage.cacheWrite)}</dd>
            </div>
            <div>
              <dt>Cost</dt>
              <dd className="tabular">{usd(trial.costUsd)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd className="tabular">{secs(trial.ms)}</dd>
            </div>
          </dl>
          <p className="lane__task">{trial.task}</p>
          <Transcript trial={trial} limit={racing ? step : undefined} />
          {finished && <Outcome trial={trial} />}
          <Link className="lane__open mono" to={`/trials/${trial.trialId}`}>
            open {trial.trialId} <ArrowRight aria-hidden="true" />
          </Link>
        </>
      )}
    </section>
  );
}
