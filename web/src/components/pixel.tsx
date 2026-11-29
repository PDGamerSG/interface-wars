import type { CSSProperties } from 'react';
import type { ArmKey } from '../data/types';
import { ARM } from '../lib/format';

// Hand-drawn sprites. k outline, a arm colour, A arm shade, s screen, w light, g steel, p purple, y gold.
const SPRITES: Record<ArmKey, string[]> = {
  mcp: [
    '........k.........',
    '.......kak........',
    '........k.........',
    '...kkkkkkkkkkkk...',
    '..kaaaaaaaaaaaak..',
    '..kassssssssssak..',
    '..kaswwsssswwsak..',
    '..kassssssssssak..',
    '..kasssswwssssak..',
    '..kaaaaaaaaaaaak..',
    '...kkkkkkkkkkkk...',
    'kgkgk.kaaaak.kgkgk',
    'kgggkkaAaaAakkgggk',
    'kgkgkaakaakaakgkgk',
    'kgggkaakaakaakgggk',
    'kkkkkkkAaaAkkkkkkk',
    '.....kAak.kaAk....',
    '....kkkkk.kkkkk...',
  ],
  cli: [
    '..................',
    '..................',
    '..................',
    '...kkkkkkkkkkkk...',
    '..kaaaaaaaaaaaak..',
    '..kassssssssssak..',
    '..kaswssssssssak..',
    '..kasswsssssssak..',
    '..kaswsswwwsssak..',
    '..kassssssssssak..',
    '..kaaaaaaaaaaaak..',
    '...kkkkkkkkkkkk...',
    '.....kkaaaakk.....',
    '....kaAaaaaAak....',
    '...kaakaaaakaak...',
    '...kwkkAaaAkkwk...',
    '.....kAak.kaAk....',
    '....kkkkk.kkkkk...',
  ],
  cli_skill: [
    '........kk........',
    '.......kppk.......',
    '......kppypk......',
    '.....kppppppk.....',
    '...kkkkkkkkkkkk...',
    '..kaaaaaaaaaaaak..',
    '..kassssssssssak..',
    '..kaswssssssssak..',
    '..kasswsssssssak..',
    '..kaswsswwwsssak..',
    '..kaaaaaaaaaaaak..',
    '...kkkkkkkkkkkk...',
    '.....kkaaaakk.....',
    '....kaAaaaaAkyyyk.',
    '...kaakaaaakwwwyk.',
    '...kwkkAaaAkyyyk..',
    '.....kAak.kaAk....',
    '....kkkkk.kkkkk...',
  ],
};

const FILL: Record<string, string> = {
  k: '#050507',
  a: 'var(--c)',
  A: 'color-mix(in srgb, var(--c) 58%, #000)',
  s: '#15131d',
  w: '#f4f4f6',
  g: '#8c8a99',
  p: '#8b7bff',
  y: '#ffd27a',
};

export function PixelSprite({ arm, className = '' }: { arm: ArmKey; className?: string }) {
  const rows = SPRITES[arm];
  const width = Math.max(...rows.map((row) => row.length));
  const rects: React.ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x];
      if (char === '.') {
        x++;
        continue;
      }
      let run = 1;
      while (row[x + run] === char) run++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} style={{ fill: FILL[char] }} />);
      x += run;
    }
  });
  return (
    <svg
      className={`sprite ${className}`}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      style={{ '--c': ARM[arm].color } as CSSProperties}
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

// ---------- landscape ----------

const CASTLE = [
  '#.#.......#.#',
  '###.......###',
  '###.#.#.#.###',
  '#############',
  '##d#######d##',
  '#############',
  '#####ddd#####',
  '####ddddd####',
  '####ddddd####',
  '####ddddd####',
];

function columns(width: number, base: number, waves: [number, number, number][]) {
  return Array.from({ length: width }, (_, x) => Math.round(base + waves.reduce((sum, [amp, freq, phase]) => sum + amp * Math.sin(x * freq + phase), 0)));
}

function Castle({ x, ground, color, crown = false }: { x: number; ground: number; color: string; crown?: boolean }) {
  const top = ground - CASTLE.length;
  const rects: React.ReactElement[] = [];
  CASTLE.forEach((row, y) =>
    [...row].forEach((char, cx) => {
      if (char === '.') return;
      rects.push(
        <rect key={`${cx}-${y}`} x={x + cx} y={top + y} width={1} height={1} style={{ fill: char === 'd' ? '#08080a' : y % 3 === 0 && cx % 4 === 1 ? `color-mix(in srgb, ${color} 70%, #fff)` : color }} />,
      );
    }),
  );
  const poleX = x + 6;
  return (
    <g>
      {rects}
      <rect x={poleX} y={top - 7} width={1} height={7} fill="#c9c7d4" />
      <g className="flag flag--a">
        <rect x={poleX + 1} y={top - 7} width={4} height={1} style={{ fill: color }} />
        <rect x={poleX + 1} y={top - 6} width={5} height={1} style={{ fill: color }} />
        <rect x={poleX + 1} y={top - 5} width={3} height={1} style={{ fill: color }} />
      </g>
      <g className="flag flag--b">
        <rect x={poleX + 1} y={top - 7} width={3} height={1} style={{ fill: color }} />
        <rect x={poleX + 1} y={top - 6} width={5} height={1} style={{ fill: color }} />
        <rect x={poleX + 1} y={top - 5} width={4} height={1} style={{ fill: color }} />
      </g>
      {crown && (
        <g className="crown">
          <rect x={poleX - 1} y={top - 11} width={1} height={2} fill="#ffd27a" />
          <rect x={poleX + 1} y={top - 11} width={1} height={2} fill="#ffd27a" />
          <rect x={poleX - 1} y={top - 9} width={3} height={1} fill="#ffd27a" />
          <rect x={poleX} y={top - 12} width={1} height={3} fill="#ffe9b0" />
        </g>
      )}
    </g>
  );
}

export function PixelLandscape() {
  const W = 240;
  const H = 44;
  const far = columns(W, 25, [[4, 0.06, 0], [2.5, 0.17, 1.3], [1, 0.41, 0.2]]);
  const near = columns(W, 34, [[2.2, 0.09, 2], [1.4, 0.27, 0.7]]);
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 53) % W, y: (i * 37) % 18, twinkle: i % 3 === 0 }));
  const ground = 38;
  return (
    <svg className="landscape" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden="true">
      {stars.map((star, i) => (
        <rect key={i} x={star.x} y={star.y} width={1} height={1} className={star.twinkle ? 'star star--twinkle' : 'star'} style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
      ))}
      {far.map((h, x) => (
        <rect key={`f${x}`} x={x} y={h} width={1} height={H - h} fill="#16132a" />
      ))}
      {far.map((h, x) => (x % 2 === 0 ? <rect key={`fh${x}`} x={x} y={h} width={1} height={1} fill="#262046" /> : null))}
      {near.map((h, x) => (
        <rect key={`n${x}`} x={x} y={h} width={1} height={H - h} fill="#1d1932" />
      ))}
      {near.map((h, x) => (
        <rect key={`nh${x}`} x={x} y={h} width={1} height={1} fill="#2f2856" />
      ))}
      <Castle x={30} ground={ground} color="#e07bb0" />
      <Castle x={113} ground={ground} color="#56b4e9" />
      <Castle x={196} ground={ground} color="#f5a524" crown />
      <rect x={0} y={ground} width={W} height={H - ground} fill="#0c0b12" />
      {Array.from({ length: W / 2 }, (_, i) => (
        <rect key={`g${i}`} x={i * 2} y={ground} width={1} height={1} fill="#221e3a" />
      ))}
    </svg>
  );
}

export function PixelToggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`pixel-toggle ${on ? 'is-on' : ''}`} onClick={() => onChange(!on)}>
      <span className="pixel-toggle__track" aria-hidden="true">
        <span className="pixel-toggle__knob" />
      </span>
      <span className="pixel-toggle__label">{label}</span>
    </button>
  );
}
