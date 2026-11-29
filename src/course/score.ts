import type { ScoreNote } from '../audio';

export type Text = readonly [english: string, chinese: string];
export type Frame = { label: string; pitches: number[]; beats: number; bass?: number };
export type Clip = {
  frames: Frame[];
  tempo?: number;
  tonic?: number;
  groups?: number[];
  melody?: ScoreNote[];
  arpeggio?: boolean;
  voiceLinks?: [number, number][][];
};

const letters: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const sharpNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const flatNames = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const intervals: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], '°': [0, 3, 6],
  maj7: [0, 4, 7, 11], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10],
  'm7♭5': [0, 3, 6, 10], dim7: [0, 3, 6, 9],
  sus4: [0, 5, 7], add9: [0, 4, 7, 14],
};

export const label = (english: string, chinese = english): Text => [english, chinese];

export function pitchName(midi: number, flat = false) {
  return `${(flat ? flatNames : sharpNames)[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

function pc(letter: string, accidental: string) {
  return letters[letter] + (accidental === '#' || accidental === '♯' ? 1 : accidental ? -1 : 0);
}

export function midi(name: string) {
  const match = /^([A-G])([#b♯♭]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Invalid pitch ${name}`);
  return 12 * (Number(match[3]) + 1) + pc(match[1], match[2]);
}

export function chordPitches(symbol: string) {
  const match = /^([A-G])([#b♯♭]?)([^/]*)(?:\/([A-G])([#b♯♭]?))?$/.exec(symbol);
  if (!match || !intervals[match[3]]) throw new Error(`Invalid chord ${symbol}`);
  const root = pc(match[1], match[2]);
  const low = match[4] ? pc(match[4], match[5]) : root;
  const bass = 43 + ((low - 7 + 12) % 12);
  const start = root < 7 ? 60 + root : 48 + root;
  return { pitches: intervals[match[3]].map((offset) => start + offset), bass };
}

export const tones = (notes: string, beats = 0.75): Clip => ({
  frames: notes.split(' ').map((note) => ({ label: note, pitches: note === '–' ? [] : [midi(note)], beats })),
});

export const voiced = (...notes: string[]): Clip => ({
  frames: notes.map((group) => ({ label: group.replaceAll(' ', ' · '), pitches: group.split(' ').map(midi), beats: 1.5 })),
});

export function chords(symbols: string, lengths?: number[]): Clip {
  return { frames: symbols.split(' ').map((symbol, index) => ({
    label: symbol, beats: lengths?.[index] ?? 1.4,
    ...(symbol === '–' ? { pitches: [] } : chordPitches(symbol)),
  })) };
}

export function overMelody(clip: Clip, bars: string[], lengths: number[] = [1, 1, 2]): Clip {
  let at = 0;
  const melody = bars.flatMap((bar) => bar.split(' ').flatMap((pitch, index): ScoreNote[] => {
    const beats = lengths[index];
    const start = at;
    at += beats;
    return pitch === '–' ? [] : [{ midi: midi(pitch), at: start, beats, part: 'melody' }];
  }));
  return { ...clip, melody };
}

export function meter(groups: number[]): Clip {
  const beats = groups.reduce((sum, group) => sum + group, 0);
  const accents = new Set(groups.map((_, index) => groups.slice(0, index).reduce((sum, length) => sum + length, 0)));
  return { groups, tempo: 102, frames: Array.from({ length: beats * 2 }, (_, index) => {
    const pulse = index % beats;
    return { label: String(pulse + 1), pitches: [pulse === 0 ? 72 : accents.has(pulse) ? 67 : 60], beats: 0.5 };
  }) };
}

export function scoreFor(clip: Clip) {
  const notes: ScoreNote[] = [...(clip.melody ?? [])];
  const marks: number[] = [];
  let beats = 0;
  clip.frames.forEach((frame, index) => {
    marks.push(beats);
    if (frame.bass !== undefined) notes.push({ midi: frame.bass, at: beats, beats: frame.beats, part: 'bass' });
    const strength = clip.groups ? (index % (clip.frames.length / 2) === 0 ? 1 : 0.68) : 1;
    if (clip.arpeggio) {
      for (let i = 0; i < frame.beats * 2 && frame.pitches.length > 0; i++) notes.push({
        midi: frame.pitches[i % frame.pitches.length], at: beats + i / 2, beats: 0.45, strength,
      });
    } else frame.pitches.forEach((pitch) => notes.push({ midi: pitch, at: beats, beats: clip.groups ? 0.22 : frame.beats, strength }));
    beats += frame.beats;
  });
  return { notes, marks, beats, tempo: clip.tempo ?? 110 };
}
