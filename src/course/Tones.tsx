import { Sound } from '../audio';
import { useText } from '../i18n';
import { useLabActions } from '../lab';
import { Check, Choices, Keyboard, PracticeArea, chords, noteNames } from './Examine';
import type { StepProps } from './Examine';

const noteOptions = noteNames.map((note) => [note, [note, note]] as const);
const cChord = { tonic: 0, chords: chords('d0') };
const chordAndMinor = { tonic: 0, chords: chords('d0', 'd5') };

function addHeard(progress: StepProps['progress'], id: string) {
  return [...new Set([...(progress.listened ?? []), id])];
}

export function FirstSounds(props: StepProps) {
  return <PracticeArea initial={cChord}><FirstSoundsActivity {...props} /></PracticeArea>;
}

function FirstSoundsActivity({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const ready = progress.passed || (progress.listened?.length ?? 0) >= 2 || progress.visual;
  const selected = progress.selected ?? [];
  return <>
    <p>{tx('Play a single C, then play the C chord. Listen for the difference between one note and several notes sounding together.', '先听一个 C，再听 C 和弦。注意一个音和几个音一起响时的区别。')}</p>
    <div className="learn-actions">
      <button type="button" className="btn" onClick={() => {
        Sound.silence();
        Sound.playNote(60);
        patch({ listened: addHeard(progress, 'note') });
      }}>{tx('Play the note C', '播放单音 C')}</button>
      <button type="button" className="btn" onClick={() => {
        Sound.silence();
        lab.playColumn(0);
        patch({ listened: addHeard(progress, 'chord') });
      }}>{tx('Play the C chord', '播放 C 和弦')}</button>
      <button type="button" className="btn ghost" aria-pressed={progress.visual ?? false} onClick={() => patch({ visual: !progress.visual })}>
        {tx('Compare the notes visually', '观察两种音的区别')}
      </button>
    </div>
    {ready && <>
      <div className="learn-explanation">
        <p>{tx('Single note · C', '单音 · C')}</p>
        <p>{tx('C chord · C, E and G. A C in another octave still counts as the same note name.', 'C 和弦 · C、E 和 G。更高或更低的 C，数音名时仍算同一个 C。')}</p>
      </div>
      <Keyboard />
      <p>{tx('Pick the three different note names in the chord.', '选出这个和弦的三个不同音名。')}</p>
      <Choices label={['Note names in the chord', '和弦里的音名']} items={noteOptions} selected={selected} choose={(note) => patch({
        selected: selected.includes(note) ? selected.filter((item) => item !== note) : [...selected, note], passed: false, wrong: false,
      })} />
      <Check progress={progress} patch={patch} correct={selected.length === 3 && ['C', 'E', 'G'].every((note) => selected.includes(note))}
        disabled={!selected.length} feedback={['Compare your choices with the names on the highlighted keys.', '对照高亮琴键上的音名，看看有哪个漏选或多选。']}
        success={['C, E and G are the three note names in the C chord.', 'C、E、G 就是 C 和弦里的三个音名。']} />
    </>}
  </>;
}

export function SharedTones(props: StepProps) {
  return <PracticeArea initial={chordAndMinor}><SharedActivity {...props} /></PracticeArea>;
}

function SharedActivity({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const ready = progress.passed || (progress.listened?.length ?? 0) >= 2 || progress.visual;
  const selected = progress.selected ?? [];
  return <>
    <p>{tx('Guess whether C and Am have any notes in common. Then play both chords or compare their notes.', '先猜 C 和 Am 有没有共同的音，再试听两者，或打开观察对照。')}</p>
    <Choices label={['Your prediction', '你的预测']} items={[
      ['yes', ['Some notes stay', '有音会留下']], ['no', ['All notes change', '每个音都换了']], ['unsure', ['I’m not sure yet', '暂时不确定']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice })} />
    {progress.choice && <div className="learn-actions">
      {['C', 'Am'].map((name, index) => <button className="btn" type="button" key={name} onClick={() => {
        Sound.silence();
        lab.playColumn(index);
        patch({ listened: addHeard(progress, name) });
      }}>{tx(`Play ${name}`, `播放 ${name}`)}</button>)}
      <button type="button" className="btn ghost" aria-pressed={progress.visual ?? false} onClick={() => patch({ visual: !progress.visual })}>{tx('Show the notes side by side', '并排查看音名')}</button>
    </div>}
    {ready && <>
      <p className="learn-explanation">C · C E G <span aria-hidden="true">　</span> Am · A C E</p>
      <p>{tx('Choose all the note names that appear in both chords.', '选出在两个和弦里都出现的音名。')}</p>
      <Choices label={['Shared note names', '共同的音名']} items={noteOptions} selected={selected} choose={(note) => patch({
        selected: selected.includes(note) ? selected.filter((item) => item !== note) : [...selected, note], passed: false, wrong: false,
      })} />
      <Check progress={progress} patch={patch} correct={selected.length === 2 && selected.includes('C') && selected.includes('E')}
        disabled={!selected.length} feedback={['Read the two groups one note name at a time. A shared name appears in both.', '逐个对照两组音名。共同的音会在左右两组都出现。']}
        success={['Both chords contain C and E. G in the first chord is replaced by A in the second.', '两个和弦都有 C 和 E。第一个和弦里的 G，在第二个里换成了 A。']}
        model={['C appears in both groups. E does too. G appears on the left and A appears on the right.', 'C 在两边都出现，E 也一样。G 只在左边，A 只在右边。']} />
      {progress.passed && <div className="learn-actions">{([['G', 67], ['A', 69]] as const).map(([name, midi]) => <button className="btn" key={name} type="button" onClick={() => { Sound.silence(); Sound.playNote(midi); }}>{tx(`Play the note ${name}`, `播放单音 ${name}`)}</button>)}</div>}
    </>}
  </>;
}

export function FindTones(props: StepProps) {
  const retry = Boolean(props.progress.variant);
  return <PracticeArea initial={{ tonic: 0, chords: chords(retry ? 'd3' : 'd4') }}><ToneQuestion {...props} /></PracticeArea>;
}

function ToneQuestion({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const target = lab.get().data.chords[0];
  const expected = target.tones.map(({ name }) => name);
  const selected = progress.selected ?? [];
  const extra = selected.find((note) => !expected.includes(note));
  const success = `${target.name} · ${expected.join(' · ')}`;
  return <>
    <p>{tx('Choose the three different note names in this chord. Octaves can share a name.', '选出这个和弦的三个不同音名。同名音可以出现在不同八度。')}</p>
    <button type="button" className="btn" onClick={() => { Sound.silence(); lab.playColumn(0); }}>{tx(`Play ${target.name}`, `播放 ${target.name}`)}</button>
    <Keyboard />
    <Choices label={['Pick three note names', '选择三个音名']} items={noteOptions} selected={selected} choose={(note) => patch({
      selected: selected.includes(note) ? selected.filter((item) => item !== note) : [...selected, note], passed: false, wrong: false,
    })} />
    <Check progress={progress} patch={patch} correct={!extra && selected.length === expected.length} disabled={!selected.length}
      feedback={extra ? [`${extra} isn’t in this chord. Look at the named keys.`, `${extra} 不在这个和弦里。看一下带音名的琴键。`] : ['One or more distinct note names are still missing.', '还有带音名的键没选到。同名音只选一次。']}
      success={[success, success]} hint={['Read each name on a highlighted key, then count each name once.', '读出高亮琴键上的音名，同一个音名只数一次。']}
      model={['In C, the lit keys spell C, E, and G. Use that same method with the next chord.', '在 C 和弦里，高亮键写着 C、E、G。换一个和弦，用同样的方法找。']}
      retry={() => patch({ variant: progress.variant ? 0 : 1, selected: [], attempts: 0, wrong: false })} />
  </>;
}
