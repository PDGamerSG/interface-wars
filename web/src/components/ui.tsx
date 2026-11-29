import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { ArmKey } from '../data/types';
import { ARM } from '../lib/format';

/** Adds `is-in` once the element scrolls into view. Children can stagger with `--i`. */
export function Reveal({ children, className = '', as: Tag = 'div', style }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' | 'li' | 'ul'; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Component = Tag as 'div';
  return (
    <Component ref={ref as React.RefObject<HTMLDivElement>} className={`reveal ${inView ? 'is-in' : ''} ${className}`} style={style}>
      {children}
    </Component>
  );
}

export function useInView<T extends Element>(threshold = 0.3) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

/** Counts up to `value` when visible. `format` renders the intermediate number. */
export function CountUp({ value, format = (v) => Math.round(v).toLocaleString('en-US'), duration = 1400 }: { value: number; format?: (v: number) => string; duration?: number }) {
  const [ref, inView] = useInView<HTMLSpanElement>(0.4);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(value * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);
  return (
    <span ref={ref} className="tabular">
      <span aria-hidden="true">{format(inView ? shown : 0)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <div className="section-label">
      <span className="section-label__index">{index}</span>
      <span className="section-label__slash">/</span>
      <span>{children}</span>
    </div>
  );
}

export function ArmTag({ arm, size = 'md' }: { arm: ArmKey; size?: 'sm' | 'md' }) {
  return (
    <span className={`arm-tag arm-tag--${size}`} style={{ '--c': ARM[arm].color } as CSSProperties}>
      <i aria-hidden="true" className={`arm-glyph arm-glyph--${arm}`} />
      {ARM[arm].label}
    </span>
  );
}

export function ResultTag({ correct, outcome }: { correct: boolean; outcome?: string }) {
  return (
    <span className={`result-tag ${correct ? 'is-pass' : 'is-fail'}`}>
      {correct ? 'PASS' : outcome === 'turn_limit' ? 'TURN LIMIT' : 'FAIL'}
    </span>
  );
}

/** Segmented HP bar: `filled` of `total` segments. */
export function HpBar({ value, segments = 20, color, label }: { value: number; segments?: number; color: string; label: string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.5);
  const filled = Math.round(value * segments);
  return (
    <div ref={ref} className={`hp ${inView ? 'is-in' : ''}`} style={{ '--c': color } as CSSProperties} role="img" aria-label={label}>
      {Array.from({ length: segments }, (_, i) => (
        <i key={i} className={i < filled ? 'on' : ''} style={{ '--i': i } as CSSProperties} />
      ))}
    </div>
  );
}

export function Loading({ label = 'Loading the archive' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading__toggle" aria-hidden="true">
        <i />
      </span>
      {label}
    </div>
  );
}

export function ErrorNote({ error }: { error: Error }) {
  return (
    <div className="error-note" role="alert">
      The data could not be loaded ({error.message}). The archive is on{' '}
      <a href="https://github.com/PDGamerSG/interface-wars">GitHub</a>.
    </div>
  );
}
