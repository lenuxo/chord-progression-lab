import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, KeyboardEvent, PointerEvent } from 'react';
import { barPulses, beatPulse } from './data';
import { useText } from './i18n';
import { MAX_BARS, MAX_CHORDS, shownTiming, startBounds, useLab, useLabActions } from './lab';
import type { Timing } from './lab';
import { addLabel, tagText, timeLabels } from './labels';
import { beginDrag, focusAfterRender, readDrag, Roman, rootPixels, useMeasure } from './ui';

const ROW_REM = { ruler: 1.7, box: 8.5, gap: 0.9 };
type Target = { uid?: number; rest?: number };
const targetKey = (target: Target) => (target.uid ? `c${target.uid}` : target.rest ? `r${target.rest}` : 'add');

export function Timeline({
  present,
  preview,
  onPreview,
}: {
  present: boolean;
  preview: Timing | null;
  onPreview: (timing: Timing | null) => void;
}) {
  const lab = useLabActions();
  const { state, data } = useLab();
  const { tr } = useText();
  const labels = timeLabels(tr, data.meter.beats.length);
  const ref = useRef<HTMLDivElement>(null);
  const releasePointer = useRef<(() => void) | null>(null);
  const [size, setSize] = useState({ width: 0, rem: 16 });
  const [dragging, setDragging] = useState<{ uid: number; left: boolean } | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const measure = useCallback((el: HTMLDivElement) => {
    const width = el.clientWidth,
      rem = rootPixels();
    setSize((old) => (old.width === width && old.rem === rem ? old : { width, rem }));
  }, []);
  useMeasure(ref, measure, present);
  useEffect(() => () => releasePointer.current?.(), []);

  const { rem, width } = size,
    { meter, spans } = data;
  const timing = preview ?? shownTiming(spans),
    n = meter.beats.length;
  const compact = width > 0 && width < 432;
  const box = compact ? 6.25 : ROW_REM.box;
  const px = width ? Math.min(rem * 2.75, width * meter.perBeat / barPulses(meter)) : rem * 2.75;
  const beatX = (b: number) => (beatPulse(meter, b) * px) / meter.perBeat;
  const barWidth = beatX(n),
    barsPerRow = Math.max(1, Math.floor((width + 0.5) / barWidth));
  const rowBeats = barsPerRow * n,
    rowWidth = barsPerRow * barWidth;
  const pitch = (ROW_REM.ruler + box + ROW_REM.gap) * rem;
  const top = (row: number) => row * pitch + ROW_REM.ruler * rem;
  const xOf = (beat: number, row: number) => beatX(beat) - row * rowWidth;
  const pieces = (from: number, to: number) => {
    const result: { top: number; left: number; width: number }[] = [];
    for (let a = from; a < to; ) {
      const row = Math.floor(a / rowBeats),
        end = Math.min(to, (row + 1) * rowBeats);
      result.push({
        top: top(row),
        left: xOf(a, row),
        width: Math.max(0, xOf(end, row) - xOf(a, row) - (end === to ? 4 : 0)),
      });
      a = end;
    }
    return result;
  };
  const full = state.prog.length >= MAX_CHORDS;
  const current = state.playing ? state.prog[state.current]?.uid : undefined;

  function startDrag(event: PointerEvent<HTMLSpanElement>, i: number, left: boolean) {
    if (event.button > 0 || !ref.current) return;
    event.preventDefault();
    releasePointer.current?.();
    onPreview(null);
    const lane = ref.current,
      uid = state.prog[i].uid,
      span = spans[i],
      end = span.startBeat + span.beats;
    const original = shownTiming(spans);
    let trial = original;
    const pointerId = event.pointerId;
    const bounds = left ? startBounds(span, n) : { lo: span.startBeat + 1, hi: span.startBeat + MAX_BARS * n };
    setDragging({ uid, left });
    try {
      event.currentTarget.setPointerCapture(pointerId);
    } catch {
      /* Window listeners also work without capture. */
    }
    function move(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return;
      const rect = lane.getBoundingClientRect();
      const targetRow = Math.max(0, Math.floor((e.clientY - rect.top) / pitch)),
        targetX = e.clientX - rect.left;
      const cost = (row: number, x: number) => Math.abs(row - targetRow) * 1e5 + Math.abs(x - targetX);
      let nearest = bounds.lo,
        best = Infinity;
      for (let beat = bounds.lo; beat <= bounds.hi; beat++) {
        const row = Math.floor(beat / rowBeats);
        let distance = cost(row, xOf(beat, row));
        if (beat > 0 && beat % rowBeats === 0) distance = Math.min(distance, cost(row - 1, rowWidth));
        if (distance < best) {
          best = distance;
          nearest = beat;
        }
      }
      const beats = left ? end - nearest : nearest - span.startBeat;
      if (beats === trial.beats[i]) return;
      trial = { beats: [...original.beats], rests: [...original.rests] };
      trial.beats[i] = beats;
      if (left) trial.rests[i] = nearest - span.restStart;
      onPreview(trial);
    }
    function cleanup() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', done);
      window.removeEventListener('pointercancel', done);
      releasePointer.current = null;
    }
    function done(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return;
      cleanup();
      setDragging(null);
      onPreview(null);
      if (e.type === 'pointercancel') return;
      if (trial.beats[i] !== original.beats[i] || trial.rests[i] !== original.rests[i]) lab.setTiming(uid, trial);
      else lab.selectChord(uid, false);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', done);
    window.addEventListener('pointercancel', done);
    releasePointer.current = cleanup;
  }

  function dropHandlers(target: Target, key: string) {
    return {
      onDragOver(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setDropKey(key);
      },
      onDragLeave(event: DragEvent<HTMLDivElement>) {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDropKey((old) => (old === key ? null : old));
      },
      onDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setDropKey(null);
        const item = readDrag(event);
        if (!item) return;
        const next = lab.drop(item, target);
        if (next) focusAfterRender(`slot-${next}`);
      },
    };
  }
  function removeChord(uid: number) {
    const next = lab.removeChord(uid);
    focusAfterRender(next ? `slot-${next}` : 'pal-d0');
  }
  function removeRest(uid: number) {
    lab.removeRest(uid);
    focusAfterRender(`slot-${uid}`);
  }
  function keyDelete(event: KeyboardEvent, remove: () => void) {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove();
    }
  }

  let beat = 0;
  const items = state.prog.map((inst, i) => {
    const uid = inst.uid,
      chord = data.chords[i];
    const restPieces = pieces(beat, beat + timing.rests[i]);
    beat += timing.rests[i];
    const chordPieces = pieces(beat, beat + timing.beats[i]);
    beat += timing.beats[i];
    const restTarget = { rest: uid },
      chordTarget = { uid };
    const restBase = `slot rest${state.selectedRest === uid ? ' sel' : ''}${state.playing && state.currentRest === uid ? ' playing' : ''}`;
    const chordBase = `slot fn-${chord.color}${state.selected === uid ? ' sel' : ''}${current === uid ? ' playing' : ''}`;
    const grip = (left: boolean) => (
      <span
        className={`slot-grip ${left ? 'left' : 'right'}${dragging?.uid === uid && dragging.left === left ? ' active' : ''}`}
        data-grip-for={uid}
        aria-hidden="true"
        title={tr(
          left
            ? 'Drag to move where this chord starts; nothing else moves'
            : 'Drag to change how long this chord plays; the chords after it move',
        )}
        onPointerDown={(e) => startDrag(e, i, left)}
      />
    );
    function pieceClass(index: number, count: number, key: string) {
      return (
        (index ? ' cont split-start' : '') +
        (index < count - 1 ? ' split-end' : '') +
        (dropKey === key ? ' drop' : '')
      );
    }
    function widthClass(w: number) {
      return (w < 6.2 * rem ? ' narrow' : '') + (w < 3.8 * rem ? ' tiny' : '');
    }
    return {
      uid,
      rest: spans[i].restBeats > 0 && (
        <li className="lane-item" key={`rest-${uid}`}>
          {restPieces.map((piece, k) => {
            const key = `${targetKey(restTarget)}-${k}`;
            const cls = restBase + pieceClass(k, restPieces.length, key) + (k ? '' : widthClass(piece.width));
            return k ? (
              <div
                key={k}
                className={cls}
                style={piece}
                data-cont-rest={uid}
                aria-hidden="true"
                onClick={() => lab.selectRest(uid)}
                {...dropHandlers(restTarget, key)}
              />
            ) : (
              <div key={k} className={cls} style={piece} data-rest-for={uid} {...dropHandlers(restTarget, key)}>
                <button
                  type="button"
                  className="rest-main"
                  data-focus={`rest-${uid}`}
                  aria-pressed={state.selectedRest === uid}
                  onClick={() => lab.selectRest(uid)}
                  onKeyDown={(e) => keyDelete(e, () => removeRest(uid))}
                >
                  <span className="rest-name">{tr('Rest')}</span>
                  <span className="slot-len">{labels.beatText(timing.rests[i])}</span>
                  <span className="rest-hint">
                    {tr(full ? '16 chords is the limit' : 'Drop or pick a chord here')}
                  </span>
                  <span className="visually-hidden">{tr(', before chord {n}', { n: i + 1 })}</span>
                </button>
                <button
                  type="button"
                  className="slot-x"
                  data-rest-del={uid}
                  onClick={() => removeRest(uid)}
                  aria-label={tr('Remove the rest before chord {n}', { n: i + 1 })}
                  title={tr('Remove this rest; the chords after it move earlier')}
                >
                  ×
                </button>
              </div>
            );
          })}
        </li>
      ),
      chord: (
        <li className="lane-item" key={`chord-${uid}`}>
          {chordPieces.map((piece, k) => {
            const key = `${targetKey(chordTarget)}-${k}`,
              last = k === chordPieces.length - 1;
            const cls = chordBase + pieceClass(k, chordPieces.length, key) + (k ? '' : widthClass(piece.width));
            return k ? (
              <div
                key={k}
                className={cls}
                style={piece}
                data-cont-of={uid}
                aria-hidden="true"
                onClick={(e) => {
                  if (!(e.target as Element).closest('.slot-grip')) lab.selectChord(uid);
                }}
                {...dropHandlers(chordTarget, key)}
              >
                {last && grip(false)}
              </div>
            ) : (
              <div
                key={k}
                className={cls + (dragging?.uid === uid ? ' resizing' : '')}
                style={piece}
                data-uid={uid}
                draggable={dragging?.uid !== uid}
                onDragStart={(e) => beginDrag(e, { uid })}
                {...dropHandlers(chordTarget, key)}
              >
                <button
                  type="button"
                  className="slot-main"
                  data-focus={`slot-${uid}`}
                  aria-pressed={state.selected === uid}
                  onClick={() => lab.selectChord(uid)}
                  onKeyDown={(e) => keyDelete(e, () => removeChord(uid))}
                >
                  <span className="slot-bar">
                    <span className="visually-hidden">{tr('Chord {n}', { n: i + 1 })}</span>
                    <span aria-hidden="true">{i + 1}</span>
                  </span>
                  <span className="slot-rn">
                    <Roman num={chord.num} />
                  </span>
                  <span className="slot-name">{chord.name}</span>
                  <span className="slot-len visually-hidden">{labels.beatText(timing.beats[i])}</span>
                  <span className="slot-tag">
                    <span className="tag-full">{tagText(tr, chord.def)}</span>
                    <span className="tag-short" aria-hidden="true">
                      {tagText(tr, chord.def, 'short')}
                    </span>
                  </span>
                  <span className="visually-hidden">{tr(', tension {value}', { value: chord.tension })}</span>
                  <span className="slot-meter" aria-hidden="true">
                    <span style={{ width: `${chord.tension}%` }} />
                  </span>
                </button>
                <button
                  type="button"
                  className="slot-x"
                  data-del={uid}
                  onClick={() => removeChord(uid)}
                  aria-label={tr('Remove chord {n}', { n: i + 1 })}
                  title={tr('Remove chord {n}', { n: i + 1 })}
                >
                  ×
                </button>
                {grip(true)}
                {last && grip(false)}
              </div>
            );
          })}
        </li>
      ),
    };
  });

  let addRow = Math.floor(beat / rowBeats),
    addX = xOf(beat, addRow);
  if (addX > 0 && addX + 7 * rem > rowWidth + 1) {
    addRow++;
    addX = 0;
  }
  const rows = addRow + 1,
    bars = Math.ceil(beat / n);
  return (
    <>
      <div
        className={`lane${compact ? ' compact' : ''}`}
        id="lane"
        ref={ref}
        style={{ '--slot-height': `${box}rem`, height: rows * pitch - ROW_REM.gap * rem } as CSSProperties}
      >
        <div className="ruler" id="ruler" aria-hidden="true">
          {Array.from({ length: rows }, (_, row) => {
            const first = row * barsPerRow,
              last = Math.min(bars, (row + 1) * barsPerRow);
            if (first >= last) return null;
            return (
              <RulerRow
                key={row}
                first={first}
                last={last}
                n={n}
                row={row}
                pitch={pitch}
                rem={rem}
                top={top(row)}
                xOf={xOf}
              />
            );
          })}
        </div>
        <ol
          className="timeline"
          id="timeline"
          aria-label={tr('Chords of the progression, in order')}
          aria-describedby="laneHelp laneNote"
          onDragEnd={() => setDropKey(null)}
        >
          {items.flatMap(({ rest, chord }) => [rest, chord])}
          <li className="lane-item">
            <div
              className={`slot add${dropKey === 'add' ? ' drop' : ''}`}
              data-add="1"
              style={{ left: addX, top: top(addRow) }}
              {...dropHandlers({}, 'add')}
            >
              <span aria-hidden="true">+</span>
              {tr(addLabel(state.prog.length))}
            </div>
          </li>
        </ol>
      </div>
      <p className="visually-hidden" id="laneNote">
        {labels.laneNote(beat)}
      </p>
    </>
  );
}

function RulerRow({
  first,
  last,
  n,
  row,
  pitch,
  rem,
  top,
  xOf,
}: {
  first: number;
  last: number;
  n: number;
  row: number;
  pitch: number;
  rem: number;
  top: number;
  xOf: (beat: number, row: number) => number;
}) {
  return (
    <>
      <span className="ruler-line" style={{ top: top - 8, width: xOf(last * n, row) }} />
      {Array.from({ length: (last - first) * n }, (_, i) => {
        const left = xOf(first * n + i, row);
        return i % n ? (
          <span key={i} className="beat-mark" style={{ left, top: top - 8 - 0.45 * rem }} />
        ) : (
          <span key={i} className="bar-mark" style={{ left, top: row * pitch }}>
            {first + i / n + 1}
          </span>
        );
      })}
      <span className="bar-mark" style={{ left: xOf(last * n, row), top: row * pitch }} />
    </>
  );
}
