import { useEffect, useMemo, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useCore, useText } from '../data/load';
import { ARM, ARMS, blob, int } from '../lib/format';
import { renderMarkdown } from '../lib/markdown';
import { ArmTag, Loading, SectionLabel } from '../components/ui';
import { ArmMark } from '../components/marks';

const DOCS = [
  { key: 'prereg', label: 'Pre-registration', file: 'preregistration.md', repo: 'prereg/PREREGISTRATION.md' },
  { key: 'skill', label: 'The Agent Skill', file: 'skill.md', repo: 'skills/flagsmith-ops/SKILL.md' },
  { key: 'deviations', label: 'Deviations', file: 'deviations.md', repo: 'prereg/DEVIATIONS.md' },
  { key: 'findings', label: 'Flagsmith findings', file: 'findings.md', repo: 'docs/FLAGSMITH_FINDINGS.md' },
];

const SETUP: Record<string, string> = {
  mcp: 'The official Flagsmith MCP server tools (54 tools), passed to the model unchanged. No shell.',
  cli: 'One bash tool in a locked container with Flagsmith CLI v2, jq and coreutils. No curl, wget, nc or node.',
  cli_skill: 'The same container plus the flagsmith-ops Agent Skill, mounted read-only.',
};

export default function Method() {
  const [params, setParams] = useSearchParams();
  const active = DOCS.find((d) => d.key === params.get('doc')) ?? DOCS[0];
  const { data: text } = useText(active.file);
  const { data: core } = useCore();
  const html = useMemo(() => (text ? renderMarkdown(text.replace(/^---[\s\S]*?---\n/, ''), active.repo) : ''), [text, active.repo]);

  useEffect(() => {
    document.title = 'Method · Interface Wars';
  }, []);

  return (
    <div className="method container page-pad">
      <SectionLabel index="MD">The method</SectionLabel>
      <div className="section__head">
        <h1>Fixed before the first counted trial.</h1>
        <p>
          The pre-registration (git tag <code>prereg-v1</code>) fixed the hypotheses, arms, jobs, metrics, sample size and decision rule before the main run started.
          Everything that changed afterwards is listed under deviations.
        </p>
      </div>

      <div className="arms-setup">
        {ARMS.map((arm) => (
          <article key={arm} style={{ '--c': ARM[arm].color } as CSSProperties}>
            <ArmMark arm={arm} size={52} className="arms-setup__sprite" />
            <div>
              <ArmTag arm={arm} />
              <p>{SETUP[arm]}</p>
              {core && arm === 'mcp' && <span className="mono dim">{int(core.meta.interfaceTokens.mcpTools.tokens)} schema tokens per request</span>}
              {core && arm === 'cli' && <span className="mono dim">{int(core.meta.interfaceTokens.bashTool.tokens)} tool tokens per request</span>}
              {core && arm === 'cli_skill' && <span className="mono dim">{int(core.meta.interfaceTokens.skill.tokens)}-token skill, read once</span>}
            </div>
          </article>
        ))}
      </div>

      <div className="doc-tabs" role="tablist" aria-label="Documents">
        {DOCS.map((doc) => (
          <button
            key={doc.key}
            type="button"
            role="tab"
            aria-selected={doc.key === active.key}
            className={doc.key === active.key ? 'is-on' : ''}
            onClick={() => setParams(doc.key === 'prereg' ? {} : { doc: doc.key }, { replace: true })}
          >
            {doc.label}
          </button>
        ))}
        <a className="doc-tabs__source mono" href={blob(active.repo)}>
          {active.repo} <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      {text ? <div className="prose" role="tabpanel" dangerouslySetInnerHTML={{ __html: html }} /> : <Loading label="Loading document" />}
    </div>
  );
}
