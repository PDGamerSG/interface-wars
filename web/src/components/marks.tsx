import type { CSSProperties } from 'react';
import type { ArmKey } from '../data/types';
import { ARM } from '../lib/format';

// Geometric marks: the shape carries the arm as well as the colour (diamond, square, square with a bookmark).
export function ArmMark({ arm, size = 48, className = '' }: { arm: ArmKey; size?: number; className?: string }) {
  const style = { '--c': ARM[arm].color } as CSSProperties;
  if (arm === 'mcp') {
    const spokes = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return <line key={i} x1={24 + Math.cos(a) * 15} y1={24 + Math.sin(a) * 15} x2={24 + Math.cos(a) * 21} y2={24 + Math.sin(a) * 21} />;
    });
    return (
      <svg className={`mark ${className}`} viewBox="0 0 48 48" width={size} height={size} style={style} aria-hidden="true">
        <g stroke="var(--c)" strokeWidth="1.6" strokeLinecap="round">{spokes}</g>
        <path d="M24 11 37 24 24 37 11 24Z" fill="color-mix(in srgb, var(--c) 16%, #fff)" stroke="var(--c)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="24" cy="24" r="3.2" fill="var(--c)" />
      </svg>
    );
  }
  return (
    <svg className={`mark ${className}`} viewBox="0 0 48 48" width={size} height={size} style={style} aria-hidden="true">
      <rect x="8" y="10" width="32" height="28" rx="5" fill="color-mix(in srgb, var(--c) 14%, #fff)" stroke="var(--c)" strokeWidth="2" />
      <path d="M15 20l5 4-5 4M23 29h8" fill="none" stroke="var(--c)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {arm === 'cli_skill' && <path d="M31 6h9v14l-4.5-3.4L31 20Z" fill="var(--c)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />}
    </svg>
  );
}

export function SwitchMark({ on = true }: { on?: boolean }) {
  return (
    <span className={`switch-mark ${on ? 'is-on' : ''}`} aria-hidden="true">
      <i />
    </span>
  );
}
