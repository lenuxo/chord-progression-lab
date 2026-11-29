import { Play, Square } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, ReactNode, RefObject } from 'react';
import { useText } from './i18n';
import type { DragItem } from './lab';
import type { Numeral } from './theory';

export function PlaybackIcon({ playing }: { playing: boolean }) {
  const Icon = playing ? Square : Play;
  return <Icon size="1em" fill="currentColor" aria-hidden="true" focusable="false" />;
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
