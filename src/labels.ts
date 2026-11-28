import type { useText } from './i18n';
import { MAX_CHORDS } from './lab';
import * as Theory from './theory';
import type { ChordDef, Key, ResolvedChord } from './theory';

export const FUNC = {
  T: { name: 'Tonic', say: 'Home. It sounds stable and finished.' },
  S: { name: 'Predominant', say: 'Moves away from home and sets up the dominant.' },
  D: { name: 'Dominant', say: 'Builds tension that wants to resolve to the tonic.' },
};
export const ROLE = { R: 'root', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th', 7: '7th', 9: '9th' };
const SHORT: Record<string, string> = {
  Tonic: 'Ton',
  Predominant: 'Pre',
  Dominant: 'Dom',
  borrowed: 'Bor',
  'harmonic minor': 'Harm',
  'Dorian IV': 'Dor',
  Picardy: 'Pic',
  Neapolitan: 'Neap',
};
type Translate = ReturnType<typeof useText>['tr'];

export function tagText(tr: Translate, def: ChordDef, form?: 'title' | 'short') {
  const tag = def.tag || FUNC[def.func].name;
  if (form === 'short') return tr(SHORT[tag] || tag.replace(/^V of /, 'V/'));
  if (def.target) return tr('V of {target}', { target: def.target });
  const text = tr(tag);
  return form === 'title' ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function timeLabels(tr: Translate, n: number) {
  const plural = (count: number, one: string, many: string) => tr(count === 1 ? one : many, { n: count });
  const beatText = (beats: number) => plural(beats, '{n} beat', '{n} beats');
  const barText = (bars: number) => plural(bars, '{n} bar', '{n} bars');
  const posText = (beat: number, heading = false) =>
    tr(heading ? 'Bar {bar}, beat {beat}' : 'bar {bar}, beat {beat}', {
      bar: Math.floor(beat / n) + 1,
      beat: (beat % n) + 1,
    });
  const lenText = (beats: number) => {
    const bars = Math.floor(beats / n),
      extra = beats % n;
    return bars
      ? tr(extra ? '{beats}, {bars} and {extra}' : '{beats}, {bars}', {
          beats: beatText(beats),
          bars: barText(bars),
          extra: beatText(extra),
        })
      : beatText(beats);
  };
  return {
    beatText,
    barText,
    posText,
    lenText,
    count: (chords: number, beats: number) =>
      tr('{chords}, {length}', {
        chords: plural(chords, '{n} chord', '{n} chords'),
        length: beats % n ? beatText(beats) : barText(beats / n),
      }),
    laneNote: (beats: number) =>
      beats % n
        ? tr(
            'The chords fill {bars} and {beats} of {total} beats, so the last bar is played short when the progression loops.',
            {
              bars: barText(Math.floor(beats / n)),
              beats: beats % n,
              total: n,
            },
          )
        : '',
  };
}

export function describe(tr: Translate, chord: ResolvedChord, key: Key) {
  const def = chord.def;
  if (def.targetId) {
    const target = Theory.resolve({ id: def.targetId }, key);
    return tr('The V chord of {chord}. For a moment {chord} sounds like home, so this chord pulls toward it.', {
      chord: target.name,
    });
  }
  if (def.id === 'N')
    return tr('A major chord on the lowered 2nd degree. It works as a predominant and usually moves to V.');
  if (def.id === 'pI')
    return tr('A major tonic in a minor key, called a Picardy third. It brightens a final cadence.');
  if (def.id === 'dIV') return tr('Borrowed from {key} Dorian. The raised 6th makes iv major.', { key: key.name });
  if (def.src === 'harmonic') {
    const note = Theory.spell((key.letter + 6) % 7, key.pc + 11);
    return tr('Uses the raised 7th from harmonic minor ({note}), which pulls up by a half step to {key}.', {
      note,
      key: key.name,
    });
  }
  if (def.src === 'borrowed')
    return tr('Borrowed from {key} minor. The function stays the same and the color turns darker.', {
      key: key.name,
    });
  return tr(FUNC[chord.func].say);
}

export const addLabel = (count: number) =>
  count >= MAX_CHORDS ? '16 chords is the limit' : count ? 'Drop a chord here' : 'Add chords from below';

export const toneName = (chord: ResolvedChord, midi: number) =>
  chord.tones.find((tone) => tone.pc === midi % 12)?.name ?? '';
export function sciName(name: string, midi: number) {
  const natural = [0, 2, 4, 5, 7, 9, 11][Theory.LETTERS.indexOf(name[0])];
  let alter = Theory.mod(midi - natural);
  if (alter > 6) alter -= 12;
  return name + (Math.floor((midi - alter) / 12) - 1);
}
