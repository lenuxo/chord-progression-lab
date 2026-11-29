import { Check as CheckIcon, ChevronDown, X } from 'lucide-react';
import { useId, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Sound } from '../audio';
import { Piano, PianoStatus } from '../Charts';
import { meterById, meterCounts, toInsts } from '../data';
import type { Meter } from '../data';
import { useText } from '../i18n';
import { createPracticeLab, focusedChord, LabContext, useLab, useLabActions, useSoundPlaying } from '../lab';
import * as Theory from '../theory';
import { PlaybackIcon, ScrollRegion } from '../ui';
import type { Draft, StepProgress } from './progress';
import type { LocalText, StepId } from './catalog';

export const chords = (...ids: string[]) => toInsts(ids.map((id) => [id]));
export const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const explanations = {
  tonic: ['C is I, the home chord in C major.', '在 C 大调里，C 是 I，也就是主和弦。'],
  dominant: ['G is V, the chord that often leads back to I.', 'G 是 V，也就是常常引向主和弦的属和弦。'],
} as const;

export type PatchStep = (patch: Partial<StepProgress>) => void;
export interface StepProps {
  progress: StepProgress;
  patch: PatchStep;
  previous: (id: StepId) => StepProgress | undefined;
  present: boolean;
}

export function draftOf(lab: ReturnType<typeof createPracticeLab>): Draft {
  const { state } = lab.get();
  return {
    tonic: state.tonic,
    chords: state.prog.map(({ id, ext, inv, len, rest }) => ({ id, ext, inv, len, rest })),
    voicing: state.voicing,
    meter: state.meter,
    tempo: state.tempo,
    pattern: state.pattern,
  };
}

export function PracticeArea({ initial, saved, onEdit, children }: {
  initial: Draft;
  saved?: Draft;
  onEdit?: (draft: Draft) => void;
  children: ReactNode;
}) {
  const [lab] = useState(() => createPracticeLab({ ...initial, ...saved }));
  useLayoutEffect(() => {
    lab.applyAudioSettings();
    return () => Sound.silence();
  }, [lab]);
  useLayoutEffect(() => {
    if (!onEdit) return;
    let last = lab.get().state;
    return lab.subscribe(() => {
      const current = lab.get().state;
      const changed = current.prog !== last.prog || current.tonic !== last.tonic || current.voicing !== last.voicing ||
        current.meter !== last.meter || current.tempo !== last.tempo || current.pattern !== last.pattern;
      last = current;
      if (changed) onEdit(draftOf(lab));
    });
  }, [lab, onEdit]);
  return <LabContext.Provider value={lab}>{children}</LabContext.Provider>;
}

export function Keyboard() {
  const { tx } = useText();
  const snapshot = useLab();
  const { data } = snapshot;
  const notes = data.chords[focusedChord(snapshot)]?.tones.map(({ name }) => name);
  return <div className="learn-chart">
    <ScrollRegion className="piano-wrap" label="Piano keyboard" revision={data}>
      <div className="piano" role="group" aria-label={tx('Piano keyboard', '钢琴键盘')}><Piano /></div>
    </ScrollRegion>
    <p className="learn-caption"><PianoStatus /></p>
    {notes && <details><summary>{tx('Read the highlighted note names', '查看高亮琴键的音名')}</summary><p>{notes.join(' · ')}</p></details>}
  </div>;
}

export function PlayPractice({ loop = false }: { loop?: boolean }) {
  const lab = useLabActions();
  const { state } = useLab();
  const { tx } = useText();
  const busy = useSoundPlaying();
  return <div className="learn-actions">
    <ListenButton playing={busy} disabled={!state.prog.length} onClick={() => {
      if (busy) lab.stop();
      else { Sound.silence(); lab.play(); }
    }}>{busy ? tx('Stop', '停止') : tx('Play progression', '播放进行')}</ListenButton>
    {loop && <label className="check"><input type="checkbox" checked={state.loop} onChange={(event) => lab.configure({ loop: event.currentTarget.checked })} />{tx('Loop', '循环')}</label>}
  </div>;
}

export function ListenButton({ playing = false, disabled, onClick, children }: {
  playing?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return <button type="button" className="btn learn-listen" data-playing={playing || undefined} disabled={disabled} onClick={onClick}>
    <PlaybackIcon playing={playing} />
    <span>{children}</span>
  </button>;
}

export function ObservationButton({ expanded, onClick, children }: {
  expanded: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return <button type="button" className="btn ghost learn-observe" aria-expanded={expanded} onClick={onClick}>
    <ChevronDown size={16} aria-hidden="true" focusable="false" />{children}
  </button>;
}

export interface Clip {
  id: string;
  label: LocalText;
  draft: Draft;
  voicings?: Theory.Voicing[];
  withBeatStrip?: boolean;
}

export function RhythmBeatStrip({ meter, pulse, showMeter = true }: { meter: Meter; pulse: number; showMeter?: boolean }) {
  const { tx } = useText();
  const beat = meterCounts(meter)[pulse]?.beat;
  return <div className="learn-beat-strip">
    {showMeter && <strong>{meter.id}</strong>}
    <ol className="learn-tokens" aria-label={tx('Beats in each bar', '每小节拍点')}>
      {meter.beats.map((_, index) => <li key={index} className={beat === index ? 'current' : undefined}>{index + 1}</li>)}
    </ol>
  </div>;
}

export function ClipPlayer({ clips, progress, patch, anonymous = false, loopable = false, showNumerals = false, observation }: {
  clips: readonly Clip[];
  progress: StepProgress;
  patch: PatchStep;
  anonymous?: boolean;
  loopable?: boolean;
  showNumerals?: boolean;
  observation?: LocalText;
}) {
  const { tx } = useText();
  const [active, setActive] = useState<{ id: string; index: number } | null>(null);
  const [pulse, setPulse] = useState(-1);
  const [loop, setLoop] = useState(false);
  const busy = useSoundPlaying();
  const read = !anonymous || progress.visual;
  useLayoutEffect(() => {
    const unsubscribe = Sound.onChange((playing) => {
      if (!playing) { setActive(null); setPulse(-1); }
    });
    return () => {
      unsubscribe();
      Sound.silence();
    };
  }, []);

  function play(clip: Clip) {
    const playingThis = busy && active?.id === clip.id;
    Sound.silence();
    if (playingThis) return;
    const player = createPracticeLab(clip.draft);
    player.applyAudioSettings();
    const { data, state } = player.get();
    const secondsPerPulse = 60 / state.tempo / data.meter.perBeat;
    const durations = data.spans.map(({ start, end }) => (end - start) * secondsPerPulse);
    let heard = progress.listened?.includes(clip.id) ?? false;
    function pass() {
      if (!heard) {
        heard = true;
        patch({ listened: [...(progress.listened ?? []), clip.id] });
      }
      if (loop) playOnce();
    }
    function playOnce() {
      setActive({ id: clip.id, index: 0 });
      const onChord = (index: number) => setActive({ id: clip.id, index });
      if (clip.withBeatStrip) {
        Sound.start({ getSong: () => data.song, tempo: state.tempo, meter: data.meter, pattern: state.pattern,
          loop: false, onChord, onPulse: setPulse, onEnd: pass });
      } else Sound.sequence(clip.voicings ?? data.voicings, durations, onChord, pass);
    }
    playOnce();
  }

  return <div className="learn-listener">
    <div className="learn-clips">
      {clips.map((clip) => {
        const key = Theory.makeKey(clip.draft.tonic, 'major');
        const playingThis = busy && active?.id === clip.id;
        return <div className="learn-clip" key={clip.id}>
          <ListenButton playing={playingThis} onClick={() => play(clip)}>
            {playingThis ? tx('Stop', '停止') : tx('Play', '播放')} {tx(...clip.label)}
          </ListenButton>
          <ol className="learn-tokens" aria-label={read ? tx('Chord order', '和弦顺序') : tx('Position in the clip', '片段中的位置')}>
            {clip.draft.chords.map((chord, index) => {
              const resolved = Theory.resolve(chord, key);
              return <li key={index} className={playingThis && active.index === index ? 'current' : undefined} aria-current={playingThis && active.index === index ? 'step' : undefined}>
                {read ? <>{resolved.name}{showNumerals && <small>{resolved.text}</small>}</> : index + 1}
              </li>;
            })}
          </ol>
          {clip.withBeatStrip && (read || playingThis) && <RhythmBeatStrip meter={meterById(clip.draft.meter ?? '4/4')}
            pulse={playingThis ? pulse : -1} showMeter={read} />}
        </div>;
      })}
    </div>
    {loopable && <label className="check"><input type="checkbox" checked={loop} onChange={(event) => {
      Sound.silence();
      setLoop(event.currentTarget.checked);
    }} />{tx('Loop playback', '循环播放')}</label>}
    <ObservationButton expanded={Boolean(progress.visual)} onClick={() => patch({ visual: !progress.visual })}>
      {progress.visual ? tx('Hide the observation guide', '收起观察指引') : anonymous ? tx('View both chord orders', '查看两段和弦顺序') : tx('Use the observation guide', '使用观察指引')}
    </ObservationButton>
    {progress.visual && <p className="learn-caption">{observation ? tx(...observation) : tx('Follow the chords from left to right. Compare the final chord of each row.', '从左到右看和弦顺序，比较两行最后一个和弦。')}</p>}
  </div>;
}

export function Choices({ label, items, selected, choose, multiple = false, showLabel = false }: {
  label: LocalText;
  items: ReadonlyArray<readonly [string, LocalText]>;
  selected: readonly string[];
  choose: (id: string) => void;
  multiple?: boolean;
  showLabel?: boolean;
}) {
  const { tx } = useText();
  const name = useId();
  return <fieldset className={`learn-choices${multiple ? ' multiple' : ''}`}>
    <legend className={showLabel ? undefined : 'visually-hidden'}>{tx(...label)}</legend>
    {items.map(([id, text]) => <label key={id} className="learn-choice">
      <input type={multiple ? 'checkbox' : 'radio'} name={name} checked={selected.includes(id)} onChange={() => choose(id)} />
      <span>{tx(...text)}</span>
    </label>)}
  </fieldset>;
}

export function AnswerFeedback({ outcome, detail, id }: {
  outcome: 'correct' | 'incorrect' | null;
  detail: string;
  id?: string;
}) {
  const { tx } = useText();
  const Icon = outcome === 'correct' ? CheckIcon : X;
  return <div id={id} role="status" aria-atomic="true" className={outcome ? `learn-answer-feedback ${outcome}` : 'visually-hidden'}>
    {outcome && <>
      <span className="learn-answer-icon" aria-hidden="true">
        <Icon strokeWidth={2.5} focusable="false" />
      </span>
      <div>
        <strong>{outcome === 'correct' ? tx('Correct', '回答正确') : tx('Not quite right', '答案还不正确')}</strong>
        <p>{detail}</p>
      </div>
    </>}
  </div>;
}

export function Check({ progress, patch, correct, feedback, success, hint, model, retry, onPass, disabled }: {
  progress: StepProgress;
  patch: PatchStep;
  correct: boolean;
  feedback: LocalText;
  success: LocalText;
  hint?: LocalText;
  model?: LocalText;
  retry?: () => void;
  onPass?: () => void;
  disabled?: boolean;
}) {
  const { tx } = useText();
  const feedbackId = useId();
  const outcome = progress.passed ? 'correct' : progress.wrong ? 'incorrect' : null;
  return <div className="learn-check">
    <button type="button" className="btn primary" disabled={disabled || progress.passed} aria-describedby={feedbackId} onClick={() => {
      if (correct) {
        patch({ passed: true, wrong: false });
        onPass?.();
      } else patch({ wrong: true, attempts: (progress.attempts ?? 0) + 1 });
    }}>{tx('Check my answer', '检查答案')}</button>
    <AnswerFeedback id={feedbackId} outcome={outcome} detail={outcome === 'correct' ? tx(...success) : tx(...feedback)} />
    {hint && !progress.passed && <details open={progress.guide ?? false} onToggle={(event) => {
      if (event.currentTarget.open !== (progress.guide ?? false)) patch({ guide: event.currentTarget.open });
    }}><summary>{tx('Show a hint', '查看提示')}</summary><p>{tx(...hint)}</p></details>}
    {model && !progress.passed && (progress.attempts ?? 0) >= 2 && <details><summary>{tx('See a worked example', '看一个演示')}</summary>
      <p>{tx(...model)}</p>
      {retry && <button type="button" className="btn" onClick={retry}>{tx('Try a new example', '换一道练习')}</button>}
    </details>}
  </div>;
}

export function ContinueExercise({ ready, progress, patch, children }: {
  ready: boolean;
  progress: StepProgress;
  patch: PatchStep;
  children?: ReactNode;
}) {
  const { tx } = useText();
  return <div className="learn-check">
    {children}
    <button type="button" className="btn primary" disabled={!ready || progress.passed} onClick={() => patch({ passed: true })}>
      {progress.passed ? tx('Activity complete', '本步已完成') : tx('Mark activity complete', '完成本步')}
    </button>
  </div>;
}
