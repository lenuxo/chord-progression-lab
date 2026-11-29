import { createContext, useContext, useSyncExternalStore } from 'react';
import { PATTERNS, Sound } from './audio';
import type { Pattern, Song } from './audio';
import { CADENCES, METERS, PRESETS, barPulses, beatPulse, meterById, toInsts } from './data';
import type { ChordTuple } from './data';
import * as Theory from './theory';
import type { ChordInput, ChordInstance, Extension, Mode, VoicingStyle } from './theory';

export const MAX_BARS = 4;
export const MAX_CHORDS = 16;
export const TABS = ['library', 'cadences', 'quiz'] as const;
export type Tab = (typeof TABS)[number];
export type Apply = 'triad' | 'seventh' | 'nine' | 'sus';
export type ItemRef = `${'p' | 'c'}-${number}`;
export type DragItem = { id: string } | { uid: number };
type Slot = ChordInstance & { uid: number };
type CircleClick = 'play' | 'key';

interface Settings {
  tonic: number;
  mode: Mode;
  prog: Slot[];
  tempo: number;
  meter: string;
  pattern: Pattern;
  volume: number;
  voicing: VoicingStyle;
  loop: boolean;
  tab: Tab;
  bassLevel: number;
  bassOctave: boolean;
  circleClick: CircleClick;
  circlePath: boolean;
}
interface Playback {
  selected: number | null;
  selectedRest: number | null;
  current: number;
  currentRest: number | null;
  pulse: number;
  playing: boolean;
  preview: ItemRef | null;
}
type State = Settings & Playback;
export interface Span {
  restStart: number;
  restBeats: number;
  startBeat: number;
  beats: number;
  start: number;
  end: number;
}
export interface Timing {
  beats: number[];
  rests: number[];
}

const STORE = 'chord-progression-lab-settings';
const OLD_STORE = 'progression-lab-v1';
const extensions: Extension[] = ['triad', 'maj7', 'b7', 'dim7', 'six', 'add9', 'nine', 'sus2', 'sus4'];
let uid = 0;
const withUid = (inst: ChordInstance): Slot => ({ ...inst, uid: ++uid });
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function defaultSettings(): Settings {
  return {
    tonic: 0,
    mode: 'major',
    prog: toInsts(PRESETS[0].prog).map(withUid),
    tempo: 92,
    meter: '4/4',
    pattern: 'sustain',
    volume: 80,
    voicing: 'smooth',
    loop: true,
    tab: 'library',
    bassLevel: 100,
    bassOctave: false,
    circleClick: 'play',
    circlePath: true,
  };
}

function restore(): Settings {
  const defaults = defaultSettings();
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORE) || localStorage.getItem(OLD_STORE) || 'null');
    if (!stored || typeof stored !== 'object') return defaults;
    const s = stored as Record<string, unknown>;
    const num = (v: unknown, lo: number, hi: number, d: number) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
    const oneOf = <T extends string>(v: unknown, choices: readonly T[], fallback: T) =>
      choices.find((choice) => choice === v) ?? fallback;
    const waltz = s.style === 'waltz';
    const mode = s.mode === 'minor' ? 'minor' : 'major';
    const tuples: ChordTuple[] | undefined = Array.isArray(s.prog)
      ? s.prog
          .flatMap((item: unknown): ChordTuple[] => {
            if (!Array.isArray(item)) return [];
            const [id, ext, inv, len, rest] = item;
            if (typeof id !== 'string' || !Object.hasOwn(Theory.BY_ID[mode], id)) return [];
            return [
              [
                id,
                oneOf(ext, extensions, 'triad'),
                Math.trunc(num(inv, 0, 3, 0)),
                typeof len === 'number' && Number.isFinite(len) && len > 0 ? Math.min(MAX_BARS, len) : 1,
                num(rest, 0, MAX_BARS, 0),
              ],
            ];
          })
          .slice(0, MAX_CHORDS)
      : undefined;
    return {
      tonic: Math.trunc(num(s.tonic, 0, 11, 0)),
      mode,
      prog: tuples ? toInsts(tuples).map(withUid) : defaults.prog,
      tempo: num(s.tempo, 40, 180, 92),
      meter: oneOf(
        s.meter,
        METERS.map((m) => m.id),
        waltz ? '3/4' : '4/4',
      ),
      pattern: oneOf(s.pattern, PATTERNS, waltz ? 'oompah' : oneOf(s.style, PATTERNS, 'sustain')),
      volume: num(s.volume, 0, 100, 80),
      voicing: s.voicing === 'block' ? 'block' : 'smooth',
      loop: s.loop !== false,
      tab: oneOf(s.tab, TABS, 'library'),
      bassLevel: num(s.bassLevel, 0, 200, 100),
      bassOctave: !!s.bassOctave,
      circleClick: s.circleMode === 'key' ? 'key' : 'play',
      circlePath: s.circlePath !== false,
    };
  } catch {
    return defaults;
  }
}

function save(settings: Settings) {
  const {
    tonic,
    mode,
    tempo,
    meter,
    pattern,
    volume,
    voicing,
    loop,
    tab,
    bassLevel,
    bassOctave,
    circleClick,
    circlePath,
    prog,
  } = settings;
  try {
    localStorage.setItem(
      STORE,
      JSON.stringify({
        tonic,
        mode,
        tempo,
        meter,
        pattern,
        volume,
        voicing,
        loop,
        tab,
        bassLevel,
        bassOctave,
        circleMode: circleClick,
        circlePath,
        prog: prog.map(({ id, ext, inv, len, rest }) => [id, ext, inv, len, rest]),
      }),
    );
  } catch {
    /* Storage can be disabled. */
  }
}

function compute(state: Settings) {
  const key = Theory.makeKey(state.tonic, state.mode);
  const chords = state.prog.map((inst) => Theory.resolve(inst, key));
  const voicings = Theory.voice(chords, state.voicing);
  const meter = meterById(state.meter),
    n = meter.beats.length;
  // Round cumulative boundaries so changing meter retains the total bar length where possible.
  let acc = 0,
    beat = 0;
  const spans: Span[] = state.prog.map((inst) => {
    acc += Math.min(MAX_BARS, Math.max(0, inst.rest));
    const start = Math.min(beat + MAX_BARS * n, Math.max(beat, Math.round(acc * n)));
    acc += Math.min(MAX_BARS, inst.len);
    const end = Math.min(start + MAX_BARS * n, Math.max(start + 1, Math.round(acc * n)));
    const span = {
      restStart: beat,
      restBeats: start - beat,
      startBeat: start,
      beats: end - start,
      start: beatPulse(meter, start),
      end: beatPulse(meter, end),
    };
    beat = end;
    return span;
  });
  const gaps = spans.flatMap((s, before) =>
    s.restBeats ? [{ before, start: beatPulse(meter, s.restStart), end: s.start }] : [],
  );
  const song: Song = { voicings, spans, gaps, total: beatPulse(meter, beat) };
  return { key, chords, voicings, meter, spans, totalBeats: beat, song };
}
export type Derived = ReturnType<typeof compute>;
interface Snapshot {
  state: State;
  data: Derived;
}

export function slotIndex(prog: Slot[], uid: number | null) {
  return prog.findIndex((inst) => inst.uid === uid);
}
export function focusedChord({ state }: Snapshot) {
  if (state.playing && state.current >= 0) return state.current;
  const i = slotIndex(state.prog, state.selected);
  return i >= 0 ? i : state.prog.length ? 0 : -1;
}
export function shownTiming(spans: Span[]): Timing {
  return { beats: spans.map((s) => s.beats), rests: spans.map((s) => s.restBeats) };
}
export function startBounds(span: Span, beatsPerBar: number) {
  const end = span.startBeat + span.beats,
    max = MAX_BARS * beatsPerBar;
  return { lo: Math.max(span.restStart, end - max), hi: Math.min(end - 1, span.restStart + max) };
}
const itemFor = (ref: ItemRef) => {
  const [kind, i] = ref.split('-');
  return (kind === 'p' ? PRESETS : CADENCES)[Number(i)];
};

function createLab(settings: Settings, persistSettings?: (settings: Settings) => void) {
  let state: State = {
    ...settings,
    selected: settings.prog[0]?.uid ?? null,
    selectedRest: null,
    current: -1,
    currentRest: null,
    pulse: -1,
    playing: false,
    preview: null,
  };
  let data = compute(state);
  let snapshot = { state, data };
  const listeners = new Set<() => void>();
  function applyAudioSettings() {
    Sound.setVolume(state.volume / 100);
    Sound.setBass(state.bassLevel / 100, state.bassOctave);
  }

  function commit(patch: Partial<State>, persist = false) {
    const previous = state;
    state = { ...state, ...patch };
    if (
      state.prog !== previous.prog ||
      state.tonic !== previous.tonic ||
      state.mode !== previous.mode ||
      state.meter !== previous.meter ||
      state.voicing !== previous.voicing
    )
      data = compute(state);
    if (persist) persistSettings?.(state);
    snapshot = { state, data };
    listeners.forEach((listener) => listener());
  }

  function configure(patch: Partial<Omit<Settings, 'prog' | 'tonic' | 'mode'>>) {
    if (patch.volume !== undefined) Sound.setVolume(patch.volume / 100);
    if (patch.bassLevel !== undefined || patch.bassOctave !== undefined) {
      Sound.setBass((patch.bassLevel ?? state.bassLevel) / 100, patch.bassOctave ?? state.bassOctave);
    }
    commit(patch, true);
  }

  function setKey(tonic: number, mode = state.mode) {
    const prog =
      mode === state.mode
        ? state.prog
        : state.prog.map((inst) => {
            const next = Theory.convert(inst, mode);
            const was = Theory.BY_ID[state.mode][inst.id];
            return was && inst.ext === Theory.natural7(was)
              ? { ...next, ext: Theory.natural7(Theory.BY_ID[mode][next.id]) }
              : next;
          });
    commit({ tonic: Theory.mod(tonic), mode, prog }, true);
  }

  const resetPlayback = () => commit({ playing: false, current: -1, currentRest: null, pulse: -1, preview: null });
  function stop() {
    Sound.stop();
    resetPlayback();
  }
  function play() {
    if (!state.prog.length) return;
    commit({ playing: true, preview: null, current: -1, currentRest: null });
    Sound.start({
      getSong: () => data.song,
      tempo: () => state.tempo,
      meter: () => data.meter,
      pattern: () => state.pattern,
      loop: () => state.loop,
      onChord: (i) =>
        commit({ current: i < 0 ? -1 : i, currentRest: i < 0 ? (state.prog[-1 - i]?.uid ?? null) : null }),
      onPulse: (pulse) => commit({ pulse }),
      onEnd: resetPlayback,
    });
  }

  function hear(ref: ItemRef) {
    if (state.preview === ref) {
      stop();
      return;
    }
    const item = itemFor(ref),
      key = Theory.makeKey(state.tonic, item.mode);
    const voicings = Theory.voice(
      toInsts(item.prog).map((inst) => Theory.resolve(inst, key)),
      state.voicing,
    );
    const bar = barPulses(data.meter);
    const song: Song = {
      voicings,
      spans: voicings.map((_, i) => ({ start: i * bar, end: (i + 1) * bar })),
      total: voicings.length * bar,
    };
    Sound.start({
      getSong: () => song,
      tempo: () => state.tempo,
      meter: () => data.meter,
      pattern: () => state.pattern,
      loop: false,
      onEnd: resetPlayback,
    });
    commit({ preview: ref, playing: false, current: -1, currentRest: null, pulse: -1 });
  }

  function load(insts: ChordInstance[], mode: Mode, tonic = state.tonic) {
    const prog = insts.map(withUid);
    commit({ prog, mode, tonic, selected: prog[0]?.uid ?? null, selectedRest: null }, true);
    return prog[0]?.uid;
  }
  function loadItem(ref: ItemRef) {
    const item = itemFor(ref);
    stop();
    return load(toInsts(item.prog), item.mode);
  }
  function clear() {
    if (state.playing) stop();
    commit({ prog: [], selected: null, selectedRest: null }, true);
  }
  function suggest() {
    const defs = Theory.BY_ID[state.mode];
    for (let tries = 0; tries < 60; tries++) {
      const seq = [pick(['d0', 'd0', 'd0', 'd5'])];
      while (seq.length < 4) seq.push(pick(defs[seq[seq.length - 1]].next));
      if (defs[seq[3]].next.includes(seq[0]) && new Set(seq).size >= 3) {
        const prog = toInsts(seq.map((id) => [id])).map(withUid);
        commit({ prog, selected: prog[0].uid, selectedRest: null }, true);
        return;
      }
    }
  }

  const indexOf = (uid: number | null) => slotIndex(state.prog, uid);
  const playIsolated = (inst: ChordInput) =>
    Sound.playChord(Theory.voice([Theory.resolve(inst, data.key)], 'smooth')[0]);
  function selectChord(uid: number, preview = true) {
    const i = indexOf(uid);
    if (i < 0) return;
    commit({ selected: uid, selectedRest: null });
    if (preview && !state.playing) Sound.playChord(data.voicings[i]);
  }
  function playColumn(i: number) {
    const inst = state.prog[i];
    if (!inst) return;
    Sound.playChord(data.voicings[i]);
    selectChord(inst.uid, false);
  }
  function selectRest(uid: number) {
    if (data.spans[indexOf(uid)]?.restBeats) commit({ selectedRest: uid, selected: null });
  }
  function withTiming(timing: Timing) {
    const n = data.meter.beats.length;
    return state.prog.map((inst, i) => ({ ...inst, len: timing.beats[i] / n, rest: timing.rests[i] / n }));
  }
  function setTiming(uid: number, timing: Timing) {
    if (timing.beats.length === state.prog.length && indexOf(uid) >= 0) {
      commit({ prog: withTiming(timing), selected: uid, selectedRest: null }, true);
    }
  }
  function setTimingControl(uid: number, value: number, field: 'length' | 'start') {
    const i = indexOf(uid);
    if (i < 0) return;
    const timing = shownTiming(data.spans),
      span = data.spans[i];
    if (field === 'length') timing.beats[i] = value;
    else {
      timing.beats[i] = span.startBeat + span.beats - value;
      timing.rests[i] = value - span.restStart;
    }
    setTiming(uid, timing);
  }

  function fillRest(uid: number, id: string) {
    const i = indexOf(uid),
      span = data.spans[i];
    if (!span?.restBeats || state.prog.length >= MAX_CHORDS) return;
    const prog = withTiming(shownTiming(data.spans));
    const inst = withUid({ id, ext: 'triad', inv: 0, len: prog[i].rest, rest: 0 });
    prog[i].rest = 0;
    prog.splice(i, 0, inst);
    commit({ prog, selected: inst.uid, selectedRest: null }, true);
    if (!state.playing) playIsolated(inst);
    return inst.uid;
  }
  function addChord(id: string) {
    if (state.selectedRest !== null) return fillRest(state.selectedRest, id);
    if (state.prog.length >= MAX_CHORDS) return;
    const inst = withUid({ id, ext: 'triad', inv: 0, len: 1, rest: 0 });
    commit({ prog: [...state.prog, inst], selected: inst.uid }, true);
    playIsolated(inst);
  }
  function removeRest(uid: number) {
    const i = indexOf(uid);
    if (i < 0) return;
    const prog = withTiming(shownTiming(data.spans));
    prog[i].rest = 0;
    commit({ prog, ...(state.selectedRest === uid ? { selectedRest: null, selected: uid } : {}) }, true);
    return uid;
  }
  function removeChord(uid: number) {
    const i = indexOf(uid);
    if (i < 0) return;
    const prog = state.prog.filter((inst) => inst.uid !== uid);
    const next = prog[Math.min(i, prog.length - 1)]?.uid ?? null;
    commit(
      {
        prog,
        selected: state.selected === uid ? next : state.selected,
        selectedRest: state.selectedRest === uid ? null : state.selectedRest,
      },
      true,
    );
    return next;
  }
  function moveChord(uid: number, to: number) {
    const from = indexOf(uid);
    if (from < 0) return;
    const prog = [...state.prog];
    const [inst] = prog.splice(from, 1);
    prog.splice(Math.max(0, Math.min(to, prog.length)), 0, inst);
    commit({ prog }, true);
  }
  function duplicate(uid: number) {
    const i = indexOf(uid);
    if (i < 0 || state.prog.length >= MAX_CHORDS) return;
    const prog = [...state.prog];
    const copy = withUid({ ...prog[i], rest: 0 });
    prog.splice(i + 1, 0, copy);
    commit({ prog, selected: copy.uid }, true);
  }
  function editChord(uid: number, patch: Partial<ChordInput>, preview = true) {
    const i = indexOf(uid);
    if (i < 0) return;
    const prog = [...state.prog];
    const inst = { ...prog[i], ...patch };
    if (patch.ext) inst.inv = Math.min(inst.inv, Theory.invCount(patch.ext) - 1);
    prog[i] = inst;
    commit({ prog }, true);
    if (preview && !state.playing) Sound.playChord(data.voicings[i]);
  }
  function applyAll(kind: Apply) {
    const prog = state.prog.map((inst) => {
      const d = Theory.BY_ID[state.mode][inst.id],
        q = Theory.quality(d.third, d.fifth);
      switch (kind) {
        case 'triad':
          return { ...inst, ext: 'triad' as const, inv: 0 };
        case 'seventh':
          return { ...inst, ext: Theory.natural7(d) };
        case 'nine':
          return { ...inst, ext: q === 'maj' || q === 'min' ? ('nine' as const) : Theory.natural7(d) };
        case 'sus':
          return d.func === 'D' && q === 'maj' ? { ...inst, ext: 'sus4' as const, inv: 0 } : inst;
      }
    });
    commit({ prog }, true);
  }

  function drop(item: DragItem, target: { uid?: number; rest?: number }) {
    if ('id' in item && !Object.hasOwn(Theory.BY_ID[state.mode], item.id)) return;
    if (target.rest !== undefined) {
      if ('id' in item) return fillRest(target.rest, item.id);
      const from = indexOf(item.uid);
      if (from < 0 || item.uid === target.rest || !data.spans[indexOf(target.rest)]?.restBeats) return;
      const prog = withTiming(shownTiming(data.spans));
      const [moved] = prog.splice(from, 1);
      const i = slotIndex(prog, target.rest),
        len = prog[i].rest;
      prog[i].rest = 0;
      prog.splice(i, 0, { ...moved, len, rest: 0 });
      commit({ prog, selected: moved.uid, selectedRest: null }, true);
      return;
    }
    const to = target.uid === undefined ? state.prog.length : indexOf(target.uid);
    if (to < 0) return;
    if ('id' in item) {
      if (target.uid !== undefined) editChord(target.uid, { id: item.id, ext: 'triad', inv: 0 }, false);
      else if (state.prog.length < MAX_CHORDS) {
        const added = withUid({ id: item.id, ext: 'triad', inv: 0, len: 1, rest: 0 });
        commit({ prog: [...state.prog, added] }, true);
      }
    } else {
      const from = indexOf(item.uid);
      moveChord(item.uid, from < to && target.uid !== undefined ? to - 1 : to);
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get: () => snapshot,
    applyAudioSettings,
    configure,
    setKey,
    stop,
    play,
    hear,
    load,
    loadItem,
    clear,
    suggest,
    selectChord,
    playColumn,
    selectRest,
    setTiming,
    setTimingControl,
    addChord,
    removeRest,
    removeChord,
    moveChord,
    duplicate,
    editChord,
    applyAll,
    drop,
  };
}

const savedSettings = restore();
export const lab = createLab(savedSettings, save);
lab.applyAudioSettings();
save(savedSettings);

export type PracticeSettings = Partial<Pick<Settings, 'tonic' | 'voicing' | 'meter' | 'tempo' | 'pattern' | 'loop'>> & {
  chords?: ChordInstance[];
};

export function createPracticeLab({ chords = [], ...settings }: PracticeSettings = {}) {
  return createLab({ ...defaultSettings(), loop: false, ...settings, prog: chords.map(withUid) });
}

export const LabContext = createContext(lab);
export function useLabActions() {
  return useContext(LabContext);
}

export function useLab() {
  const lab = useLabActions();
  return useSyncExternalStore(lab.subscribe, lab.get);
}

export function useSoundPlaying() {
  return useSyncExternalStore(Sound.onChange, Sound.isPlaying);
}
