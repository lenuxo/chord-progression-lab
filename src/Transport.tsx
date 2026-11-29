import { Sound } from './audio';
import type { Pattern } from './audio';
import { METERS } from './data';
import { useText } from './i18n';
import { focusedChord, lab, useLab, useSoundPlaying } from './lab';
import * as Theory from './theory';

export function Transport() {
  const { state, data } = useLab();
  const busy = useSoundPlaying();
  const { tx, tr, keyName } = useText();
  const accidentals = Theory.keyAccidentals(data.key);
  const signature =
    accidentals === 0
      ? tr('No sharps or flats')
      : tr(
          accidentals > 0
            ? accidentals === 1
              ? '{n} sharp'
              : '{n} sharps'
            : accidentals === -1
              ? '{n} flat'
              : '{n} flats',
          { n: Math.abs(accidentals) },
        );

  function previewBass() {
    const snapshot = lab.get(),
      i = focusedChord(snapshot);
    if (!Sound.isPlaying() && i >= 0) Sound.playNote(snapshot.data.voicings[i].bass, true);
  }
  return (
    <section className="card controls" aria-labelledby="controls-title">
      <div className="panel-head">
        <h2 id="controls-title">{tx('Playback and Key', '播放与调性')}</h2>
        <div className="transport">
          <button
            type="button"
            id="play"
            className={`btn primary btn-play${busy ? ' on' : ''}`}
            onClick={busy ? lab.stop : lab.play}
          >
            <svg className="i-play" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
              <path d="M2 1l11 6-11 6z" />
            </svg>
            <svg className="i-stop" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
              <rect x="2" y="2" width="10" height="10" rx="1.5" />
            </svg>
            <span>{tr(busy ? 'Stop' : 'Play')}</span>
          </button>
          <label className="check">
            <input
              type="checkbox"
              id="loop"
              checked={state.loop}
              onChange={(e) => lab.configure({ loop: e.currentTarget.checked })}
            />
            {tx(' Loop', ' 循环')}
          </label>
        </div>
      </div>
      <div className="controls-grid">
        <div className="control">
          <div className="control-head">
            <label htmlFor="tonic">{tx('Key', '调')}</label>
            <output id="keyName" htmlFor="tonic">
              {keyName(data.key.name, state.mode)}
            </output>
          </div>
          <div className="control-row">
            <select id="tonic" value={state.tonic} onChange={(e) => lab.setKey(+e.currentTarget.value)}>
              {Theory.tonicNames(state.mode).map((name, pc) => (
                <option key={pc} value={pc}>
                  {name}
                </option>
              ))}
            </select>
            <div className="presets" role="group" aria-label={tx('Mode', '大小调')}>
              <button
                type="button"
                className="chip"
                data-mode="major"
                aria-pressed={state.mode === 'major'}
                onClick={() => lab.setKey(state.tonic, 'major')}
              >
                {tx('Major', '大调')}
              </button>
              <button
                type="button"
                className="chip"
                data-mode="minor"
                aria-pressed={state.mode === 'minor'}
                onClick={() => lab.setKey(state.tonic, 'minor')}
              >
                {tx('Minor', '小调')}
              </button>
            </div>
            <div className="presets" role="group" aria-label={tx('Transpose by a half step', '半音移调')}>
              <button type="button" className="chip" id="down" onClick={() => lab.setKey(state.tonic - 1)}>
                {tx('Down ½', '降半音')}
              </button>
              <button type="button" className="chip" id="up" onClick={() => lab.setKey(state.tonic + 1)}>
                {tx('Up ½', '升半音')}
              </button>
            </div>
          </div>
          <p className="control-sub">
            <span id="keySig">{signature}</span>
            {tx(': ', '：')}
            <span id="scale" className="scale">
              {Theory.scaleNames(data.key).join(' ')}
            </span>
          </p>
        </div>
        <div className="control">
          <div className="control-head">
            <label htmlFor="meter">{tx('Meter', '拍号')}</label>
            <output id="meterKind" htmlFor="meter">
              {tr(data.meter.kind)}
            </output>
          </div>
          <div className="control-row">
            <select
              id="meter"
              value={state.meter}
              onChange={(e) => lab.configure({ meter: e.currentTarget.value })}
            >
              {METERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}
                </option>
              ))}
            </select>
            <label className="select">
              {tx('Pattern ', '伴奏型 ')}
              <select
                id="pattern"
                value={state.pattern}
                onChange={(e) => lab.configure({ pattern: e.currentTarget.value as Pattern })}
              >
                <option value="sustain">{tx('Sustained', '持续和弦')}</option>
                <option value="pulse">{tx('Pulse on each beat', '逐拍弹奏')}</option>
                <option value="arpeggio">{tx('Arpeggio', '琶音')}</option>
                <option value="oompah">{tx('Bass + chords', '低音＋和弦')}</option>
              </select>
            </label>
          </div>
          <p className="control-sub" id="meterDesc">
            {tr(data.meter.desc)}
          </p>
        </div>
        <div className="control transport-compact">
          <div className="control-head">
            <label htmlFor="tempo">{tx('Tempo', '速度')}</label>
            <output id="tempoOut" htmlFor="tempo">
              {tr('{note} = {tempo} BPM', { note: data.meter.beatNote, tempo: state.tempo })}
            </output>
          </div>
          <input
            type="range"
            id="tempo"
            min="40"
            max="180"
            step="1"
            value={state.tempo}
            aria-describedby="tempo-sub"
            onChange={(e) => lab.configure({ tempo: +e.currentTarget.value })}
          />
          <p className="control-sub" id="tempo-sub">
            {tx('Beats per minute, counted in ', '每分钟拍数，以')}
            <span id="beatNoteName">
              {tr(data.meter.perBeat === 3 ? 'dotted quarter notes' : 'quarter notes')}
            </span>
            {tx('.', '。')}
          </p>
        </div>
        <div className="control transport-compact">
          <div className="control-head">
            <label htmlFor="volume">{tx('Volume', '音量')}</label>
            <output id="volumeOut" htmlFor="volume">
              {state.volume}%
            </output>
          </div>
          <input
            type="range"
            id="volume"
            min="0"
            max="100"
            step="5"
            value={state.volume}
            aria-describedby="volume-sub"
            onChange={(e) => lab.configure({ volume: +e.currentTarget.value })}
          />
          <p className="control-sub" id="volume-sub">
            {tx('Overall loudness of the piano.', '钢琴的整体音量。')}
          </p>
        </div>
        <div className="control">
          <div className="control-head">
            <label htmlFor="bassLevel">{tx('Bass', '低音')}</label>
            <output id="bassOut" htmlFor="bassLevel">
              {state.bassLevel}%
            </output>
          </div>
          <input
            type="range"
            id="bassLevel"
            min="0"
            max="200"
            step="5"
            value={state.bassLevel}
            aria-describedby="bass-sub"
            onChange={(e) => lab.configure({ bassLevel: +e.currentTarget.value })}
            onPointerUp={previewBass}
            onKeyUp={(e) => {
              if (
                ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(
                  e.key,
                )
              )
                previewBass();
            }}
          />
          <label className="check">
            <input
              type="checkbox"
              id="bassOct"
              checked={state.bassOctave}
              onChange={(e) => {
                lab.configure({ bassOctave: e.currentTarget.checked });
                previewBass();
              }}
            />
            {tx(' Also play the bass an octave higher', ' 低音叠加高八度')}
          </label>
          <p className="control-sub" id="bass-sub">
            {tx(
              'Bass level relative to the chords. The octave option helps on laptop and phone speakers.',
              '相对于和弦的低音音量。叠加八度可让低音在笔记本电脑和手机扬声器上更清晰。',
            )}
          </p>
        </div>
        <div className="control transport-compact">
          <div className="control-head">
            <span className="control-label" id="voicing-label">
              {tx('Voicing', '和弦配置')}
            </span>
          </div>
          <div className="presets" role="group" aria-labelledby="voicing-label">
            <button
              type="button"
              className="chip"
              data-voicing="smooth"
              aria-pressed={state.voicing === 'smooth'}
              onClick={() => lab.configure({ voicing: 'smooth' })}
            >
              {tx('Smooth', '平滑')}
            </button>
            <button
              type="button"
              className="chip"
              data-voicing="block"
              aria-pressed={state.voicing === 'block'}
              onClick={() => lab.configure({ voicing: 'block' })}
            >
              {tx('Block', '柱式')}
            </button>
          </div>
          <p className="control-sub">
            {tx(
              'Smooth moves each voice to the nearest chord tone. Block stacks every chord in root position.',
              '平滑配置尽量缩短各声部的移动距离。柱式配置把和弦音由低到高堆叠。',
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
