import { useMemo } from 'react';
import type { PlayedCircle } from './Charts';
import { useText } from './i18n';
import { useLab } from './lab';
import { FUNC, sciName, tagText, timeLabels, toneName } from './labels';
import * as Theory from './theory';
import type { ResolvedChord } from './theory';

export function CircleStatus({ played }: { played: PlayedCircle | null }) {
  const { tr, keyName } = useText();
  if (!played) return null;
  return tr(played.change ? 'Played {key}: {notes}. The key is now {key}.' : 'Played {key}: {notes}.', {
    key: keyName(played.name, played.mode),
    notes: played.notes.join(', '),
  });
}

function rootMotion(chords: ResolvedChord[]) {
  const counts = { fall5: 0, rise5: 0, step: 0, third: 0, same: 0 };
  for (let i = 1; i < chords.length; i++) {
    const d = Theory.mod(chords[i].rootPc - chords[i - 1].rootPc);
    if (d === 5) counts.fall5++;
    else if (d === 7) counts.rise5++;
    else if (d === 0) counts.same++;
    else if ([1, 2, 10, 11].includes(d)) counts.step++;
    else counts.third++;
  }
  return counts;
}

export function CircleStats() {
  const { state, data } = useLab();
  const { tr, rich } = useText();
  const help = tr(
    state.circleClick === 'key'
      ? 'Click any wedge to hear its chord and move the key there.'
      : 'Click any wedge to hear its chord. The key stays where it is.',
  );
  if (data.chords.length < 2)
    return (
      <p>
        {tr('Add a few chords to see their roots drawn on the circle.')} {help}
      </p>
    );
  const m = rootMotion(data.chords);
  const metrics: [number, string, string][] = [
    [m.fall5, '{n} falling fifth', '{n} falling fifths'],
    [m.rise5, '{n} rising fifth', '{n} rising fifths'],
    [m.step, '{n} step', '{n} steps'],
    [m.third, '{n} third or tritone', '{n} thirds or tritones'],
    [m.same, '{n} repeat', '{n} repeats'],
  ];
  return (
    <>
      <div className="stat-row">
        {metrics
          .filter(([n]) => n > 0)
          .map(([n, one, many]) => (
            <span key={one}>{rich(n === 1 ? one : many, { n: <strong>{n}</strong> })}</span>
          ))}
      </div>
      <p>
        {tr('Falling fifths (like V→I) move counter-clockwise and give the strongest sense of arrival.')} {help}
      </p>
    </>
  );
}

export function VoiceTableRows() {
  const { state, data } = useLab();
  const { tr } = useText();
  const { posText } = timeLabels(tr, data.meter.beats.length);
  return data.chords.map((chord, i) => {
    const v = data.voicings[i],
      span = data.spans[i];
    const note = (midi: number) => sciName(toneName(chord, midi), midi);
    const pairs = i > 0 ? Theory.links(data.voicings[i - 1].upper, v.upper) : null;
    return (
      <tr key={state.prog[i].uid}>
        <td>{i + 1}</td>
        <td>
          {chord.text}, {chord.name}
        </td>
        <td>
          {tr(FUNC[chord.func].name)}
          {chord.def.tag && `, ${tagText(tr, chord.def)}`}
        </td>
        <td className="num">{span.restBeats || '—'}</td>
        <td>{posText(span.startBeat, true)}</td>
        <td className="num">{span.beats}</td>
        <td className="num">{chord.tension}</td>
        <td className="notes-cell">{note(v.bass)}</td>
        <td className="notes-cell">{v.upper.map(note).join(', ')}</td>
        <td className="num">{pairs ? pairs.reduce((s, [a, b]) => s + Math.abs(a - b), 0) : '—'}</td>
        <td className="num">{pairs ? pairs.filter(([a, b]) => a === b).length : '—'}</td>
      </tr>
    );
  });
}

export function VoiceStats() {
  const {
    state,
    data: { chords },
  } = useLab();
  const { tr, rich } = useText();
  const smooth = useMemo(() => Theory.motionStats(Theory.voice(chords, 'smooth')), [chords]);
  const block = useMemo(() => Theory.motionStats(Theory.voice(chords, 'block')), [chords]);
  if (chords.length < 2)
    return <p className="stat-row">{tr('Add at least two chords to see how the voices move.')}</p>;
  const current = state.voicing === 'smooth' ? smooth : block;
  const other = state.voicing === 'smooth' ? block : smooth;
  return (
    <div className="stat-row">
      <span>{rich('{n} semitones of upper-voice motion', { n: <strong>{current.total}</strong> })}</span>
      <span>{rich('{n} common tones held', { n: <strong>{current.held}</strong> })}</span>
      <span>{rich('{n} leaps', { n: <strong>{current.leaps}</strong> })}</span>
      <span>
        {tr('{voicing} voicing: {total} semitones, {held} held', {
          voicing: tr(state.voicing === 'smooth' ? 'Block' : 'Smooth'),
          total: other.total,
          held: other.held,
        })}
      </span>
    </div>
  );
}
