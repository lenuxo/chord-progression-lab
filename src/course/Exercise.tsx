import { Lightbulb, RotateCcw } from 'lucide-react';
import { Sound } from '../audio';
import { useText } from '../i18n';
import { PlaybackButton } from '../ui';
import { Examples, CourseKeyboard, useScore } from './Instruments';
import { chords, midi, pitchName, scoreFor, tones, voiced } from './score';
import type { Clip } from './score';
import type { Question } from './catalog';
import type { Answer } from './progress';

export function matches(question: Question, answer: Answer) {
  if (question.kind === 'choice') return answer[0] === question.answer;
  if (question.kind === 'keys') return answer.length === question.notes.length && question.notes.every((note) => answer.includes(midi(note)));
  const half = question.slots.length / 2;
  if (question.compare && (answer[0] !== answer[half] || answer[1] !== answer[half + 1])) return false;
  return question.answers.every((choices, index) => choices.includes(answer[index]));
}

export function phraseClips(question: Question, answer: Answer): (Clip | null)[] {
  if (question.kind !== 'build' || !question.compare) return [];
  const length = question.slots.length / 2;
  return [0, length].map((start) => {
    const version = answer.slice(start, start + length);
    if (version.length !== length || version.some((index) => !question.options[index])) return null;
    return chords(version.map((index) => question.options[index][0]).join(' '), Array(length).fill(2));
  });
}

export function Exercise({ question, answer, attempts, onAnswer, onCheck }: {
  question: Question;
  answer: Answer;
  attempts: number;
  onAnswer: (answer: Answer) => void;
  onCheck: () => void;
}) {
  const { tx: say } = useText();
  const player = useScore();
  const filled = question.kind === 'build' ? question.slots.every((_, index) => (answer[index] ?? -1) >= 0) : answer.length > 0;
  const paired = question.kind === 'build' && question.compare;
  const preview = filled && !paired ? previewAnswer() : null;

  function previewAnswer(): Clip | null {
    if (question.kind === 'keys') {
      const notes = [...answer].sort((a, b) => a - b).map((pitch) => pitchName(pitch)).join(' ');
      return question.together ? voiced(notes) : tones(notes);
    }
    if (question.kind !== 'build' || !question.sound) return null;
    const choices = answer.map((index) => question.options[index][0]);
    if (question.sound === 'chords') return chords(choices.join(' '), choices.map(() => 1.5));
    if (question.sound === 'rhythm') return chords(question.slots.map((slot) => slot[0]).join(' '), choices.map(Number));
    const frames: Clip['frames'] = [];
    choices.forEach((choice) => {
      if (choice === '↔' && frames.length > 0) frames[frames.length - 1].beats += 1;
      else frames.push({ label: choice, pitches: choice === '–' || choice === '↔' ? [] : [midi(choice)], beats: 1 });
    });
    return { frames };
  }

  function edit(next: Answer) {
    if (player.playing) Sound.silence();
    onAnswer(next);
  }

  function builderSlots(start: number, end: number) {
    if (question.kind !== 'build') return null;
    return <div className="hc-builder">
      {question.slots.slice(start, end).map((slot, offset) => {
        const index = start + offset;
        return <label className="hc-field hc-builder-slot" key={index}>
          <span>{say(...slot)}</span>
          <select value={(answer[index] ?? -1) < 0 ? '' : answer[index]} onChange={(event) => {
            const next = question.slots.map((_, i) => answer[i] ?? -1);
            next[index] = event.currentTarget.value === '' ? -1 : Number(event.currentTarget.value);
            edit(next);
          }}>
            <option value="">{say('Choose', '请选择')}</option>
            {question.options.map((option, i) => <option key={i} value={i}>{say(...option)}</option>)}
          </select>
        </label>;
      })}
    </div>;
  }

  return <form className="card controls hc-exercise" onSubmit={(event) => { event.preventDefault(); onCheck(); }}>
    <h2>{say(...question.prompt)}</h2>
    {question.kind === 'choice' && <>
      {question.audio && <Examples clips={[question.audio]} compact />}
      <fieldset className="hc-options">
        <legend className="visually-hidden">{say(...question.prompt)}</legend>
        {question.options.map((option, index) => <label key={option[0]} className="hc-option" data-selected={answer[0] === index}>
          <input type="radio" name="answer" checked={answer[0] === index} onChange={() => edit([index])} />
          <span>{say(...option)}</span>
        </label>)}
      </fieldset>
    </>}
    {question.kind === 'keys' && <>
      <CourseKeyboard from={midi(question.from)} to={midi(question.to)} active={answer}
        flat={question.notes.some((note) => note.includes('♭'))}
        toggle={(pitch) => edit(answer.includes(pitch) ? answer.filter((item) => item !== pitch) : [...answer, pitch])} />
      <p className="hc-selection" aria-live="polite">
        {answer.length ? [...answer].sort((a, b) => a - b).map((pitch) => pitchName(pitch, question.notes.some((note) => note.includes('♭')))).join(' · ') : say('Tap a key to choose it.', '点琴键选择音符。')}
      </p>
      {answer.length > 0 && <button className="btn ghost" type="button" onClick={() => edit([])}>
        <RotateCcw size={15} /> {say('Clear keys', '清除已选琴键')}
      </button>}
    </>}
    {question.kind === 'build' && (paired
      ? <div className="hc-builder-versions">
          {phraseClips(question, answer).map((clip, index) => {
            const name = index === 0 ? 'A' : 'B';
            const half = question.slots.length / 2;
            return <section key={name}>
              <h3>{say(`Phrase ${name}`, `乐句 ${name}`)}</h3>
              {builderSlots(index * half, (index + 1) * half)}
              {clip && <PlaybackButton playing={player.playing === name} onClick={() => player.play(name, scoreFor(clip))}>
                {player.playing === name ? say(`Stop ${name}`, `停止 ${name}`) : say(`Hear ${name}`, `试听 ${name}`)}
              </PlaybackButton>}
            </section>;
          })}
        </div>
      : builderSlots(0, question.slots.length))}
    {attempts > 0 && <div className="hc-feedback" role="status">
      <Lightbulb size={19} />
      <div><strong>{attempts > 1 ? say('Try it one step at a time', '分一步再试') : say('Take another look', '再看一下')}</strong>
        <p>{say(...question.hint)}</p></div>
    </div>}
    <div className="actions">
      <button type="submit" className="btn primary" disabled={!filled}>{say('Check answer', '检查答案')}</button>
      {preview && <PlaybackButton playing={player.playing === 'answer'} onClick={() => player.play('answer', scoreFor(preview))}>
        {player.playing ? say('Stop', '停止') : say('Hear your answer', '试听我的答案')}
      </PlaybackButton>}
    </div>
  </form>;
}
