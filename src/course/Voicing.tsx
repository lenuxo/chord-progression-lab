import { Sound } from '../audio';
import { VoiceGraph } from '../Charts';
import { useText } from '../i18n';
import { useLab, useLabActions } from '../lab';
import { ScrollRegion } from '../ui';
import { Check, Choices, ClipPlayer, ContinueExercise, Keyboard, PlayPractice, PracticeArea, chords } from './Examine';
import type { Clip, StepProps } from './Examine';

const cAndAm = { tonic: 0, chords: chords('d0', 'd5') };
const voicings: Clip[] = [
  { id: 'smooth', label: ['Smooth', '平滑'], draft: cAndAm },
  { id: 'block', label: ['Block', '柱式'], draft: { ...cAndAm, voicing: 'block' } },
];

export function CompareVoices(props: StepProps) {
  return <PracticeArea initial={cAndAm} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft })}><VoiceActivity {...props} /></PracticeArea>;
}

function VoiceActivity({ progress, patch, present }: StepProps) {
  const { tx } = useText();
  const { state } = useLab();
  const lab = useLabActions();
  return <>
    <p>{tx('Both clips play C–Am. Compare the two ways of arranging the notes. Do you think any notes stay in place?', '两段都是 C–Am。比较两种弹法，猜猜有没有音停在原来的位置。')}</p>
    <ClipPlayer clips={voicings} progress={progress} patch={patch} />
    <Choices label={['Do any notes stay?', '有音留在原位吗？']} items={[
      ['yes', ['Some stay', '有音留下了']], ['no', ['All move', '每个音都动了']], ['unsure', ['I’m not sure yet', '暂时不确定']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice })} />
    {progress.choice && <>
      <Choices label={['Voice-leading graph voicing', '声部图的配置方式']} items={[
        ['smooth', ['Smooth', '平滑']], ['block', ['Block', '柱式']],
      ]} selected={[state.voicing]} choose={(id) => { Sound.silence(); lab.configure({ voicing: id === 'block' ? 'block' : 'smooth' }); }} />
      <ScrollRegion className="learn-chart" label="Voice-leading graph"><VoiceGraph present={present} noteControls /></ScrollRegion>
      <p className="learn-explanation">{tx('In Smooth, the upper C and E stay at the same pitches. Find the two flat lines and play the notes at their ends. In Block, the notes are stacked from each chord’s root.', '在「平滑」里，上方声部的 C 和 E 保持原来的音高。找出两根水平线，点两端听听。在「柱式」里，每个和弦的音从根音向上堆叠。')}</p>
    </>}
    <ContinueExercise ready={Boolean(progress.choice)} progress={progress} patch={patch} />
  </>;
}

export function CompareBass(props: StepProps) {
  return <PracticeArea initial={{ tonic: 0, chords: chords('d0') }} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft })}><BassComparison {...props} /></PracticeArea>;
}

function BassComparison({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const { state, data } = useLab();
  const uid = state.prog[0].uid;
  const seen = progress.visual || (progress.listened?.length ?? 0) >= 2;
  function inversion(inv: number) {
    Sound.silence();
    lab.editChord(uid, { inv });
    patch({ listened: [...new Set([...(progress.listened ?? []), String(inv)])] });
  }
  return <>
    <p>{tx('A C chord contains C, E and G. Which note would be lowest if a chord were labeled C/E?', 'C 和弦里有 C、E、G。猜一猜，写成 C/E 时，哪个音在最下面？')}</p>
    <Choices label={['Predict the bass note', '预测低音']} items={['C', 'E', 'G'].map((note) => [note, [note, note]])}
      selected={[progress.choice ?? '']} choose={(choice) => patch({ choice })} />
    {progress.choice && <>
      <div className="learn-actions">
        <button className="btn" type="button" onClick={() => inversion(0)}>{tx('Play C', '播放 C')}</button>
        <button className="btn" type="button" onClick={() => inversion(1)}>{tx('Play C/E', '播放 C/E')}</button>
        <button className="btn ghost" aria-pressed={progress.visual ?? false} type="button" onClick={() => patch({ visual: !progress.visual })}>{tx('Compare the bass notes in text', '用文字对照低音')}</button>
      </div>
      <Keyboard />
      <p className="learn-caption">{tx(`Lowest note in ${data.chords[0].name} · ${data.chords[0].bass.name}`, `${data.chords[0].name} 的最低音 · ${data.chords[0].bass.name}`)}</p>
      {seen && <p className="learn-explanation">{tx('C and C/E use the same note names. C has C at the bottom; C/E has E at the bottom. That change is called an inversion.', 'C 和 C/E 都使用同样的音名。C 的最低音是 C，C/E 的最低音是 E。这种换最低音的弹法叫转位。')}</p>}
    </>}
    <ContinueExercise ready={Boolean(progress.choice && seen)} progress={progress} patch={patch} />
  </>;
}

export function ChangeBass(props: StepProps) {
  const initial = { tonic: 0, chords: chords(props.progress.variant ? 'd4' : 'd3') };
  return <PracticeArea initial={initial} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, passed: false, wrong: false })}><BassExercise {...props} /></PracticeArea>;
}

function BassExercise({ progress, patch }: StepProps) {
  const { tx } = useText();
  const { state, data } = useLab();
  const lab = useLabActions();
  const chord = data.chords[0];
  const target = progress.variant ? 'D' : 'A';
  return <>
    <p>{tx(`Keep the same chord. Try another inversion so ${target} is the lowest note.`, `保留这个和弦，换一种转位，让 ${target} 成为最低音。`)}</p>
    <label className="learn-field">{tx('Inversion', '转位')}
      <select value={chord.inv} onChange={(event) => {
        Sound.silence();
        lab.editChord(state.prog[0].uid, { inv: Number(event.currentTarget.value) });
      }}>
        <option value={0}>{tx('Root position', '原位')}</option>
        <option value={1}>{tx('First inversion', '第一转位')}</option>
        <option value={2}>{tx('Second inversion', '第二转位')}</option>
      </select>
    </label>
    <PlayPractice />
    <Keyboard />
    <Check progress={progress} patch={patch} correct={chord.bass.name === target}
      feedback={[`The current lowest note is ${chord.bass.name}. Try another inversion and follow the darkest key.`, `现在的最低音是 ${chord.bass.name}。换一种转位，观察底色最深的琴键。`]}
      success={[`The lowest note in ${chord.name} is ${target}.`, `${chord.name} 的最低音是 ${target}。`]}
      hint={['Try the other settings in the Inversion menu, then look at the bass note below the keyboard.', '试一下「转位」里的其他选项，再看键盘下方标出的低音。']}
      model={['In C, the first inversion moves E to the bottom and is written C/E. Use the bass readout to test the inversions of the next chord.', 'C 的第一转位把 E 放到最下面，写成 C/E。换一个和弦，再用低音读数检查。']}
      retry={() => patch({ variant: progress.variant ? 0 : 1, draft: undefined, attempts: 0, wrong: false })} />
  </>;
}
