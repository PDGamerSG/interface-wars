import { useEffect, useMemo, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight, Sword } from '@phosphor-icons/react';
import { useCore, useTrial } from '../data/load';
import { ARM, FAMILY_LABEL, blob, int, secs, templateLabel, usd } from '../lib/format';
import { ArmTag, ErrorNote, Loading, ResultTag } from '../components/ui';
import { ArmMark } from '../components/marks';
import { Outcome, Transcript } from '../components/transcript';

export default function TrialPage() {
  const { id } = useParams();
  const { data: trial, error } = useTrial(id);
  const { data: core } = useCore();

  useEffect(() => {
    document.title = `${id} · Interface Wars`;
  }, [id]);

  const neighbours = useMemo(() => {
    if (!core || !id) return { prev: null, next: null };
    const index = core.trials.findIndex((t) => t.id === id);
    return { prev: core.trials[index - 1] ?? null, next: core.trials[index + 1] ?? null };
  }, [core, id]);

  if (error) {
    return (
      <div className="container page-pad">
        <ErrorNote error={error} />
        <p>
          <Link to="/trials">Back to all trials</Link>
        </p>
      </div>
    );
  }
  if (!trial) return <Loading label="Loading trial" />;

  const inputTokens = trial.usage.input + trial.usage.cacheRead + trial.usage.cacheWrite;
  const maxTurnCost = Math.max(...trial.transcript.map((t) => t.costUsd), 0.000001);

  return (
    <article className="trial container page-pad" style={{ '--c': ARM[trial.arm].color } as CSSProperties}>
      <div className="trial__nav">
        <Link to="/trials" className="mono">
          <ArrowLeft aria-hidden="true" /> all trials
        </Link>
        <span className="trial__steps">
          {neighbours.prev && (
            <Link to={`/trials/${neighbours.prev.id}`} className="mono">
              <ArrowLeft aria-hidden="true" /> {neighbours.prev.id}
            </Link>
          )}
          {neighbours.next && (
            <Link to={`/trials/${neighbours.next.id}`} className="mono">
              {neighbours.next.id} <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </span>
      </div>

      <header className="trial__head">
        <ArmMark arm={trial.arm} size={84} className="trial__sprite" />
        <div>
          <div className="trial__meta">
            <ArmTag arm={trial.arm} />
            <ResultTag correct={trial.correct} outcome={trial.outcome} />
            <span className="chip">{FAMILY_LABEL[trial.family]}</span>
            {trial.heldOut && <span className="chip chip--gold">held out</span>}
          </div>
          <h1 className="mono">{trial.trialId}</h1>
          <p className="trial__job">
            {templateLabel(trial.template)} ·{' '}
            <Link to={`/arena/${trial.template}?${trial.arm}=${trial.trialId}`}>
              <Sword aria-hidden="true" /> compare with the other arms
            </Link>
          </p>
        </div>
      </header>

      <blockquote className="trial__task">
        <span className="mono">task</span>
        {trial.task}
      </blockquote>

      <dl className="trial__stats">
        {[
          ['Turns', trial.turns],
          ['Tool calls', trial.toolCalls],
          ['Tool errors', trial.toolErrors],
          ['Input tokens', int(inputTokens)],
          ['Output tokens', int(trial.usage.output)],
          ['Cost', usd(trial.costUsd)],
          ['Wall time', secs(trial.ms)],
          ['Model', trial.model],
        ].map(([label, value]) => (
          <div key={label as string}>
            <dt>{label}</dt>
            <dd className="tabular">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="trial__body">
        <section aria-label="Transcript">
          <h2 className="trial__h2">Transcript</h2>
          <Transcript trial={trial} />
        </section>
        <aside className="trial__aside">
          <h2 className="trial__h2">Outcome</h2>
          <Outcome trial={trial} />
          <h2 className="trial__h2">Cost by turn</h2>
          <ol className="turn-costs">
            {trial.transcript.map((turn) => (
              <li key={turn.turn}>
                <span className="mono">{String(turn.turn).padStart(2, '0')}</span>
                <span className="turn-costs__bar">
                  <i style={{ transform: `scaleX(${turn.costUsd / maxTurnCost})` }} />
                </span>
                <span className="mono tabular">{usd(turn.costUsd, 5)}</span>
              </li>
            ))}
          </ol>
          <div className="trial__raw">
            <a href={`/data/trials/${trial.trialId}.json`} className="mono">
              exported JSON <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={blob(`runs/main/trials/${trial.trialId}.json`)} className="mono">
              source record on GitHub <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </article>
  );
}
