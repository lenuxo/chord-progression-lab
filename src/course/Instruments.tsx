import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Sound } from '../audio';
import { FifthsCircle, PianoKeyboard, VoiceLeadingChart } from '../Charts';
import type { VoiceColumn } from '../Charts';
import { useText } from '../i18n';
import * as Theory from '../theory';
import { BeatGroups, PlaybackButton, ScrollRegion } from '../ui';
import { pitchName, scoreFor, tones } from './score';
import type { Clip } from './score';

export function useScore() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [cursor, setCursor] = useState(-1);
  useEffect(() => Sound.onChange((active) => {
    if (!active) { setPlaying(null); setCursor(-1); }
  }), []);
  return {
    playing, cursor,
    play(id: string, score: Parameters<typeof Sound.playScore>[0]) {
      if (id === playing) { Sound.silence(); return; }
      Sound.playScore({ ...score, onMark: setCursor });
      setPlaying(id);
      setCursor(-1);
    },
  };
}

export function CourseKeyboard({ from = 60, to = 72, active = [], bass, toggle, names = true, flat = false, color }: {
  from?: number;
  to?: number;
  active?: number[];
  bass?: number;
  toggle?: (pitch: number) => void;
  names?: boolean;
  flat?: boolean;
  color?: Theory.ChordColor;
}) {
  const name = (pitch: number) => pitchName(pitch, flat);
  return <PianoKeyboard compact from={from} to={to} notes={new Map(active.map((pitch) => [pitch, '']))} bass={bass}
    color={color} noteName={name} names={names ? 'all' : 'none'} pressed={toggle ? active : undefined}
    onNote={(pitch) => { Sound.silence(); toggle?.(pitch); Sound.playNote(pitch); }} />;
}

export function Examples({ clips, feature, compact = false, present = false }: {
  clips: Clip[];
  feature?: 'circle' | 'voices';
  compact?: boolean;
  present?: boolean;
}) {
  const { tx } = useText();
  const player = useScore();
  const [observing, setObserving] = useState(false);
  const [focused, setFocused] = useState(0);
  const [focusedFrame, setFocusedFrame] = useState(0);
  const clip = clips[focused];
  const frameIndex = player.playing === String(focused) && player.cursor >= 0 ? player.cursor : focusedFrame;
  const focus = clip.frames[frameIndex];
  const active = [...focus.pitches, ...(focus.bass === undefined ? [] : [focus.bass])];
  const pitches = clips.flatMap((item) => item.frames.flatMap((frame) => frame.bass === undefined ? frame.pitches : [frame.bass, ...frame.pitches]));
  const from = observing && pitches.length ? Math.floor(Math.min(...pitches, 60) / 12) * 12 : 60;
  const to = observing && pitches.length ? Math.max(72, Math.ceil(Math.max(...pitches) / 12) * 12) : 72;
  const caption = clips.length > 1 ? tx('Compare the examples', '对比试听') : tx('Listen to the example', '听这段例子');
  const observeButton = <button type="button" className="btn ghost" aria-expanded={observing} onClick={() => setObserving(!observing)}>
    {observing ? <EyeOff size="1em" aria-hidden="true" /> : <Eye size="1em" aria-hidden="true" />}
    {observing ? tx('Hide notes', '隐藏音名') : tx('Show notes', '查看音名')}
  </button>;

  function playFrame(index: number, frame: number) {
    setFocused(index);
    setFocusedFrame(frame);
    player.play(`frame-${index}-${frame}`, scoreFor({ frames: [clips[index].frames[frame]] }));
  }

  return <section className={compact ? 'hc-examples-compact' : 'card visual-card hc-examples'} aria-label={caption}>
    {!compact && <div className="panel-head"><h2>{caption}</h2>{observeButton}</div>}
    <div className="hc-clips">
      {clips.map((item, index) => {
        const id = String(index);
        const playing = player.playing === id;
        const name = clips.length > 1 ? String.fromCharCode(65 + index) : tx('Example', '例子');
        const count = item.groups ? item.groups.reduce((total, group) => total + group, 0) : 0;
        const cells = item.groups ? item.frames.slice(0, count) : item.frames;
        const cursor = playing ? (item.groups && player.cursor >= 0 ? player.cursor % count : player.cursor) : -1;
        return <div className="hc-clip" data-playing={playing} key={id}>
          <PlaybackButton playing={playing} onClick={() => { setFocused(index); setFocusedFrame(0); player.play(id, scoreFor(item)); }}>
            {playing ? tx('Stop', '停止') : tx('Play', '播放')} {name}
          </PlaybackButton>
          {observing && item.groups ? <>
            <BeatGroups current={cursor} label={tx('Beat subdivisions', '拍内细分')}
              pulses={item.groups.flatMap((group, beat) => Array.from({ length: group }, (_, i) => ({
                beat, text: i ? (group === 3 ? i === 1 ? 'la' : 'li' : '&') : beat + 1, start: i === 0, strong: beat === 0 && i === 0,
              })))} />
            <span className="card-sub hc-group-label">{item.groups.join(' + ')}</span>
          </> : <div className="hc-beat-cells" role="group"
            aria-label={observing ? tx('Notes in order', '按顺序排列的音') : tx('Playback positions', '试听位置')}>
            {cells.map((frame, i) => observing
              ? <button key={i} className="chip hc-beat-cell" type="button" data-current={cursor === i}
                  aria-pressed={focused === index && frameIndex === i} onClick={() => playFrame(index, i)}>{frame.label}</button>
              : <span className="hc-beat-cell" key={i} data-current={cursor === i} aria-current={cursor === i ? 'step' : undefined}>{i + 1}</span>)}
          </div>}
        </div>;
      })}
    </div>
    {compact ? observeButton : <div className="hc-instrument">
      {observing && active.length > 0 && <p className="card-sub hc-pitch-readout">
        {focus.bass === undefined ? focus.label : `${focus.label} · ${active.map((note) => pitchName(note, /♭/.test(focus.label))).join(' · ')}`}
      </p>}
      {feature === 'voices' && observing && <VoiceExample clip={clip} current={frameIndex} present={present} onColumn={(i) => playFrame(focused, i)} />}
      {feature === 'circle'
        ? <CircleExample key={focused} clip={clip} observing={observing} current={frameIndex} present={present} />
        : <CourseKeyboard from={from} to={to} active={observing ? active : []} bass={observing ? focus.bass : undefined}
            flat={observing && /♭/.test(focus.label)} />}
    </div>}
  </section>;
}

function CircleExample({ clip, observing, current, present }: { clip: Clip; observing: boolean; current: number; present: boolean }) {
  const { keyName, tx } = useText();
  const key = Theory.makeKey(clip.tonic ?? 0, 'major');
  const [heard, setHeard] = useState('');
  const candidates = Theory.DEFS.major.flatMap(({ id }) =>
    [0, 1, 2].map((inv) => Theory.resolve({ id, inv }, key)));
  const chords = observing ? clip.frames.flatMap(({ label }) => {
    const chord = candidates.find(({ name }) => name === label);
    return chord ? [chord] : [];
  }) : [];
  return <div className="circle-box hc-course-circle">
    <ScrollRegion className="circle-scroll" label="Circle of fifths" revision={clip}>
      <FifthsCircle present={present} tonality={key} chords={chords} showPath={observing} current={observing ? current : -1}
        onPick={(pc, mode) => {
          const target = Theory.makeKey(pc, mode);
          const resolved = Theory.resolve({ id: 'd0' }, target);
          Sound.silence();
          Sound.playChord(Theory.voice([resolved], 'smooth')[0]);
          setHeard(`${keyName(target.name, mode)} · ${resolved.tones.map(({ name }) => name).join(' · ')}`);
        }} />
    </ScrollRegion>
    {observing && <p className="card-sub">{tx('The marks follow the roots, even when an inversion changes the bass.', '五度圈的标记跟着根音走，转位会改变最低音的位置。')}</p>}
    <p className="card-sub" role="status" hidden={!heard}>{heard}</p>
  </div>;
}

function VoiceExample({ clip, current, present, onColumn }: { clip: Clip; current: number; present: boolean; onColumn: (i: number) => void }) {
  const { tx } = useText();
  const player = useScore();
  const hasBass = clip.frames.some((frame) => frame.bass !== undefined || frame.pitches[0] < 48);
  const columns = clip.frames.map((frame, index): VoiceColumn => ({
    id: index,
    name: String(index + 1),
    bass: frame.bass ?? (hasBass ? frame.pitches[0] : undefined),
    upper: hasBass && frame.bass === undefined ? frame.pitches.slice(1) : frame.pitches,
    label: (pitch) => pitchName(pitch),
  }));
  const links = columns.slice(1).map((column, i) => {
    if (clip.voiceLinks?.[i]) return clip.voiceLinks[i].filter(([from, to]) => from !== columns[i].bass || to !== column.bass);
    return column.upper.flatMap((pitch, j): [number, number][] => {
      const previous = columns[i].upper[j];
      return previous === undefined ? [] : [[previous, pitch]];
    });
  });
  const connections = columns.slice(1).flatMap((column, i): [number, number][] => {
    const a = columns[i].bass;
    const b = column.bass;
    return a === undefined || b === undefined ? links[i] : [[a, b], ...links[i]];
  });

  return <>
    <ScrollRegion className="vl-wrap" label="Voice-leading graph" revision={clip}>
      <VoiceLeadingChart present={present} columns={columns} current={current} links={links} compact noteControls
        onColumn={onColumn} onNote={(pitch, bass) => { Sound.silence(); Sound.playNote(pitch, bass); }} />
    </ScrollRegion>
    <div className="presets" role="group" aria-label={tx('Listen to individual voices', '单独试听声部')}>
      {connections.map(([from, to], index) => {
        const id = `voice-${index}`;
        const first = pitchName(from);
        const last = pitchName(to);
        return <button type="button" className="chip" aria-pressed={player.playing === id} key={id}
          onClick={() => player.play(id, scoreFor(tones(`${first} ${last}`)))}>{first} → {last}</button>;
      })}
    </div>
  </>;
}
