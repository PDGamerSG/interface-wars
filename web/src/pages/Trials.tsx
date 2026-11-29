import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { MagnifyingGlass, SortAscending, SortDescending } from '@phosphor-icons/react';
import type { ArmKey, TrialRow } from '../data/types';
import { useCore } from '../data/load';
import { ARM, ARMS, FAMILY_LABEL, int, secs, templateLabel, usd } from '../lib/format';
import { ArmTag, ErrorNote, Loading, ResultTag, SectionLabel } from '../components/ui';

type SortKey = 'index' | 'template' | 'turns' | 'toolCalls' | 'tokensIn' | 'costUsd' | 'ms';
const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'index', label: 'Trial' },
  { key: 'template', label: 'Job template' },
  { key: 'turns', label: 'Turns', numeric: true },
  { key: 'toolCalls', label: 'Calls', numeric: true },
  { key: 'tokensIn', label: 'Input tokens', numeric: true },
  { key: 'costUsd', label: 'Cost', numeric: true },
  { key: 'ms', label: 'Time', numeric: true },
];

export default function Trials() {
  const { data, error } = useCore();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const arms = (params.get('arm')?.split(',').filter((a) => ARMS.includes(a as ArmKey)) ?? []) as ArmKey[];
  const family = params.get('family') ?? '';
  const result = params.get('result') ?? '';
  const heldOut = params.get('held') === '1';
  const sort = (params.get('sort') as SortKey) || 'index';
  const desc = params.get('dir') === 'desc';

  useEffect(() => {
    document.title = 'All trials · Interface Wars';
  }, []);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if ((params.get('q') ?? '') !== query) update({ q: query || null });
    }, 200);
    return () => clearTimeout(timer);
    // only the query text drives this debounce
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const matches = (t: TrialRow) =>
    (!arms.length || arms.includes(t.arm)) &&
    (!family || t.family === family) &&
    (!result || (result === 'pass' ? t.correct : !t.correct)) &&
    (!heldOut || t.heldOut) &&
    (!query || `${t.id} ${t.template} ${templateLabel(t.template)}`.toLowerCase().includes(query.toLowerCase()));

  const rows = useMemo(() => {
    if (!data) return [];
    const list = data.trials.filter(matches);
    list.sort((a, b) => {
      const av = a[sort];
      const bv = b[sort];
      const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return desc ? -cmp : cmp;
    });
    return list;
    // matches depends on the filter values listed here
  }, [data, arms.join(), family, result, heldOut, query, sort, desc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="container page-pad"><ErrorNote error={error} /></div>;
  if (!data) return <Loading />;

  const visible = new Set(rows.map((r) => r.id));
  const passed = rows.filter((r) => r.correct).length;
  const toggleArm = (arm: ArmKey) => {
    const next = arms.includes(arm) ? arms.filter((a) => a !== arm) : [...arms, arm];
    update({ arm: next.length ? next.join(',') : null });
  };
  const sortBy = (key: SortKey) => update({ sort: key === 'index' && !desc && sort === 'index' ? null : key, dir: sort === key && !desc ? 'desc' : null });

  return (
    <div className="trials container page-pad">
      <SectionLabel index="255">The archive</SectionLabel>
      <div className="section__head">
        <h1>Every trial, every tool call.</h1>
        <p>
          The {data.meta.trials} counted trials of the main run, in the order Flagsmith assigned them. Filter, sort, and open any one to read its transcript and the
          state diff the verifier saw.
        </p>
      </div>

      <div className="mosaic" role="img" aria-label={`${rows.length} of ${data.trials.length} trials match the filters`}>
        {data.trials.map((t) => (
          <Link
            key={t.id}
            to={`/trials/${t.id}`}
            className={`mosaic__cell ${t.correct ? 'on' : 'off'} ${visible.has(t.id) ? '' : 'is-dim'}`}
            style={{ '--c': ARM[t.arm].color } as CSSProperties}
            title={`${t.id} · ${ARM[t.arm].label} · ${templateLabel(t.template)} · ${t.correct ? 'pass' : 'fail'}`}
            tabIndex={-1}
            aria-hidden="true"
          />
        ))}
      </div>

      <div className="filters">
        <label className="search">
          <MagnifyingGlass aria-hidden="true" />
          <span className="sr-only">Search trials</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search id or job" />
        </label>
        <div className="filters__group" role="group" aria-label="Arm">
          {ARMS.map((arm) => (
            <button key={arm} type="button" aria-pressed={arms.includes(arm)} className={`chip-btn ${arms.includes(arm) ? 'is-on' : ''}`} style={{ '--c': ARM[arm].color } as CSSProperties} onClick={() => toggleArm(arm)}>
              <i className={`arm-glyph arm-glyph--${arm}`} aria-hidden="true" />
              {ARM[arm].label}
            </button>
          ))}
        </div>
        <div className="filters__group" role="group" aria-label="Result">
          {[
            ['', 'Any result'],
            ['pass', 'Pass'],
            ['fail', 'Fail'],
          ].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={result === value} className={`chip-btn ${result === value ? 'is-on' : ''}`} onClick={() => update({ result: value || null })}>
              {label}
            </button>
          ))}
        </div>
        <label className="select">
          <span className="sr-only">Job family</span>
          <select value={family} onChange={(e) => update({ family: e.target.value || null })}>
            <option value="">All families</option>
            {Object.entries(FAMILY_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" aria-pressed={heldOut} className={`chip-btn ${heldOut ? 'is-on' : ''}`} onClick={() => update({ held: heldOut ? null : '1' })}>
          Held out only
        </button>
        <span className="filters__count mono" aria-live="polite">
          {rows.length} trials · {passed} pass · {rows.length - passed} fail
        </span>
      </div>

      <div className="table-wrap">
        <table className="trial-table">
          <thead>
            <tr>
              {COLUMNS.slice(0, 1).map((col) => (
                <SortHeader key={col.key} col={col} sort={sort} desc={desc} onSort={sortBy} />
              ))}
              <th scope="col">Arm</th>
              {COLUMNS.slice(1, 2).map((col) => (
                <SortHeader key={col.key} col={col} sort={sort} desc={desc} onSort={sortBy} />
              ))}
              <th scope="col">Result</th>
              {COLUMNS.slice(2).map((col) => (
                <SortHeader key={col.key} col={col} sort={sort} desc={desc} onSort={sortBy} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} onClick={() => navigate(`/trials/${t.id}`)}>
                <td>
                  <Link className="mono" to={`/trials/${t.id}`} onClick={(e) => e.stopPropagation()}>
                    {t.id}
                  </Link>
                </td>
                <td>
                  <ArmTag arm={t.arm} size="sm" />
                </td>
                <td>
                  {templateLabel(t.template)}
                  {t.heldOut && <span className="chip chip--xs">held out</span>}
                </td>
                <td>
                  <ResultTag correct={t.correct} outcome={t.outcome} />
                </td>
                <td className="num tabular">{t.turns}</td>
                <td className="num tabular">
                  {t.toolCalls}
                  {t.toolErrors > 0 && <em className="err"> · {t.toolErrors}</em>}
                </td>
                <td className="num tabular">{int(t.tokensIn)}</td>
                <td className="num tabular">{usd(t.costUsd)}</td>
                <td className="num tabular">{secs(t.ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No trial matches these filters.</p>}
      </div>
    </div>
  );
}

function SortHeader({ col, sort, desc, onSort }: { col: (typeof COLUMNS)[number]; sort: SortKey; desc: boolean; onSort: (key: SortKey) => void }) {
  const active = sort === col.key;
  return (
    <th scope="col" className={col.numeric ? 'num' : ''} aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className={`sort ${active ? 'is-on' : ''}`} onClick={() => onSort(col.key)}>
        {col.label}
        {active && (desc ? <SortDescending aria-hidden="true" /> : <SortAscending aria-hidden="true" />)}
      </button>
    </th>
  );
}
