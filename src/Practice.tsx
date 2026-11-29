import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Sound } from './audio';
import { CADENCES, PRESETS, toInsts } from './data';
import { useText } from './i18n';
import { useLab, useLabActions } from './lab';
import type { ItemRef } from './lab';
import * as Theory from './theory';
import type { ChordInstance, Key } from './theory';
import { focusAfterRender, Roman } from './ui';

export function PresetList({ kind }: { kind: 'p' | 'c' }) {
  const lab = useLabActions();
  const { state } = useLab();
  const { tr } = useText();
  return (
    <>
      {kind === 'c' && (
        <p className="tab-intro">
          {tr(
            'A cadence is the way a phrase ends. Listen to each one in {key}, then load it and try other endings.',
            {
              key: Theory.makeKey(state.tonic, 'major').name,
            },
          )}
        </p>
      )}
      <div className="items">
        {(kind === 'p' ? PRESETS : CADENCES).map((item, i) => {
          const ref: ItemRef = `${kind}-${i}`,
            playing = state.preview === ref,
            name = tr(item.name);
          const key = Theory.makeKey(state.tonic, item.mode);
          return (
            <article className="item" key={ref}>
              <div className="item-top">
                <h3>{name}</h3>
                <span className="item-kind">{tr(item.genre ?? item.short ?? '')}</span>
              </div>
              <p className="item-rn">
                {toInsts(item.prog).map((inst, j) => (
                  <Fragment key={j}>
                    {j > 0 && (
                      <span className="dash" aria-hidden="true">
                        –
                      </span>
                    )}
                    <Roman num={Theory.resolve(inst, key).num} />
                  </Fragment>
                ))}
              </p>
              <p className="item-about">{tr(item.about)}</p>
              <div className="item-actions">
                <button
                  type="button"
                  className="btn"
                  data-hear={ref}
                  data-focus={`hear-${ref}`}
                  aria-label={tr(playing ? 'Stop listening to {item}' : 'Listen to {item}', { item: name })}
                  onClick={() => lab.hear(ref)}
                >
                  {tr(playing ? 'Stop' : 'Listen')}
                </button>
                <button
                  type="button"
                  className="btn"
                  data-load={ref}
                  data-focus={`load-${ref}`}
                  aria-label={tr('Load into builder: {item}', { item: name })}
                  onClick={() => {
                    const next = lab.loadItem(ref);
                    if (next) focusAfterRender(`slot-${next}`, true);
                  }}
                >
                  {tr('Load into builder')}
                </button>
                <span className="item-mode">{tr(item.mode)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

const MODES = {
  prog: { label: 'Progressions', prompt: 'Which progression is this?' },
  cad: { label: 'Cadences', prompt: 'How does this phrase end?' },
  deg: { label: 'Chord in the key', prompt: 'After the key is set up, which chord plays last?' },
};
type QuizMode = keyof typeof MODES;
const PROG_POOL = [
  'Axis',
  '1950s',
  'Axis from vi',
  'ii–V–I',
  'Andalusian cadence',
  'Mixolydian vamp',
  'Minor pop loop',
  'The minor iv',
];
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const shuffle = <T,>(items: T[]) =>
  items
    .map((x) => ({ order: Math.random(), x }))
    .sort((a, b) => a.order - b.order)
    .map(({ x }) => x);

interface Question {
  key: Key;
  insts: (ChordInstance | null)[];
  durs: number | number[];
  options: { label: string; sub?: string; rn?: boolean }[];
  answer: number;
  reveal: string;
}
function cadenceName(name: string) {
  const n = name.startsWith('Phrygian') ? name : name.toLowerCase();
  return `${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n} cadence`;
}
function numerals(insts: ChordInstance[], key: Key) {
  return insts.map((inst) => Theory.resolve(inst, key).text).join(' – ');
}
function makeQuestion(mode: QuizMode, pc: number): Question {
  if (mode === 'prog') {
    const pool = PRESETS.filter((item) => PROG_POOL.includes(item.name));
    const target = pick(pool),
      options = shuffle([target, ...shuffle(pool.filter((item) => item !== target)).slice(0, 3)]);
    return {
      key: Theory.makeKey(pc, target.mode),
      insts: toInsts(target.prog),
      durs: 1.4,
      options: options.map((item) => ({
        label: item.name,
        sub: numerals(toInsts(item.prog), Theory.makeKey(pc, item.mode)),
      })),
      answer: options.indexOf(target),
      reveal: target.name,
    };
  }
  if (mode === 'cad') {
    const target = pick(CADENCES);
    return {
      key: Theory.makeKey(pc, target.mode),
      insts: toInsts(target.prog),
      durs: [1.2, 1.2, 2.4],
      options: CADENCES.map((item) => ({ label: item.name, sub: item.short })),
      answer: CADENCES.indexOf(target),
      reveal: cadenceName(target.name),
    };
  }
  const key = Theory.makeKey(pc, 'major'),
    degree = Math.floor(Math.random() * 7);
  return {
    key,
    insts: [...toInsts([['d0'], ['d3'], ['d4', 'b7'], ['d0']]), null, ...toInsts([[`d${degree}`]])],
    durs: [0.7, 0.7, 0.7, 1.1, 0.5, 2.2],
    options: Theory.DEFS.major
      .slice(0, 7)
      .map((def) => ({ label: Theory.resolve({ id: def.id }, key).text, rn: true })),
    answer: degree,
    reveal: Theory.resolve({ id: `d${degree}` }, key).text,
  };
}

export function Quiz({ allowLoad = true, renderFeedback }: {
  allowLoad?: boolean;
  renderFeedback?: (outcome: 'correct' | 'incorrect' | null, detail: string) => ReactNode;
} = {}) {
  const lab = useLabActions();
  const { tr, rich, keyName } = useText();
  const [mode, setMode] = useState<QuizMode>('prog');
  const [randomKey, setRandomKey] = useState(true);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [playing, setPlaying] = useState(-1);
  const [clip, setClip] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const done = picked !== null;
  const right = done && picked === question?.answer;
  const prompt = tr(MODES[mode].prompt);
  useEffect(
    () =>
      Sound.onChange((on) => {
        if (!on) {
          setClip(false);
          setPlaying(-1);
        }
      }),
    [],
  );

  function play(q: Question) {
    lab.stop();
    const chords = q.insts.map((inst) => (inst ? Theory.resolve(inst, q.key) : null));
    const voiced = Theory.voice(
      chords.filter((chord) => chord !== null),
      'smooth',
    );
    let k = 0;
    Sound.sequence(
      chords.map((chord) => (chord ? voiced[k++] : null)),
      q.durs,
      setPlaying,
    );
    setClip(true);
  }
  function next() {
    const pc = randomKey ? Math.floor(Math.random() * 12) : lab.get().data.key.pc;
    const q = makeQuestion(mode, pc);
    setQuestion(q);
    setPicked(null);
    play(q);
    requestAnimationFrame(() => body.current?.querySelector<HTMLButtonElement>('.qz-opt')?.focus());
  }
  function answer(i: number) {
    if (!question || done) return;
    const correct = i === question.answer;
    setPicked(i);
    setScore((old) => ({
      right: old.right + (correct ? 1 : 0),
      total: old.total + 1,
      streak: correct ? old.streak + 1 : 0,
    }));
    requestAnimationFrame(() => body.current?.querySelector<HTMLButtonElement>('[data-q="next"]')?.focus());
  }
  const result = question && done ? {
    answer: tr(question.reveal),
    key: keyName(question.key.name, question.key.mode),
    right: score.right,
    total: score.total,
  } : null;
  const status = question
    ? result && !renderFeedback
      ? tr(right
            ? '✓ Correct. That was {answer} in {key}. Score {right} of {total}.'
            : '✕ Not this time. That was {answer} in {key}. Score {right} of {total}.',
          result)
      : prompt
    : '';
  return (
    <>
      <div className="qz-head">
        <div className="presets" role="group" aria-label={tr('Quiz type')}>
          {(Object.keys(MODES) as QuizMode[]).map((k) => (
            <button
              type="button"
              key={k}
              className="chip"
              data-qmode={k}
              aria-pressed={mode === k}
              onClick={() => {
                setMode(k);
                setQuestion(null);
                setPicked(null);
                if (clip) Sound.stop();
              }}
            >
              {tr(MODES[k].label)}
            </button>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            id="qzRandom"
            checked={randomKey}
            onChange={(e) => setRandomKey(e.currentTarget.checked)}
          />{' '}
          {tr('Random key')}
        </label>
        <p className="qz-score">
          {rich('{right} / {total} correct', {
            right: <strong id="qzRight">{score.right}</strong>,
            total: <span id="qzTotal">{score.total}</span>,
          })}
          <span id="qzStreak">{tr('Streak {n}', { n: score.streak })}</span>
        </p>
      </div>
      <p className={`qz-status${result && !renderFeedback ? (right ? ' good' : ' bad') : ''}`} id="qzStatus" role="status">
        {status}
      </p>
      <div className="qz-body" id="qzBody" ref={body}>
        {!question ? (
          <div className="qz-empty">
            <p>
              {prompt}{' '}
              {tr(
                randomKey
                  ? 'Press Start and listen. Each question plays in a random key.'
                  : 'Press Start and listen. Each question plays in the current key.',
              )}
            </p>
            <button type="button" className="btn primary" data-q="start" onClick={next}>
              {tr('Start')}
            </button>
          </div>
        ) : (
          <>
            <div className="qz-play">
              <button
                type="button"
                className="btn"
                data-q="replay"
                onClick={() => (clip ? Sound.stop() : play(question))}
              >
                {tr(clip ? 'Stop' : 'Hear it again')}
              </button>
              <div className="qz-beats" aria-hidden="true">
                {question.insts.map((inst, i) => (
                  <span key={i} className={`qz-beat${inst ? '' : ' rest'}${i === playing ? ' on' : ''}`} />
                ))}
              </div>
            </div>
            <div className={`qz-opts${mode === 'deg' ? ' seven' : ''}`} role="group" aria-label={tr('Answers')}>
              {question.options.map((option, i) => {
                const isRight = done && i === question.answer,
                  isWrong = done && i === picked && !isRight;
                return (
                  <button
                    type="button"
                    key={i}
                    className={`qz-opt${isRight ? ' right' : ''}${isWrong ? ' wrong' : ''}`}
                    data-opt={i}
                    disabled={done}
                    onClick={() => answer(i)}
                  >
                    <span className={option.rn ? 'qz-rn' : 'qz-label'}>{tr(option.label)}</span>
                    {option.sub && <span className="qz-sub">{option.sub}</span>}
                    {(isRight || isWrong) && (
                      <span className="qz-mark">{tr(isRight ? '✓ Answer' : '✕ Your pick')}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {renderFeedback?.(result ? (right ? 'correct' : 'incorrect') : null,
              result ? tr('That was {answer} in {key}. Score {right} of {total}.', result) : '')}
            {done && (
              <div className="qz-after">
                <button type="button" className="btn primary" data-q="next" onClick={next}>
                  {tr('Next question')}
                </button>
                {allowLoad && <button
                  type="button"
                  className="btn"
                  data-q="load"
                  onClick={() => {
                    const next = lab.load(
                      question.insts.filter((inst) => inst !== null),
                      question.key.mode,
                      question.key.pc,
                    );
                    if (next) focusAfterRender(`slot-${next}`, true);
                  }}
                >
                  {tr('Open in builder')}
                </button>}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
