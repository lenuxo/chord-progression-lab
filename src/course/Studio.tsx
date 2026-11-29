import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { Sound } from '../audio';
import { useText } from '../i18n';
import { PlaybackButton } from '../ui';
import { useScore } from './Instruments';
import { chordStarts, freshProject, harmonyScore, noteOptions, palette, studioRules } from './studioModel';
import type { Pattern, Project } from './studioModel';

export function Studio({ kind, project, save, onPass }: {
  kind: 'arrange' | 'draft' | 'final';
  project: Project;
  save: (project: Project) => void;
  onPass: () => void;
}) {
  const { tx: say } = useText();
  const [side, setSide] = useState<'a' | 'b'>('a');
  const [solo, setSolo] = useState<'all' | 'melody' | 'bass'>('all');
  const [loop, setLoop] = useState(false);
  const [melody, setMelody] = useState(false);
  const [review, setReview] = useState(false);
  const player = useScore();
  const variant = kind === 'arrange' || kind === 'final';
  const arrangement = project[side];
  const starts = chordStarts(arrangement);
  const playback = `${side}-${solo}`;
  const playing = player.playing === playback;
  const rules = studioRules(project, kind);
  const patternNames: Record<Pattern, string> = {
    sustain: say('Sustained', '持续和弦'),
    broken: say('Arpeggio', '分解和弦'),
    bass: say('Bass + chords', '低音加和弦'),
  };

  function edit(next: Project) {
    Sound.silence();
    save(next);
  }

  function editChord(index: number, value: string) {
    const chords = [...arrangement.chords];
    chords[index] = value;
    edit({ ...project, [side]: { ...arrangement, chords } });
  }

  function submit() {
    if (rules.every(({ ok }) => ok)) onPass();
    else setReview(true);
  }

  return <section className="card controls hc-studio">
    <div className="panel-head">
      <h2>{say('Your score', '你的进行')}</h2>
      <span className="card-sub">G {say('major', '大调')} <span aria-hidden="true">·</span> 4/4</span>
    </div>
    <div className="hc-studio-tools">
      {variant && <div className="presets" role="group" aria-label={say('Version', '版本')}>
        <button type="button" className="chip" aria-pressed={side === 'a'} onClick={() => { Sound.silence(); setSide('a'); }}>{say('Version A', 'A 版')}</button>
        <button type="button" className="chip" aria-pressed={side === 'b'} onClick={() => { Sound.silence(); setSide('b'); }}>{say('Version B', 'B 版')}</button>
      </div>}
      <label className="hc-field">
        <span>{say('Accompaniment', '伴奏型')}</span>
        <select value={arrangement.pattern} onChange={(event) => edit({ ...project, [side]: { ...arrangement, pattern: event.currentTarget.value as Pattern } })}>
          {Object.entries(patternNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      {kind === 'arrange' && <label className="hc-field">
        <span>{say('Start of chord 3', '第三个和弦的起拍')}</span>
        <select value={arrangement.changeAt} onChange={(event) => edit({ ...project, [side]: { ...arrangement, changeAt: Number(event.currentTarget.value) } })}>
          <option value={0}>{say('Bar 3 · beat 1', '第 3 小节第 1 拍')}</option>
          <option value={1}>{say('Bar 2 · beat 4', '第 2 小节第 4 拍')}</option>
          <option value={2}>{say('Bar 2 · beat 3', '第 2 小节第 3 拍')}</option>
        </select>
      </label>}
      {kind === 'final' && <button type="button" className="btn" onClick={() => {
        edit({ ...project, b: { ...project.a, chords: [...project.a.chords] }, evidence: null });
        setSide('b');
      }}><Copy size={16} /> {say('Copy A into B', '复制 A 到 B')}</button>}
    </div>
    <div className="hc-score">
      {project.melody.map((bar, index) => <section key={index} className="hc-measure" data-current={playing && Math.floor(player.cursor / 4) === index}>
        <h3>{say(`Bar ${index + 1}`, `第 ${index + 1} 小节`)}</h3>
        <div className="hc-measure-notes">
          {bar.map((note, beat) => melody && kind === 'draft'
            ? <select key={beat} aria-label={say(`Bar ${index + 1}, beat ${beat + 1}`, `第 ${index + 1} 小节第 ${beat + 1} 拍`)} value={note}
                onChange={(event) => {
                  const bars = project.melody.map((measure) => [...measure]);
                  bars[index][beat] = event.currentTarget.value;
                  edit({ ...project, melody: bars });
                }}>
                {[...noteOptions, '–', '↔'].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            : <span key={beat} data-current={playing && player.cursor === index * 4 + beat}>{note}</span>)}
        </div>
        {kind === 'arrange'
          ? <div className="hc-measure-harmony" role="group" aria-label={say('Chord starts', '和弦起拍')}>
              {bar.map((_, beat) => {
                const chordIndex = starts.indexOf(index * 4 + beat);
                const symbol = arrangement.chords[chordIndex];
                return <span key={beat} data-start={Boolean(symbol)} aria-label={say(`Beat ${beat + 1} ${symbol || 'hold'}`, `第 ${beat + 1} 拍 ${symbol || '延续'}`)}>{symbol || '↔'}</span>;
              })}
            </div>
          : <select className="hc-measure-chord" value={arrangement.chords[index]}
              aria-label={say(`Chord in bar ${index + 1}`, `第 ${index + 1} 小节和弦`)}
              onChange={(event) => editChord(index, event.currentTarget.value)}>
              <option value="">{say('Choose a chord', '选一个和弦')}</option>
              {palette.map((symbol) => <option key={symbol}>{symbol}</option>)}
            </select>}
      </section>)}
    </div>
    <div className="hc-studio-tools hc-transport">
      <PlaybackButton primary playing={playing} onClick={() => player.play(playback, harmonyScore(project, side, solo, loop))}>
        {playing ? say('Stop', '停止') : say('Play score', '试听作品')}
      </PlaybackButton>
      <label className="hc-field">
        <span>{say('Listen to', '试听声部')}</span>
        <select value={solo} onChange={(event) => { Sound.silence(); setSolo(event.currentTarget.value as typeof solo); }}>
          <option value="all">{say('All parts', '全部声部')}</option>
          <option value="melody">{say('Melody', '旋律')}</option>
          <option value="bass">{say('Bass', '低音')}</option>
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={loop} onChange={(event) => { Sound.silence(); setLoop(event.currentTarget.checked); }} /> {say('Loop', '循环')}</label>
      {kind === 'draft' && <button className="chip" type="button" aria-pressed={melody} onClick={() => setMelody(!melody)}>
        {melody ? say('Done editing melody', '完成旋律编辑') : say('Edit melody', '编辑旋律')}
      </button>}
      {melody && kind === 'draft' && <button className="btn" type="button" onClick={() => edit({ ...project, melody: freshProject(kind).melody })}>
        <RotateCcw size={15} /> {say('Restore example melody', '恢复示例旋律')}
      </button>}
    </div>
    {melody && kind === 'draft' && <p className="card-sub">{say('↔ holds the previous note for another beat. – is a rest.', '↔ 把前一个音延长一拍，– 表示休止。')}</p>}
    {kind === 'final' && <div className="hc-project-notes">
      <label className="hc-field">
        <span>{say('Which bar changes?', '你改了哪一小节？')}</span>
        <select value={project.evidence ?? ''} onChange={(event) => save({ ...project, evidence: event.currentTarget.value === '' ? null : Number(event.currentTarget.value) })}>
          <option value="">{say('Choose a bar', '选择小节')}</option>
          {project.melody.map((_, index) => <option key={index} value={index}>{say(`Bar ${index + 1}`, `第 ${index + 1} 小节`)}</option>)}
        </select>
      </label>
      <label className="hc-field">
        <span>{say('How would you use each version?', '这两版分别适合怎么用？')}</span>
        <textarea value={project.explanation} maxLength={400} onChange={(event) => save({ ...project, explanation: event.currentTarget.value })} />
      </label>
    </div>}
    {review && <ul className="hc-rules" aria-live="polite">
      {rules.map(({ label, ok }) => <li key={label[0]} data-ok={ok}>{ok ? <Check size={16} /> : <span aria-hidden="true">○</span>}{say(...label)}</li>)}
    </ul>}
    <div className="actions">
      <button className="btn primary" type="button" onClick={submit}>
        {kind === 'draft' ? say('Check and save the draft', '检查并保存草稿') : say('Check the two versions', '检查两个版本')}
      </button>
    </div>
  </section>;
}
