import { Sound } from '../audio';
import { meterCounts } from '../data';
import { useText } from '../i18n';
import { useLab, useLabActions } from '../lab';
import { Check, Choices, ClipPlayer, ContinueExercise, PlayPractice, PracticeArea, RhythmBeatStrip, chords } from './Examine';
import type { Clip, StepProps } from './Examine';
import type { Draft } from './progress';

const progression = chords('d0', 'd5', 'd3', 'd4');
const rhythmDraft: Draft = { tonic: 0, chords: progression, meter: '3/4', pattern: 'pulse', tempo: 92, voicing: 'block' };
const comparisons: Clip[] = [
  { id: 'a', label: ['A', 'A'], draft: { ...rhythmDraft, meter: '4/4' }, withBeatStrip: true },
  { id: 'b', label: ['B', 'B'], draft: rhythmDraft, withBeatStrip: true },
];

export function CompareMeters({ progress, patch }: StepProps) {
  const { tx } = useText();
  const ready = progress.passed || progress.visual || comparisons.every(({ id }) => progress.listened?.includes(id));
  return <>
    <p>{tx('Both versions play C–Am–F–G at the same tempo. Follow the beat markers and count how many beats pass before beat 1 comes around again.', '两版都用同样的速度弹 C–Am–F–G。跟着拍点，数数第 1 拍再次亮起前，一共经过了几拍。')}</p>
    <ClipPlayer clips={comparisons} progress={progress} patch={patch} anonymous
      observation={['Count the beats in each row. A has four per bar and B has three.', '数一数两行的拍点。A 版每小节四拍，B 版每小节三拍。']} />
    {ready && <>
      <Choices showLabel label={['Which version has three beats per bar?', '哪一版每小节有三拍？']}
        items={[['a', ['A', 'A']], ['b', ['B', 'B']]]} selected={[progress.choice ?? '']}
        choose={(choice) => patch({ choice, passed: false, wrong: false })} />
      <Check progress={progress} patch={patch} correct={progress.choice === 'b'} disabled={!progress.choice}
        feedback={['Count the beats from one downbeat to the next, or open the observation guide.', '从一次第 1 拍数到下一次第 1 拍，或者打开观察指引数拍。']}
        success={['B is in 3/4. It groups quarter notes into bars of three; A groups them into bars of four.', 'B 版是 3/4，每小节有三个四分音符拍。A 版每小节有四拍。']} />
    </>}
  </>;
}

export function PlaceRest(props: StepProps) {
  return <RhythmPractice {...props} initial={rhythmDraft} />;
}

export function CheckRest(props: StepProps) {
  return <RhythmPractice {...props} initial={props.previous('place-rest')?.draft ?? rhythmDraft} verify />;
}

function RhythmPractice(props: StepProps & { initial: Draft; verify?: boolean }) {
  return <PracticeArea initial={props.initial} saved={props.progress.draft}
    onEdit={(draft) => props.patch({ draft, wrong: false, passed: false })}>
    <RhythmEditor {...props} />
  </PracticeArea>;
}

function RhythmEditor({ progress, patch, verify }: StepProps & { verify?: boolean }) {
  const { tx } = useText();
  const lab = useLabActions();
  const { state, data } = useLab();
  const am = data.spans[1];
  const beatInBar = am.startBeat - 2;
  const activeBeat = meterCounts(data.meter)[state.pulse]?.beat;
  const restPlaced = am.restBeats === 1 && am.startBeat === 4 && am.beats === 2;
  const correct = state.meter === '3/4' && data.spans.length === 4 && restPlaced && data.spans.every((span, i) => (
    state.prog[i].id === progression[i].id && span.startBeat === [0, 4, 6, 9][i] &&
    span.beats === (i === 1 ? 2 : 3) && span.restBeats === (i === 1 ? 1 : 0)
  ));
  return <>
    <p>{verify
      ? tx('Check the grid: bar 2 should start with a rest, and bars 3 and 4 should still start with F and G on beat 1.', '看拍点表。第二小节第一拍应是休止，第三、四小节仍应从第一拍开始弹 F 和 G。')
      : tx('Keep 3/4 and move the start of Am to beat 2. Its end stays at the bar line.', '保留 3/4，把 Am 的起拍移到第二拍。Am 的结束位置仍是第二小节末尾。')}</p>
    <label className="learn-field learn-rhythm-start">
      <span>{tx('Bar 2 · Am start beat', '第 2 小节 · Am 起拍')}</span>
      <input type="range" min={1} max={3} step={1} value={beatInBar}
        aria-valuetext={tx(`Beat ${beatInBar}`, `第 ${beatInBar} 拍`)}
        onChange={(event) => {
          Sound.silence();
          lab.stop();
          lab.setTimingControl(state.prog[1].uid, Number(event.currentTarget.value) + 2, 'start');
        }} />
      <output>{tx(`Beat ${beatInBar}`, `第 ${beatInBar} 拍`)}</output>
    </label>
    <PlayPractice />
    <RhythmBeatStrip meter={data.meter} pulse={state.playing ? state.pulse : -1} />
    <table className="learn-rhythm-grid">
      <caption className="visually-hidden">{tx('Chords and rests by bar and beat', '各小节的和弦和休止')}</caption>
      <thead><tr><th scope="col">{tx('Bar', '小节')}</th>{[1, 2, 3].map((beat) => <th scope="col" key={beat}>{tx(`Beat ${beat}`, `第 ${beat} 拍`)}</th>)}</tr></thead>
      <tbody>{data.spans.map((span, bar) => <tr key={bar}>
        <th scope="row">{bar + 1}</th>
        {[0, 1, 2].map((beat) => {
          const rest = bar * 3 + beat < span.startBeat;
          const active = state.playing && activeBeat === beat && (rest ? state.currentRest === state.prog[bar].uid : state.current === bar);
          return <td key={beat} className={rest ? 'rest' : undefined} data-active={active || undefined}>
            {rest ? tx('Rest', '休止') : data.chords[bar].name}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
    {verify ? <Check progress={progress} patch={patch} correct={correct}
      feedback={['In bar 2, leave beat 1 empty and start Am on beat 2. F and G should still start on their downbeats.', '第二小节第一拍留空，让 Am 从第二拍开始。F 和 G 仍要从各自的第一拍开始。']}
      success={['Exactly one beat of rest precedes Am. The beat keeps counting during silence, and F and G still enter on beat 1.', 'Am 前正好有一拍休止。休止时仍在数拍，F 和 G 仍在各自的第一拍进入。']} />
      : <ContinueExercise ready={restPlaced} progress={progress} patch={patch} />}
  </>;
}
