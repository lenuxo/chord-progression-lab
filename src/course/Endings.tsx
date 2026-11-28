import { Sound } from '../audio';
import { Tension } from '../Charts';
import { useText } from '../i18n';
import { useLab, useLabActions } from '../lab';
import * as Theory from '../theory';
import { Check, Choices, ClipPlayer, ContinueExercise, PlayPractice, PracticeArea, chords, explanations } from './Examine';
import type { Clip, StepProps } from './Examine';

const clips: Clip[] = [
  { id: 'a', label: ['A', 'A'], draft: { tonic: 0, chords: chords('d0', 'd4', 'd0') } },
  { id: 'b', label: ['B', 'B'], draft: { tonic: 0, chords: chords('d0', 'd4', 'd5') } },
];
const shortClips = clips.map((clip) => ({ ...clip, draft: { ...clip.draft, chords: clip.draft.chords.slice(1) } }));

export function ListenEndings({ progress, patch }: StepProps) {
  const { tx } = useText();
  const ready = progress.passed || progress.visual || (progress.listened?.length ?? 0) >= 2;
  return <>
    <p>{tx('Play each phrase all the way to the end. Which sounds more like the sentence has finished?', '把两段都听到自然停下。哪一段更像说完了一句话？')}</p>
    <ClipPlayer clips={clips} progress={progress} patch={patch} anonymous />
    {ready && <Choices label={['Which feels like home?', '哪一段像回到家？']} items={[
      ['a', ['A', 'A']], ['b', ['B', 'B']], ['unsure', ['I can’t tell yet', '暂时听不出来']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, passed: false })} />}
    <ContinueExercise ready={Boolean(ready && progress.choice)} progress={progress} patch={patch}>
      {progress.passed && <p className="learn-feedback success" role="status">{tx('Keep that impression in mind as you listen to the shorter examples.', '记住刚才的听感，下一步用更短的例子对比。')}</p>}
    </ContinueExercise>
  </>;
}

export function RevealEndings({ progress, patch, present }: StepProps) {
  const { tx } = useText();
  return <>
    <p>{tx('Both phrases had the same first two chords. These clips start on their shared G chord and stop at the ending.', '两段的前两个和弦相同。下面从共同的 G 开始，只播到各自的结尾。')}</p>
    <ClipPlayer clips={shortClips} progress={progress} patch={patch} showNumerals />
    <div className="learn-explanation">
      <p>{tx(...explanations.tonic)} {tx(...explanations.dominant)}</p>
      <p>{tx('G → C (V → I) returns to C and often feels settled. G → Am (V → vi) goes somewhere else and can feel like the phrase keeps going.', 'G → C（V → I）回到 C，通常更有落点感。G → Am（V → vi）转向另一个和弦，听起来可能像还有下文。')}</p>
    </div>
    <details><summary>{tx('See the tension curve', '看张力曲线')}</summary>
      <p>{tx('This teaching diagram gives V a higher score than I. Compare it with where you felt a release.', '这张教学图给 V 的分数比 I 高。对照你听到的紧张与放松。')}</p>
      <PracticeArea initial={clips[0].draft}><Tension present={present} label={tx('Tension along C, G, C', 'C、G、C 的张力曲线')} /></PracticeArea>
    </details>
    <ContinueExercise ready={Boolean(progress.visual || (progress.listened?.length ?? 0) >= 2)} progress={progress} patch={patch} />
  </>;
}

export function EditEnding(props: StepProps) {
  const retry = Boolean(props.progress.variant);
  const initial = retry ? { tonic: 0, chords: chords('d3', 'd4', 'd5') } : clips[1].draft;
  return <PracticeArea initial={initial} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, wrong: false, passed: false })}>
    <EndingEditor {...props} />
  </PracticeArea>;
}

function EndingEditor({ progress, patch }: StepProps) {
  const { tx } = useText();
  const { state, data } = useLab();
  const lab = useLabActions();
  const last = state.prog[2];
  const firstName = data.chords[0].name;
  return <>
    <p>{tx('Keep the first two chords. Replace only the last chord with the home chord of C major.', '保留前两个和弦，把最后一格换成 C 大调的主和弦。')}</p>
    <div className="learn-edit-ending">
      <ol className="learn-tokens" aria-label={tx('First two chords', '前两个和弦')}><li>{firstName}</li><li>G</li></ol>
      <label className="learn-field learn-highlight">{tx('Chord 3 · Chord', '第 3 格 · 和弦')}
        <select value={last.id} onChange={(event) => {
          Sound.silence();
          lab.stop();
          lab.editChord(last.uid, { id: event.currentTarget.value, ext: 'triad', inv: 0 });
        }}>
          {Theory.DEFS.major.filter((definition) => definition.src === 'diatonic').map(({ id }) => {
            const chord = Theory.resolve({ id }, data.key);
            return <option value={id} key={id}>{chord.text} · {chord.name}</option>;
          })}
        </select>
      </label>
    </div>
    <PlayPractice />
    <Check progress={progress} patch={patch} correct={last.id === 'd0'}
      feedback={['Look for I in the Chord menu. Your first two chords are already in place.', '在「和弦」菜单里找 I。前两个和弦已经放好了。']}
      success={['You ended on C. Play the phrase to hear where it lands.', '你把结尾改成了 C。可以再听一次，听它停在哪里。']}
      model={['In C–G–Am, choosing I · C in the last slot gives C–G–C. Try that idea with a different first chord.', '把 C–G–Am 的最后一格选成 I · C，就得到 C–G–C。再试一次，让第一格换成别的和弦。']}
      retry={() => patch({ variant: (progress.variant ?? 0) ? 0 : 1, draft: undefined, attempts: 0, wrong: false })} />
  </>;
}

export function FindTonic({ progress, patch }: StepProps) {
  const { tx } = useText();
  const retry = Boolean(progress.variant);
  const fresh: Clip[] = [{ id: 'new', label: ['the phrase', '这一段'], draft: { tonic: 0, chords: retry ? chords('d0', 'd1', 'd4') : chords('d3', 'd4', 'd0') } }];
  return <>
    <p>{tx('Listen or look at the sequence, then choose the slot that contains the home chord.', '听一听，或看和弦顺序，再选出主和弦所在的那一格。')}</p>
    <ClipPlayer clips={fresh} progress={progress} patch={patch} />
    <Choices label={['Choose a slot', '选择一格']} items={[['1', ['1', '1']], ['2', ['2', '2']], ['3', ['3', '3']]]}
      selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, wrong: false, passed: false })} />
    <Check progress={progress} patch={patch} correct={progress.choice === (retry ? '1' : '3')} disabled={!progress.choice}
      feedback={['The home chord in C major is C. Find C in the row above.', 'C 大调的主和弦是 C。在上面的顺序里找 C。']}
      success={['You found C, the tonic. You can now find home and build a phrase that returns there.', '你找到了主和弦 C。现在你也能自己搭一段回到主和弦的进行。']}
      model={['In F–G–C, C is in slot 3. In a new phrase it might be in a different slot.', 'F–G–C 的 C 在第 3 格。换一条进行，C 可能出现在别的位置。']}
      retry={() => patch({ variant: retry ? 0 : 1, choice: undefined, attempts: 0, wrong: false, listened: [] })} />
  </>;
}
