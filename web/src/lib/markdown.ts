import { marked } from 'marked';

const REPO_BLOB = 'https://github.com/PDGamerSG/interface-wars/blob/main/';

/** Renders repository Markdown. Relative links resolve against the file's place in the repository. */
export function renderMarkdown(source: string, repoPath: string, inline = false) {
  const base = new URL(repoPath, REPO_BLOB);
  const html = (inline ? marked.parseInline(source, { async: false }) : marked.parse(source, { async: false, gfm: true })) as string;
  return html.replace(/href="([^"]+)"/g, (_, href: string) => {
    if (/^(https?:|mailto:|#)/.test(href)) return `href="${href}"`;
    return `href="${new URL(href, base).href}"`;
  });
}

export interface Finding {
  n: number;
  title: string;
  section: string;
  summary: string;
  upstream: string | null;
  evidence: string[];
}

export function parseFindings(md: string): Finding[] {
  const lines = md.split('\n');
  const upstream = new Map<number, string>();
  for (const line of lines) {
    const match = line.match(/^\|\s*(\d+)\.\s*.+?\|\s*(.+?)\s*\|\s*.+?\|\s*$/);
    if (match) upstream.set(Number(match[1]), match[2]);
  }
  const findings: Finding[] = [];
  let section = '';
  for (let i = 0; i < lines.length; i++) {
    const h2 = lines[i].match(/^## (.+)/);
    if (h2) section = h2[1];
    const h3 = lines[i].match(/^### (\d+)\. (.+)/);
    if (!h3) continue;
    const body: string[] = [];
    let j = i + 1;
    while (j < lines.length && !/^#{2,3} /.test(lines[j])) body.push(lines[j++]);
    const text = body.join('\n').trim();
    const effect = text.match(/\*\*Effect:\*\*\s*([\s\S]+?)(?=\n- \*\*|\n\n|$)/);
    const firstParagraph = text.split(/\n\s*\n/)[0] ?? '';
    const summary = (effect ? effect[1] : firstParagraph).replace(/\s*\n\s*/g, ' ').replace(/\s*\[[^\]]*trace\]\([^)]*\)( · )?/gi, '').trim();
    const evidence = [...new Set(text.match(/main-\d{4}/g) ?? [])];
    findings.push({ n: Number(h3[1]), title: h3[2], section, summary, upstream: upstream.get(Number(h3[1])) ?? null, evidence });
  }
  return findings;
}
