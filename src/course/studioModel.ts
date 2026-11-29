import type { ScoreNote } from '../audio';
import { chordPitches, midi, pitchName } from './score';

export type Pattern = 'sustain' | 'broken' | 'bass';
type Arrangement = { chords: string[]; pattern: Pattern; changeAt: number };
export interface Project {
  melody: string[][];
  a: Arrangement;
  b: Arrangement;
  evidence: number | null;
  explanation: string;
}

const melody = [
  ['G4', 'A4', 'B4', '↔'], ['B4', 'G4', 'E4', '↔'],
  ['A4', 'C5', 'E5', '↔'], ['F♯4', 'A4', 'D5', '↔'],
  ['G4', 'D5', 'B4', '↔'], ['G4', 'E4', 'C5', '↔'],
  ['A4', 'C5', 'F♯4', '↔'], ['B4', 'G4', 'B4', '↔'],
];

export const palette = ['G', 'G/B', 'G/D', 'Am', 'Am/C', 'Bm', 'C', 'C/E', 'D', 'D/F♯', 'D7', 'Em', 'Em/B', 'Em/G', 'F♯dim'];

export function freshProject(kind: 'arrange' | 'draft' | 'final', previous?: Project): Project {
  const arranged = kind === 'arrange';
  const tune = melody.slice(0, arranged ? 4 : 8).map((bar) => [...bar]);
  const chords = arranged ? ['G', 'Em', 'Am', 'D'] : ['G', '', '', 'D', 'G', '', 'D7', 'G'];
  const a: Arrangement = { chords, pattern: 'sustain', changeAt: 0 };
  return {
    melody: previous ? previous.melody.map((bar) => [...bar]) : tune,
    a: previous ? { ...previous.a, chords: [...previous.a.chords] } : a,
    b: { ...(previous?.a ?? a), chords: [...(previous?.a.chords ?? chords)] },
    evidence: null,
    explanation: '',
  };
}

export const noteOptions = Array.from({ length: 25 }, (_, i) => pitchName(60 + i));

export function chordStarts(arrangement: Arrangement) {
  return arrangement.chords.map((_, i) => i * 4 - (i === 2 ? arrangement.changeAt : 0));
}

export function harmonyScore(project: Project, side: 'a' | 'b', solo: 'all' | 'melody' | 'bass', loop: boolean) {
  const notes: ScoreNote[] = [];
  const { chords, pattern } = project[side];
  const beats = project.melody.length * 4;
  if (solo !== 'bass') {
    let held: ScoreNote | null = null;
    project.melody.flat().forEach((name, at) => {
      if (name === '↔') {
        if (held) held.beats += 1;
        return;
      }
      if (name === '–') { held = null; return; }
      held = { midi: midi(name), at, beats: 1, part: 'melody' };
      notes.push(held);
    });
  }
  if (solo !== 'melody') {
    const starts = chordStarts(project[side]);
    chords.forEach((symbol, index) => {
      if (!symbol) return;
      const chord = chordPitches(symbol);
      const at = starts[index];
      const length = (starts[index + 1] ?? beats) - at;
      notes.push({ midi: chord.bass, at, beats: length, part: 'bass', strength: 0.75 });
      if (solo === 'bass') return;
      if (pattern === 'broken') {
        for (let i = 0; i < length * 2; i++) notes.push({
          midi: chord.pitches[i % chord.pitches.length], at: at + i / 2, beats: 0.48, part: 'chord',
        });
      } else if (pattern === 'bass') {
        for (let i = 1; i < length; i += 2) chord.pitches.forEach((pitch) => notes.push({
          midi: pitch, at: at + i, beats: 0.65, part: 'chord',
        }));
      } else chord.pitches.forEach((pitch) => notes.push({ midi: pitch, at, beats: length, part: 'chord' }));
    });
  }
  return { notes, beats, tempo: 96, loop, marks: Array.from({ length: beats }, (_, i) => i) };
}

const root = (symbol: string) => symbol.split('/')[0];
const dominant = (symbol: string) => ['D', 'D7'].includes(root(symbol));

export function studioRules(project: Project, kind: 'arrange' | 'draft' | 'final') {
  const rules: { label: readonly [string, string]; ok: boolean }[] = [];
  const add = (english: string, chinese: string, ok: boolean) => rules.push({ label: [english, chinese], ok });
  const a = project.a.chords;
  const b = project.b.chords;
  const audible = project.melody.flat().some((note) => note !== '–' && note !== '↔');
  if (kind === 'arrange') {
    add('Use two different accompaniment patterns.', '选两种不同的伴奏型。', project.a.pattern !== project.b.pattern);
    add('Move the third chord earlier in version B.', '把 B 版的第三个和弦提前。', project.b.changeAt > 0);
    return rules;
  }

  add('Give every bar a chord and include some melody notes.', '每小节都放一个和弦，旋律至少有一个起音。', a.every(Boolean) && audible);
  add('Stop on D or D7 at the end of the first phrase.', '第一句停在 D 或 D7。', dominant(a[3]));
  if (kind === 'draft') {
    add('Use D or D7 to lead into G at the end.', '用 D 或 D7 领到最后的 G。', dominant(a[6]) && root(a[7]) === 'G');
    return rules;
  }
  add('End A on G after D or D7.', 'A 版用 D 或 D7 接到 G 收尾。', dominant(a[6]) && root(a[7]) === 'G');
  add('In B, end on Em after D or D7, or stop on D.', 'B 版用 D 或 D7 接到 Em，或停在 D。',
    b.every(Boolean) && dominant(b[3]) && ((dominant(b[6]) && root(b[7]) === 'Em') || dominant(b[7])));
  add('Use at least one inversion and label a bar that changes.', '至少用一次转位，并标出一个有变化的小节。',
    [...a, ...b].some((chord) => chord.includes('/')) && project.evidence !== null && a[project.evidence] !== b[project.evidence]);

  let previous: string | undefined;
  const strongNotes = project.melody.map((bar) => bar.flatMap((note, index) => {
    if (note === '–') previous = undefined;
    else if (note !== '↔') previous = note;
    return index % 2 === 0 && previous ? [midi(previous) % 12] : [];
  }));
  const supports = (symbols: string[]) => {
    const evidence = [0, 7];
    return evidence.every((bar) => {
      const symbol = symbols[bar];
      return symbol && strongNotes[bar].length > 0 &&
        strongNotes[bar].every((note) => chordPitches(symbol).pitches.some((pitch) => pitch % 12 === note));
    });
  };
  add('Support the strong melody notes in bars 1 and 8 in both versions.', '两版的第 1 和第 8 小节都要支撑强拍旋律音。', Boolean(supports(a) && supports(b)));
  add('Write a short note about how you would use the two versions.', '写一句话说明这两个版本分别适合怎么用。', project.explanation.trim().length > 0);
  return rules;
}
