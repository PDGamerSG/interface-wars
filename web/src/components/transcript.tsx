import { useMemo, type CSSProperties } from 'react';
import { Terminal, Plug, Warning, CheckCircle, XCircle } from '@phosphor-icons/react';
import type { Change, ToolCall, Trial, Turn } from '../data/types';

const MAX_PREVIEW = 420;

function asText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        return JSON.stringify(JSON.parse(trimmed), null, 2);
      } catch {
        return value;
      }
    }
    return value;
  }
  return JSON.stringify(value, null, 2);
}

function inputText(call: ToolCall) {
  const input = call.input as Record<string, unknown> | null;
  if (call.name === 'bash' && input && typeof input.command === 'string') return input.command;
  return asText(input);
}

export function CallCard({ call, index }: { call: ToolCall; index: number }) {
  const bash = call.name === 'bash';
  const input = useMemo(() => inputText(call), [call]);
  const output = useMemo(() => asText(call.output), [call]);
  const long = output.length > MAX_PREVIEW;
  return (
    <div className={`call ${call.isError ? 'is-error' : ''}`} style={{ '--i': index } as CSSProperties}>
      <div className="call__head">
        {bash ? <Terminal weight="bold" aria-hidden="true" /> : <Plug weight="bold" aria-hidden="true" />}
        <span className="call__name mono">{call.name}</span>
        {call.isError && (
          <span className="call__error">
            <Warning weight="fill" aria-hidden="true" /> error
          </span>
        )}
        {typeof call.ms === 'number' && <span className="call__ms mono">{call.ms} ms</span>}
      </div>
      <pre className={`call__input ${bash ? 'is-bash' : ''}`}>
        <code>{bash ? `$ ${input}` : input}</code>
      </pre>
      {output &&
        (long ? (
          <details className="call__output">
            <summary>
              <pre>
                <code>{output.slice(0, MAX_PREVIEW)}…</code>
              </pre>
              <span className="call__more mono">show all {output.length.toLocaleString('en-US')} characters</span>
            </summary>
            <pre>
              <code>{output}</code>
            </pre>
          </details>
        ) : (
          <pre className="call__output">
            <code>{output}</code>
          </pre>
        ))}
    </div>
  );
}

export function TurnBlock({ turn }: { turn: Turn }) {
  return (
    <li className="turn">
      <div className="turn__marker mono" aria-label={`Turn ${turn.turn}`}>
        {String(turn.turn).padStart(2, '0')}
      </div>
      <div className="turn__body">
        {turn.text.trim() && <p className="turn__text">{turn.text.trim()}</p>}
        {turn.calls.map((call, i) => (
          <CallCard key={i} call={call} index={i} />
        ))}
        {!turn.calls.length && !turn.text.trim() && <p className="turn__text dim">No text and no tool call.</p>}
      </div>
    </li>
  );
}

export function Transcript({ trial, limit }: { trial: Trial; limit?: number }) {
  const turns = limit === undefined ? trial.transcript : trial.transcript.slice(0, limit);
  return (
    <ol className="transcript">
      {turns.map((turn) => (
        <TurnBlock key={turn.turn} turn={turn} />
      ))}
    </ol>
  );
}

const show = (value: unknown) => (value === undefined ? '∅' : typeof value === 'string' ? value : JSON.stringify(value));

function ChangeRow({ change, kind }: { change: Change; kind: 'ok' | 'bad' }) {
  return (
    <li className={`change change--${kind}`}>
      <span className="change__path mono">{change.path}</span>
      <span className="change__values mono">
        <s>{show(change.before)}</s>
        <span aria-hidden="true">→</span>
        <b>{show(change.after)}</b>
      </span>
    </li>
  );
}

export function Outcome({ trial }: { trial: Trial }) {
  return (
    <div className="outcome">
      <div className={`final ${trial.correct ? 'is-pass' : 'is-fail'}`}>
        <div className="final__head">
          {trial.correct ? <CheckCircle weight="fill" aria-hidden="true" /> : <XCircle weight="fill" aria-hidden="true" />}
          <span>{trial.correct ? 'Verifier: correct' : 'Verifier: not correct'}</span>
        </div>
        {trial.finalText && <p className="final__text">{trial.finalText}</p>}
      </div>
      {!trial.correct && trial.reasons.length > 0 && (
        <div className="reasons">
          <h4 className="mono">grading reasons</h4>
          <ul>
            {trial.reasons.map((reason, i) => (
              <li key={i} className="mono">
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="diff">
        <h4 className="mono">final state diff</h4>
        {trial.changes.length || trial.collateral.length ? (
          <ul>
            {trial.changes.map((change, i) => (
              <ChangeRow key={`c${i}`} change={change} kind="ok" />
            ))}
            {trial.collateral.map((change, i) => (
              <ChangeRow key={`x${i}`} change={change} kind="bad" />
            ))}
          </ul>
        ) : (
          <p className="dim mono">No change in the checked fields.</p>
        )}
      </div>
    </div>
  );
}
