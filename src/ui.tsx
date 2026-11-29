import { Play, Square } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, CSSProperties, DragEvent, KeyboardEvent, ReactNode, RefObject } from 'react';
import { useText } from './i18n';
import type { DragItem } from './lab';
import type { Numeral, ResolvedChord } from './theory';

function PlaybackIcon({ playing }: { playing: boolean }) {
  const Icon = playing ? Square : Play;
  return <Icon size="1em" fill="currentColor" aria-hidden="true" focusable="false" />;
}

export function PlaybackButton({ playing, primary = false, className = '', children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { playing: boolean; primary?: boolean }) {
  return <button {...props} type="button" className={`btn${primary ? ' primary' : ''}${className ? ` ${className}` : ''}`}>
    <PlaybackIcon playing={playing} /><span>{children}</span>
  </button>;
}

export function TabStrip<Key extends string>({ tabs, active, onChange, label, labelledBy }: {
  tabs: ReadonlyArray<{ value: Key; text: string; id: string; controls: string; disabled?: boolean }>;
  active: Key;
  onChange: (value: Key) => void;
  label?: string;
  labelledBy?: string;
}) {
  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const enabled = tabs.filter((tab) => !tab.disabled);
    const index = enabled.findIndex((tab) => tab.id === target.id);
    if (index < 0) return;
    const n = enabled.length;
    const positions: Record<string, number> = { ArrowRight: (index + 1) % n, ArrowLeft: (index + n - 1) % n, Home: 0, End: n - 1 };
    const next = enabled[positions[event.key]];
    if (!next) return;
    event.preventDefault();
    onChange(next.value);
    Array.from(event.currentTarget.querySelectorAll('button')).find((button) => button.id === next.id)?.focus();
  }

  return <div className="tablist" role="tablist" aria-label={label} aria-labelledby={labelledBy} onKeyDown={handleKey}>
    {tabs.map(({ value, text, id, controls, disabled }) => <button key={value} type="button" role="tab" id={id}
      aria-controls={controls} aria-selected={active === value} tabIndex={active === value ? 0 : -1} disabled={disabled}
      onClick={() => onChange(value)}>{text}</button>)}
  </div>;
}

export function BeatGroups({ pulses, current, hidden = false, label, id }: {
  pulses: readonly { text: string | number; beat: number; start: boolean; strong?: boolean }[];
  current: number;
  hidden?: boolean;
  label?: string;
  id?: string;
}) {
  const groups = new Map<number, { pulse: typeof pulses[number]; index: number }[]>();
  pulses.forEach((pulse, index) => {
    const group = groups.get(pulse.beat) ?? [];
    group.push({ pulse, index });
    groups.set(pulse.beat, group);
  });
  return <ol className="beats" id={id} aria-hidden={hidden || undefined} aria-label={label}>
    {Array.from(groups, ([beat, group]) => <li className="beat-group" key={beat}>
      {group.map(({ pulse, index }) => <span key={index} aria-current={!hidden && current === index ? 'step' : undefined}
        className={`pulse${pulse.start ? ' start' : ''}${pulse.strong ? ' strong' : ''}${current === index ? ' now' : ''}`}>
        <i aria-hidden="true" /><b>{pulse.text}</b>
      </span>)}
    </li>)}
  </ol>;
}

export function Roman({ num }: { num: Numeral }) {
  return (
    <span className="rn">
      {num.acc && <span className="rn-acc">{num.acc}</span>}
      {num.base}
      {Boolean(num.qual || num.text) && (
        <sup>
          {num.qual}
          {num.text}
        </sup>
      )}
      {Boolean(num.fig.length) && (
        <span className="fig">
          {num.fig.map((digit, i) => (
            <span key={i}>{digit}</span>
          ))}
        </span>
      )}
      {num.target && <span className="rn-target">/{num.target}</span>}
    </span>
  );
}

export function PaletteChord({ chord, tag, next, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  chord: Pick<ResolvedChord, 'name' | 'num' | 'color'>;
  tag?: string;
  next?: string;
}) {
  return <button {...props} type="button" className={`pal-chord fn-${chord.color}${className ? ` ${className}` : ''}`}>
    <span className="pal-rn"><Roman num={chord.num} /></span>
    <span className="pal-name">{chord.name}</span>
    {tag && <span className="pal-tag">{tag}</span>}
    {next && <span className="pal-next">{next}</span>}
  </button>;
}

export function useMeasure<T extends Element>(
  ref: RefObject<T | null>,
  measure: (element: T) => void,
  revision?: unknown,
  observeContents = false,
) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = () => measure(element);
    read();
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(read) : null;
    resize?.observe(element);
    if (observeContents && element.firstElementChild) resize?.observe(element.firstElementChild);
    const visible = () => {
      if (!document.hidden) read();
    };
    window.addEventListener('resize', read);
    document.addEventListener('visibilitychange', visible);
    return () => {
      resize?.disconnect();
      window.removeEventListener('resize', read);
      document.removeEventListener('visibilitychange', visible);
    };
    // Geometry is re-read on changes to the relevant content or display mode.
  }, [ref, measure, revision, observeContents]);
}

export function ScrollRegion({
  className,
  label,
  children,
  revision,
}: {
  className: string;
  label: string;
  children: ReactNode;
  revision?: unknown;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const { tr, tx } = useText();
  const measureOverflow = useCallback((element: HTMLDivElement) => {
    setOverflow(element.scrollWidth > element.clientWidth + 1);
  }, []);
  useMeasure(ref, measureOverflow, revision, true);
  return (
    <>
      <div
        className={`visual-scroll ${className}`}
        ref={ref}
        data-scroll-label={label}
        role={overflow ? 'region' : undefined}
        tabIndex={overflow ? 0 : undefined}
        aria-label={overflow ? tr('{label}, scrolls sideways', { label: tr(label) }) : undefined}
      >
        {children}
      </div>
      {overflow && <p className="scroll-region-hint" aria-hidden="true">{tx('Swipe sideways to see more', '左右滑动查看更多')}</p>}
    </>
  );
}

export function focusAfterRender(key: string, scroll = false) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-focus="${key}"]`)?.focus({ preventScroll: true });
    if (scroll)
      document.querySelector('.builder')?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
  });
}

export const scaledSvg = (scale: number): CSSProperties => ({ '--sch-u': scale }) as CSSProperties;
export const rootPixels = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
export const cssPixels = (name: string, fallback: number) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || fallback;

export function beginDrag(event: DragEvent, item: DragItem) {
  event.dataTransfer.setData('text/plain', JSON.stringify(item));
  event.dataTransfer.effectAllowed = 'copyMove';
}
export function readDrag(event: DragEvent): DragItem | undefined {
  try {
    const raw: unknown = JSON.parse(event.dataTransfer.getData('text/plain'));
    if (raw && typeof raw === 'object') {
      if ('id' in raw && typeof raw.id === 'string') return { id: raw.id };
      if ('uid' in raw && typeof raw.uid === 'number') return { uid: raw.uid };
    }
  } catch {
    /* Ignore foreign drag data. */
  }
}
