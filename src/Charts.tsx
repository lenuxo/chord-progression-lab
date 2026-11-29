import { Fragment, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Sound } from './audio';
import { useText } from './i18n';
import { focusedChord, slotIndex, useLab, useLabActions } from './lab';
import { sciName, toneName } from './labels';
import * as Theory from './theory';
import type { ChordColor, Mode, ResolvedChord } from './theory';
import { cssPixels, scaledSvg, ScrollRegion, useMeasure } from './ui';

const BLACK = [1, 3, 6, 8, 10];
const PC_NAMES = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'];
export function PianoKeyboard({
  from = 36, to = 88, notes, bass, color = 'tonic', names = 'octaves', noteName, pressed,
  onNote = (midi) => Sound.playNote(midi), compact = false, id, label,
}: {
  from?: number;
  to?: number;
  notes?: ReadonlyMap<number, string>;
  bass?: number;
  color?: ChordColor;
  names?: 'octaves' | 'all' | 'none';
  noteName?: (midi: number) => string;
  pressed?: readonly number[];
  onNote?: (midi: number) => void;
  compact?: boolean;
  id?: string;
  label?: string;
}) {
  const { tr } = useText();
  const midis = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const whites = midis.filter((midi) => !BLACK.includes(midi % 12)).length;
  const width = 100 / whites;
  let white = 0;
  return <ScrollRegion className="piano-wrap" label="Piano keyboard" revision={compact ? to - from : undefined}>
    <div className={`piano${compact ? ' piano-compact' : ''}`} id={id} role="group" aria-label={label ?? tr('Piano keyboard')}
      style={compact ? { '--piano-white-keys': whites } as CSSProperties : undefined}>
      {midis.map((midi) => {
        const black = BLACK.includes(midi % 12);
        const octave = Math.floor(midi / 12) - 1;
        const pitch = noteName?.(midi) ?? PC_NAMES[midi % 12].split('/').map((name) => name + octave).join(' / ');
        const isBass = bass === midi;
        const note = notes?.get(midi);
        const position = black ? Math.max(0, Math.min(whites - 0.64, white - 0.32)) : white++;
        const caption = names === 'all' ? (black ? pitch.replace(/\d$/, '') : pitch) : midi % 12 === 0 ? `C${octave}` : '';
        return <button key={midi} type="button"
          className={`key ${black ? 'black' : 'white'}${note !== undefined ? ` on fn-${color}` : ''}${isBass ? ' bass' : ''}`}
          aria-label={pressed || !note ? pitch : tr(isBass ? '{pitch}, bass note {note}' : '{pitch}, chord tone {note}', { pitch, note })}
          aria-pressed={pressed?.includes(midi)}
          style={{ left: `${position * width}%`, width: `${width * (black ? 0.64 : 1)}%` }} onClick={() => onNote(midi)}>
          {note && <span className="key-name" aria-hidden="true">{note}</span>}
          {names !== 'none' && caption && <span className="key-oct" aria-hidden="true">{caption}</span>}
        </button>;
      })}
    </div>
  </ScrollRegion>;
}

export function Piano() {
  const snapshot = useLab();
  const { state, data } = snapshot;
  const { tx } = useText();
  const i = focusedChord(snapshot);
  const voicing = state.playing && state.currentRest ? undefined : data.voicings[i];
  const chord = data.chords[i];
  const notes = voicing ? new Map([voicing.bass, ...voicing.upper].map((midi) => [midi, toneName(chord, midi)])) : undefined;
  return <PianoKeyboard id="piano" label={tx('Piano keyboard from C2 to E6', '从 C2 到 E6 的钢琴键盘')}
    color={chord?.color} notes={notes} bass={voicing?.bass} />;
}

export function PianoStatus() {
  const snapshot = useLab();
  const { state, data } = snapshot;
  const { tr } = useText();
  if (state.playing && state.currentRest) {
    return tr('Rest before chord {n}: nothing playing', { n: slotIndex(state.prog, state.currentRest) + 1 });
  }
  const i = focusedChord(snapshot),
    c = data.chords[i],
    v = data.voicings[i];
  if (!c) return tr('No chord selected');
  return tr(state.playing ? 'Playing chord {n}: {chord}, bass {bass}' : 'Chord {n}: {chord}, bass {bass}', {
    n: i + 1,
    chord: c.name,
    bass: sciName(toneName(c, v.bass), v.bass),
  });
}

function Mark({ x, y, r, fn, className }: { x: number; y: number; r: number; fn: ChordColor; className: string }) {
  const cls = `${className} fn-${fn}`;
  if (fn === 'sub')
    return <rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} className={cls} />;
  if (fn === 'dom') {
    const d = r * 1.25;
    return <path d={`M${x} ${y - d}L${x + d} ${y}L${x} ${y + d}L${x - d} ${y}Z`} className={cls} />;
  }
  if (fn === 'chrom') {
    const d = r * 1.35;
    return (
      <path d={`M${x} ${y - d}L${x + d * 0.87} ${y + d * 0.5}L${x - d * 0.87} ${y + d * 0.5}Z`} className={cls} />
    );
  }
  return <circle cx={x} cy={y} r={r} className={cls} />;
}

function activate(event: KeyboardEvent<SVGElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
    action();
  }
}

function useChartSize(viewWidth: number, viewHeight: number, present: boolean) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ units: 1, font: 12, marker: 5 });
  const measure = useCallback(
    (el: SVGSVGElement) => {
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const units = +(1 / Math.min(box.width / viewWidth, box.height / viewHeight || Infinity)).toFixed(4);
      const font = cssPixels('--chart-font', 12),
        marker = cssPixels('--chart-marker', 5);
      setSize((old) =>
        old.units === units && old.font === font && old.marker === marker ? old : { units, font, marker },
      );
    },
    [viewWidth, viewHeight],
  );
  useMeasure(ref, measure, present);
  return { ref, ...size };
}

const FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
const MAJ_LABELS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
const MIN_LABELS = ['Am', 'Em', 'Bm', 'F♯m', 'C♯m', 'G♯m', 'E♭m', 'B♭m', 'Fm', 'Cm', 'Gm', 'Dm'];
const C = 210,
  R_OUT = 200,
  R_MID = 142,
  R_IN = 94;
const polar = (r: number, deg: number) => [
  C + r * Math.cos(((deg - 90) * Math.PI) / 180),
  C + r * Math.sin(((deg - 90) * Math.PI) / 180),
];
function wedge(r1: number, r2: number, a0: number, a1: number) {
  const [x1, y1] = polar(r2, a0),
    [x2, y2] = polar(r2, a1),
    [x3, y3] = polar(r1, a1),
    [x4, y4] = polar(r1, a0);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`;
}
const isMinorish = (chord: ResolvedChord) => chord.quality === 'min' || chord.quality === 'dim';
const chordPos = (chord: ResolvedChord) =>
  FIFTHS.indexOf(isMinorish(chord) ? (chord.rootPc + 3) % 12 : chord.rootPc);

export interface PlayedCircle {
  name: string;
  mode: Mode;
  notes: string[];
  change: boolean;
}
export function Circle({ present, onPlayed }: { present: boolean; onPlayed: (played: PlayedCircle) => void }) {
  const lab = useLabActions();
  const {
    state,
    data: { key, chords },
  } = useLab();
  return <FifthsCircle present={present} tonality={key} chords={chords} showPath={state.circlePath}
    current={state.playing ? state.current : -1} showStats onPick={(pc, mode) => {
      const target = Theory.makeKey(pc, mode);
      const chord = Theory.resolve({ id: 'd0' }, target);
      Sound.playChord(Theory.voice([chord], 'smooth')[0]);
      const change = state.circleClick === 'key';
      if (change) lab.setKey(pc, mode);
      onPlayed({ name: target.name, mode, notes: chord.tones.map((tone) => tone.name), change });
    }} />;
}

export function FifthsCircle({ present, tonality: key, chords, showPath, current, showStats = false, onPick }: {
  present: boolean;
  tonality: Theory.Key;
  chords: readonly ResolvedChord[];
  showPath: boolean;
  current: number;
  showStats?: boolean;
  onPick: (pc: number, mode: Mode) => void;
}) {
  const { tr, keyName } = useText();
  const titleId = useId();
  const arrowId = useId();
  const { ref, units, font, marker } = useChartSize(420, 420, present);
  const kp = FIFTHS.indexOf(key.mode === 'major' ? key.pc : (key.pc + 3) % 12);
  const near = (p: number) => [-1, 0, 1].some((d) => (kp + d + 12) % 12 === p);
  const size = {
    outer: Math.max(14, font * 1.15 * units),
    small: Math.max(12, font * units),
    center: Math.max(30, font * 2 * units),
  };
  const pair = (topHalf: number, bottomHalf: number) => topHalf + bottomHalf + 1;
  const fig = 0.61,
    bod = 0.77,
    sk = pair(bod * size.center, fig * size.small) / 2;
  const description = [
    tr(
      'Circle of fifths: major keys on the outer ring, minor keys on the inner ring. The shaded wedges are the chords of {key}. Each wedge is a button that plays its chord.',
      {
        key: keyName(key.name, key.mode),
      },
    ),
  ];
  if (showPath)
    description.push(tr("Marks on the wedges show your chords' roots, and arrows trace how they move."));
  if (showStats) description.push(tr('The key and the counts of each kind of root motion are below the circle.'));

  function numeral(pc: number, ringQuality: 'maj' | 'min') {
    const d = Theory.DEFS[key.mode].find(
      (x) =>
        x.src === 'diatonic' &&
        Theory.mod(key.pc + x.root) === pc &&
        Theory.quality(x.third, x.fifth) === ringQuality,
    );
    return d ? Theory.resolve({ id: d.id }, key).text : '';
  }
  // The progression is painted over the clickable wedges. The text is last so arrows never cover it.
  const wedges = FIFTHS.flatMap((majorPc, p) =>
    (['major', 'minor'] as const).map((mode) => {
      const minor = mode === 'minor',
        pc = minor ? (majorPc + 9) % 12 : majorPc;
      const name = (minor ? MIN_LABELS : MAJ_LABELS)[p];
      const inKey = near(p);
      const degree = inKey ? numeral(pc, minor ? 'min' : 'maj') : '';
      const modifiers = `${inKey ? ' in-key' : ''}${key.mode === mode && p === kp ? ' home' : ''}`;
      const inner = minor ? R_IN : R_MID,
        outer = minor ? R_MID : R_OUT;
      const [x, y] = polar((inner + outer) / 2, p * 30);
      const offset = degree ? pair(fig * (minor ? size.small : size.outer), bod * size.small) / 2 : 0;
      const label = keyName(name.replace(/m$/, ''), mode);
      return {
        id: `${pc}-${mode}`,
        pc,
        mode,
        name,
        modifiers,
        degree,
        x,
        y,
        offset,
        minor,
        path: wedge(inner, outer, p * 30 - 15, p * 30 + 15),
        label: degree ? tr('{key}, {degree} in this key', { key: label, degree }) : label,
      };
    }),
  );
  const pts = showPath
    ? chords.map((chord) => polar(isMinorish(chord) ? R_IN + 7 : R_MID + 8, chordPos(chord) * 30))
    : [];
  const seen = new Set<string>(),
    radius = marker * units;
  return (
    <svg
      id="circle"
      ref={ref}
      viewBox="0 0 420 420"
      style={scaledSvg(units)}
      role="group"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{description.join(' ')}</title>
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 1L9 5L0 9z" className="cof-arrowhead" />
        </marker>
      </defs>
      {wedges.map((w) => (
        <g
          key={w.id}
          className={`cof-seg${w.minor ? ' inner' : ''}${w.modifiers}`}
          data-pc={w.pc}
          data-mode={w.mode}
          data-focus={`cof-${w.id}`}
          tabIndex={0}
          role="button"
          aria-label={w.label}
          onClick={() => onPick(w.pc, w.mode)}
          onKeyDown={(e) => activate(e, () => onPick(w.pc, w.mode))}
        >
          <path d={w.path} />
        </g>
      ))}
      <g className="cof-path" aria-hidden="true">
        {pts.slice(1).map(([x2, y2], i) => {
          const [x1, y1] = pts[i];
          if (Math.hypot(x2 - x1, y2 - y1) < 1) return null;
          const cx = (x1 + x2) / 2 + (C - (x1 + x2) / 2) * 0.35,
            cy = (y1 + y2) / 2 + (C - (y1 + y2) / 2) * 0.35;
          return (
            <path
              key={i}
              d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`}
              className="cof-link"
              markerEnd={`url(#${arrowId})`}
            />
          );
        })}
        {pts.map(([x, y], i) => {
          const identity = `${Math.round(x)},${Math.round(y)}`;
          if (seen.has(identity)) return null;
          seen.add(identity);
          return <Mark key={identity} x={x} y={y} r={radius} className="cof-dot" fn={chords[i].color} />;
        })}
        {pts[current] && (
          <>
            <Mark
              x={pts[current][0]}
              y={pts[current][1]}
              r={radius * 1.6}
              className="cof-now-rim"
              fn={chords[current].color}
            />
            <Mark
              x={pts[current][0]}
              y={pts[current][1]}
              r={radius * 1.6}
              className="cof-dot cof-now"
              fn={chords[current].color}
            />
          </>
        )}
      </g>
      <g className="cof-labels" aria-hidden="true">
        {wedges.map((w) => (
          <Fragment key={w.id}>
            <text x={w.x} y={w.y - w.offset} className={`cof-name${w.minor ? ' small' : ''}${w.modifiers}`}>
              {w.name}
            </text>
            {w.degree && (
              <text x={w.x} y={w.y + w.offset} className={`cof-num${w.modifiers}`}>
                {w.degree}
              </text>
            )}
          </Fragment>
        ))}
        <text x={C} y={C - sk} className="cof-key">
          {key.name}
        </text>
        <text x={C} y={C + sk} className="cof-mode">
          {tr(key.mode)}
        </text>
      </g>
    </svg>
  );
}

export function Tension({ present, label }: { present: boolean; label: string }) {
  const lab = useLabActions();
  const {
    state,
    data: { chords },
  } = useLab();
  const { tr } = useText();
  const W = 640,
    H = 96,
    P = 18,
    n = chords.length;
  const { ref, units, marker } = useChartSize(W, H, present);
  const current = state.playing ? state.current : slotIndex(state.prog, state.selected);
  const px = (i: number) => (n === 1 ? W / 2 : P + (i * (W - 2 * P)) / (n - 1));
  const py = (tension: number) => H - 12 - (tension / 100) * (H - 26);
  const edge = (k: number) => (k <= 0 ? 0 : k >= n ? W : (px(k - 1) + px(k)) / 2);
  const r = marker * units,
    pad = 2 * units;
  const line = chords.map((chord, i) => `${i ? 'L' : 'M'}${px(i)} ${py(chord.tension)}`).join('');
  return (
    <svg id="tension" ref={ref} viewBox={`0 0 ${W} ${H}`} style={scaledSvg(units)} role="group" aria-label={label}>
      {n > 0 &&
        [25, 50, 75].map((t) => <line key={t} x1={P} x2={W - P} y1={py(t)} y2={py(t)} className="tn-grid" />)}
      {n > 1 && (
        <>
          <path d={`${line}L${px(n - 1)} ${py(0)}L${px(0)} ${py(0)}Z`} className="tn-area" />
          <path d={line} className="tn-line" />
        </>
      )}
      {chords.map((chord, i) => (
        <g
          key={state.prog[i].uid}
          className="tn-hit"
          data-tn={i}
          data-focus={`tn-${i}`}
          role="button"
          tabIndex={0}
          aria-label={tr('Chord {n}, {degree} ({chord}): tension {value}', {
            n: i + 1,
            degree: chord.text,
            chord: chord.name,
            value: chord.tension,
          })}
          onClick={() => lab.playColumn(i)}
          onKeyDown={(e) => activate(e, () => lab.playColumn(i))}
        >
          <title>{tr('Select and play this chord')}</title>
          <rect
            x={edge(i) + pad}
            y={pad}
            width={Math.max(1, edge(i + 1) - edge(i) - 2 * pad)}
            height={H - 2 * pad}
            rx={4 * units}
            className="tn-target"
          />
          <Mark
            x={px(i)}
            y={py(chord.tension)}
            r={i === current ? r * 1.5 : r}
            fn={chord.color}
            className={`tn-dot${i === current ? ' now' : ''}`}
          />
        </g>
      ))}
    </svg>
  );
}

export interface VoiceColumn {
  id: number | string;
  name: string;
  numeral?: string;
  bass?: number;
  upper: number[];
  label: (midi: number) => string;
  spokenName?: (midi: number) => string;
}

export function VoiceGraph({ present }: { present: boolean }) {
  const lab = useLabActions();
  const {
    state,
    data: { chords, voicings },
  } = useLab();
  const columns = chords.map((chord, i): VoiceColumn => ({
    id: state.prog[i].uid, name: chord.name, numeral: chord.text, ...voicings[i],
    label: (midi) => toneName(chord, midi),
    spokenName: (midi) => sciName(toneName(chord, midi), midi),
  }));
  return <VoiceLeadingChart present={present} columns={columns} current={state.playing ? state.current : -1}
    onColumn={lab.playColumn} onNote={(midi, bass) => Sound.playNote(midi, bass)} />;
}

export function VoiceLeadingChart({ present, columns, current, links, onColumn, onNote, noteControls = false, compact = false }: {
  present: boolean;
  columns: readonly VoiceColumn[];
  current: number;
  links?: [number, number][][];
  onColumn: (index: number) => void;
  onNote: (midi: number, bass: boolean) => void;
  noteControls?: boolean;
  compact?: boolean;
}) {
  const { tr } = useText();
  const ref = useRef<SVGSVGElement>(null);
  const titleId = useId();
  const [size, setSize] = useState({ font: 12, marker: 5 });
  const measure = useCallback(() => {
    const font = cssPixels('--chart-font', 12),
      marker = cssPixels('--chart-marker', 5);
    setSize((previous) => (previous.font === font && previous.marker === marker ? previous : { font, marker }));
  }, []);
  useMeasure(ref, measure, present);
  const [flash, setFlash] = useState<{ chord: number; midi?: number } | null>(null);
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 350);
    return () => clearTimeout(timer);
  }, [flash]);

  const scale = size.font / 12,
    R = size.marker,
    HIT = R * 2;
  const COL = Math.round((compact ? 94 : 104) * scale),
    LEFT = Math.round(40 * scale),
    TOP = Math.round((compact ? 39 : 56) * scale),
    ROW = 6.5 * scale;
  const all = columns.flatMap(({ bass, upper }) => bass === undefined ? upper : [bass, ...upper]);
  const lo = Math.min(...all) - 2,
    hi = Math.max(...all) + 2;
  const W = all.length ? LEFT + columns.length * COL + 12 : 10,
    H = all.length ? TOP + (hi - lo) * ROW + 34 * scale : 10;
  const y = (m: number) => TOP + (hi - m) * ROW;
  const x = (i: number) => LEFT + i * COL + COL / 2;
  const cur = (i: number) => (i === current ? ' cur' : '');
  function play(i: number) {
    onColumn(i);
    setFlash({ chord: i });
  }
  return (
    <svg id="vl" ref={ref} role="group" aria-labelledby={titleId} viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
      <title id={titleId}>
        {noteControls ? tr('Voice-leading graph') : tr(
          'Voice-leading graph: one column per chord, each note drawn at its pitch, with lines showing where each voice moves. The same notes are listed in the table below.',
        )}
      </title>
      {all.length > 0 &&
        Array.from({ length: hi - lo + 1 }, (_, i) => {
          const m = lo + i;
          return (
            <Fragment key={m}>
              {BLACK.includes(m % 12) && (
                <rect x={LEFT} y={y(m) - ROW / 2} width={W - LEFT} height={ROW} className="vl-black" />
              )}
              {m % 12 === 0 && (
                <>
                  <line x1={LEFT} x2={W} y1={y(m) + ROW / 2} y2={y(m) + ROW / 2} className="vl-c" />
                  <text x={LEFT - 6} y={y(m) + 3 * scale} className="vl-oct">
                    C{m / 12 - 1}
                  </text>
                </>
              )}
            </Fragment>
          );
        })}
      {columns.map((column, i) => (
        <Fragment key={column.id}>
          <rect
            x={LEFT + i * COL + 3}
            y="4"
            width={COL - 6}
            height={H - 8}
            rx="8"
            className="vl-col"
            data-col={i}
            data-focus={`vl-${i}`}
            tabIndex={0}
            role="button"
            aria-label={tr('Play chord {n}, {chord}', { n: i + 1, chord: column.name })}
            onClick={() => play(i)}
            onKeyDown={(e) => activate(e, () => play(i))}
          >
            <title>{tr('Play {chord}', { chord: column.name })}</title>
          </rect>
          <text x={x(i)} y={22 * scale} className={`vl-num${cur(i)}`}>
            {column.numeral}
          </text>
          <text x={x(i)} y={(compact ? 22 : 38) * scale} className={`vl-chord${cur(i)}`}>
            {column.name}
          </text>
        </Fragment>
      ))}
      {columns.slice(1).map((b, previous) => {
        const a = columns[previous],
          i = previous + 1,
          x1 = x(previous),
          x2 = x(i);
        const pairs = links?.[previous] ?? Theory.links(a.upper, b.upper);
        const bassPair = a.bass === undefined || b.bass === undefined ? [] : [[a.bass, b.bass]];
        const moved = pairs.reduce((sum, [m1, m2]) => sum + Math.abs(m1 - m2), 0);
        return (
          <Fragment key={b.id}>
            {[...pairs, ...bassPair].map(([m1, m2], j) => {
              const d = Math.abs(m1 - m2),
                cls = d === 0 ? 'hold' : d <= 2 ? 'step' : 'leap';
              return (
                <path
                  key={j}
                  d={`M${x1} ${y(m1)}C${x1 + COL / 2} ${y(m1)} ${x2 - COL / 2} ${y(m2)} ${x2} ${y(m2)}`}
                  className={`vl-link ${cls}${j === pairs.length ? ' bassline' : ''}`}
                />
              );
            })}
            <text x={LEFT + i * COL} y={H - 10 * scale} className="vl-move">
              {moved}
            </text>
          </Fragment>
        );
      })}
      {columns.map((column, i) =>
        (column.bass === undefined ? column.upper : [column.bass, ...column.upper]).map((midi, j) => {
          const bass = column.bass !== undefined && j === 0,
            note = column.label(midi);
          const ring = flash?.chord === i && (flash.midi === undefined || flash.midi === midi);
          const playNote = () => {
            onNote(midi, bass);
            setFlash({ chord: i, midi });
          };
          return (
            <Fragment key={`${column.id}-${j}`}>
              <g
                className={`vl-hit${cur(i)}${ring ? ' ring' : ''}`}
                data-midi={midi}
                data-bass={bass ? 1 : undefined}
                data-colnote={i}
                role={noteControls ? 'button' : undefined}
                tabIndex={noteControls ? 0 : undefined}
                aria-label={noteControls ? `${column.name} · ${column.spokenName?.(midi) ?? note}` : undefined}
                onClick={playNote}
                onKeyDown={noteControls ? (event) => activate(event, playNote) : undefined}
              >
                <title>{bass ? tr('Bass {note}', { note }) : note}</title>
                <circle cx={x(i)} cy={y(midi)} r={HIT} className="vl-target" />
                {bass ? (
                  <rect
                    x={x(i) - R - 1}
                    y={y(midi) - R - 1}
                    width={2 * R + 2}
                    height={2 * R + 2}
                    rx="2"
                    className="vl-bass"
                  />
                ) : (
                  <circle cx={x(i)} cy={y(midi)} r={R + 0.5} className="vl-note" />
                )}
              </g>
              <text x={x(i) + R * 2} y={y(midi) + 3.5 * scale} className="vl-label">
                {note}
              </text>
            </Fragment>
          );
        }),
      )}
    </svg>
  );
}
