import type { ReactNode } from 'react';
import { useText } from './i18n';
import { MAX_BARS, MAX_CHORDS, slotIndex, startBounds, useLab, useLabActions } from './lab';
import type { Apply } from './lab';
import { describe, FUNC, ROLE, tagText, timeLabels } from './labels';
import * as Theory from './theory';
import { beginDrag, focusAfterRender, Roman } from './ui';

const everyChord: [Apply, string][] = [
  ['triad', 'Triads'],
  ['seventh', 'Diatonic 7ths'],
  ['nine', 'Add 9ths'],
  ['sus', 'Sus4 on dominants'],
];
const STUCK =
  'A one-beat chord right after the chord before it has no room to move its start. Make it longer first.';

function ChipRow({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="insp-row">
      <span className="lbl" id={id}>
        {label}
      </span>
      <div className="presets" role="group" aria-labelledby={id}>
        {children}
      </div>
    </div>
  );
}

export function Inspector() {
  const lab = useLabActions();
  const { state, data } = useLab();
  const { tr, rich } = useText();
  const n = data.meter.beats.length;
  const { lenText, posText } = timeLabels(tr, n);
  const full = state.prog.length >= MAX_CHORDS;
  const all = (
    <ChipRow id="lbl-all" label={tr('Every chord')}>
      {everyChord.map(([k, label]) => (
        <button
          key={k}
          type="button"
          className="chip"
          data-all={k}
          data-focus={`all-${k}`}
          onClick={() => lab.applyAll(k)}
        >
          {tr(label)}
        </button>
      ))}
    </ChipRow>
  );
  const ri = slotIndex(state.prog, state.selectedRest);
  if (ri >= 0 && data.spans[ri].restBeats) {
    const span = data.spans[ri],
      restUid = state.prog[ri].uid;
    return (
      <>
        <div className="insp-head rest-head">
          <div className="insp-rn">{tr('Rest')}</div>
          <div className="insp-meta">
            <div className="insp-name">
              {lenText(span.restBeats)}{' '}
              <span className="insp-bar">
                {tr('before chord {n}, starts {position}', { n: ri + 1, position: posText(span.restStart) })}
              </span>
            </div>
          </div>
        </div>
        <p className="insp-say">
          {tr('Nothing plays here; the beat keeps counting.')}{' '}
          {tr(
            full
              ? 'The progression already has 16 chords, the most it can hold, so remove a chord before filling this rest.'
              : 'Click a chord in the palette below to fill the rest exactly, or drag one onto it.',
          )}{' '}
          {tr('Removing the rest closes the gap, and the chords after it move earlier.')}
        </p>
        <ChipRow id="lbl-rest" label={tr('Rest')}>
          <button
            type="button"
            className="chip"
            data-act="rest-del"
            data-focus="act-rest-del"
            onClick={() => {
              lab.removeRest(restUid);
              focusAfterRender(`slot-${restUid}`);
            }}
          >
            {tr('Remove rest')}
          </button>
          <button
            type="button"
            className="chip"
            data-act="rest-chord"
            data-focus="act-rest-chord"
            onClick={() => {
              lab.selectChord(restUid);
              focusAfterRender(`slot-${restUid}`);
            }}
          >
            {tr('Select chord {n}', { n: ri + 1 })}
          </button>
        </ChipRow>
        {all}
      </>
    );
  }
  const i = slotIndex(state.prog, state.selected);
  if (i < 0)
    return (
      <>
        <p className="insp-empty">
          {tr('Select a chord in your progression to change its length, color and inversion.')}
        </p>
        {all}
      </>
    );

  const chord = data.chords[i],
    inst = state.prog[i],
    span = data.spans[i];
  const { uid } = inst;
  const { lo, hi } = startBounds(span, n);
  const position = posText(span.startBeat);
  const startValue = span.restBeats
    ? tr('{position} after a {n}-beat rest', { position, n: span.restBeats })
    : position;
  return (
    <>
      <div className={`insp-head fn-${chord.color}`}>
        <div className="insp-rn">
          <Roman num={chord.num} />
        </div>
        <div className="insp-meta">
          <div className="insp-name">
            {chord.name}{' '}
            <span className="insp-bar">{tr('chord {n}, starts {position}', { n: i + 1, position })}</span>
          </div>
          <div className="insp-tags">
            <span className="fn-pill">
              <span className="akey" aria-hidden="true" />
              {tr(FUNC[chord.func].name)}
            </span>
            {chord.def.tag && <span>{tagText(tr, chord.def, 'title')}</span>}
            <span>{tr('Tension {value}', { value: chord.tension })}</span>
          </div>
        </div>
      </div>
      <p className="insp-say">{describe(tr, chord, data.key)}</p>
      <ul className="insp-notes" aria-label={tr('Chord tones')}>
        {chord.tones.map((tone) => (
          <li key={tone.role}>
            <small>{tr(ROLE[tone.role])}</small>
            {tone.name}
          </li>
        ))}
      </ul>
      <div className="insp-row">
        <label className="lbl" htmlFor="inspChord">
          {tr('Chord')}
        </label>
        <div>
          <select
            id="inspChord"
            data-focus="inspChord"
            value={inst.id}
            onChange={(e) => lab.editChord(uid, { id: e.currentTarget.value, ext: 'triad', inv: 0 })}
          >
            {Theory.DEFS[state.mode].map((def) => {
              const option = Theory.resolve({ id: def.id }, data.key);
              return (
                <option key={def.id} value={def.id}>
                  {option.text}, {option.name}
                </option>
              );
            })}
          </select>
        </div>
      </div>
      <div className="insp-row">
        <label className="lbl" htmlFor="inspLen">
          {tr('Length')}
        </label>
        <div className="control">
          <div className="control-head">
            <span className="control-sub">
              {tr('1 beat to {bars} bars of {meter}', { bars: MAX_BARS, meter: data.meter.id })}
            </span>
            <output id="inspLenOut" htmlFor="inspLen" aria-live="off">
              {lenText(span.beats)}
            </output>
          </div>
          <input
            type="range"
            id="inspLen"
            data-focus="inspLen"
            min={1}
            max={MAX_BARS * n}
            step={1}
            value={span.beats}
            aria-valuetext={lenText(span.beats)}
            aria-describedby="inspLen-sub"
            onChange={(e) => lab.setTimingControl(uid, +e.currentTarget.value, 'length')}
          />
          <p className="control-sub" id="inspLen-sub">
            {tr(
              "Snaps to each beat. The chords after this one move to make room. Dragging the chord's right edge does the same.",
            )}
          </p>
        </div>
      </div>
      <div className="insp-row">
        <label className="lbl" htmlFor="inspStart">
          {tr('Starts')}
        </label>
        <div className="control">
          <div className="control-head">
            <span className="control-sub" id="inspStartRest">
              {span.restBeats
                ? tr('After a {n}-beat rest', { n: span.restBeats })
                : tr('Right after the chord before')}
            </span>
            <output id="inspStartOut" htmlFor="inspStart" aria-live="off">
              {position}
            </output>
          </div>
          <input
            type="range"
            id="inspStart"
            data-focus="inspStart"
            min={lo}
            max={hi}
            step={1}
            value={span.startBeat}
            aria-valuetext={startValue}
            aria-describedby="inspStart-sub"
            disabled={lo === hi}
            title={lo === hi ? tr(STUCK) : undefined}
            onChange={(e) => lab.setTimingControl(uid, +e.currentTarget.value, 'start')}
          />
          <p className="control-sub" id="inspStart-sub">
            {tr(
              "Moves only this chord's start; its end and every other chord stay put. Starting later leaves a rest, which plays silence and can take another chord. Dragging the chord's left edge does the same.",
            )}
          </p>
        </div>
      </div>
      <ChipRow id="lbl-color" label={tr('Color')}>
        {Theory.extOptions(chord.def).map((ext) => (
          <button
            type="button"
            key={ext}
            className="chip mono"
            data-ext={ext}
            data-focus={`ext-${ext}`}
            aria-pressed={chord.ext === ext}
            onClick={() => lab.editChord(uid, { ext })}
          >
            {chord.tones[0].name + Theory.suffix(chord.def, ext)}
          </button>
        ))}
      </ChipRow>
      <ChipRow id="lbl-inv" label={tr('Inversion')}>
        {Array.from({ length: Theory.invCount(chord.ext) }, (_, inv) => (
          <button
            type="button"
            key={inv}
            className="chip"
            data-inv={inv}
            data-focus={`inv-${inv}`}
            aria-pressed={chord.inv === inv}
            onClick={() => lab.editChord(uid, { inv })}
          >
            {rich('{inversion}, {note} in bass', {
              inversion: tr(['Root', 'First inversion', 'Second inversion', 'Third inversion'][inv]),
              note: <em>{chord.tones[inv].name}</em>,
            })}
          </button>
        ))}
      </ChipRow>
      <ChipRow id="lbl-bar" label={tr('Arrange')}>
        <button
          type="button"
          className="chip"
          data-act="left"
          data-focus="act-left"
          disabled={i === 0}
          title={i === 0 ? tr('Already the first chord') : undefined}
          onClick={() => lab.moveChord(uid, i - 1)}
        >
          {tr('Move left')}
        </button>
        <button
          type="button"
          className="chip"
          data-act="right"
          data-focus="act-right"
          disabled={i === state.prog.length - 1}
          title={i === state.prog.length - 1 ? tr('Already the last chord') : undefined}
          onClick={() => lab.moveChord(uid, i + 1)}
        >
          {tr('Move right')}
        </button>
        <button
          type="button"
          className="chip"
          data-act="dup"
          data-focus="act-dup"
          disabled={full}
          title={full ? tr('16 chords is the limit') : undefined}
          onClick={() => lab.duplicate(uid)}
        >
          {tr('Duplicate')}
        </button>
        <button
          type="button"
          className="chip"
          data-act="del"
          data-focus="act-del"
          onClick={() => {
            const next = lab.removeChord(uid);
            focusAfterRender(next ? `slot-${next}` : 'pal-d0');
          }}
        >
          {tr('Remove')}
        </button>
      </ChipRow>
      {all}
    </>
  );
}

export function PaletteChords({ diatonic = false }: { diatonic?: boolean }) {
  const lab = useLabActions();
  const { state, data } = useLab();
  const { tr } = useText();
  const likely = data.chords.at(-1)?.def.next ?? [];
  return Theory.DEFS[state.mode]
    .filter((def) => (def.src === 'diatonic') === diatonic)
    .map((def) => {
      const c = Theory.resolve({ id: def.id }, data.key);
      return (
        <button
          type="button"
          key={def.id}
          className={`pal-chord fn-${c.color}`}
          data-id={def.id}
          data-focus={`pal-${def.id}`}
          draggable
          onDragStart={(e) => beginDrag(e, { id: def.id })}
          onClick={() => {
            const next = lab.addChord(def.id);
            if (next) focusAfterRender(`slot-${next}`);
          }}
        >
          <span className="pal-rn">
            <Roman num={c.num} />
          </span>
          <span className="pal-name">{c.name}</span>
          <span className="pal-tag">{tagText(tr, def)}</span>
          {likely.includes(def.id) && <span className="pal-next">{tr('often next')}</span>}
        </button>
      );
    });
}

export function PaletteHint() {
  const { state, data } = useLab();
  const { tr } = useText();
  const i = slotIndex(state.prog, state.selectedRest);
  const last = data.chords.at(-1);
  return i >= 0
    ? tr('Click a chord to fill the {beats}-beat rest before chord {n}.', {
        beats: data.spans[i].restBeats,
        n: i + 1,
      })
    : last
      ? tr(
          'Click a chord to add it to the end, or drag it onto a chord in the progression to replace it, or onto a rest to fill it. "Often next" marks chords that commonly follow {chord}.',
          { chord: last.text },
        )
      : tr('Click a chord to add it to the progression.');
}
