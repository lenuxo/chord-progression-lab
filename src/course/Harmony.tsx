import { useLayoutEffect } from 'react';
import { Sound } from '../audio';
import { Piano } from '../Charts';
import { toInsts } from '../data';
import { useText } from '../i18n';
import { useLab, useLabActions } from '../lab';
import * as Theory from '../theory';
import { ScrollRegion } from '../ui';
import { Check, Choices, ClipPlayer, ContinueExercise, Keyboard, PlayPractice, PracticeArea, chords, noteNames } from './Examine';
import type { Clip, StepProps } from './Examine';
import type { StepProgress } from './progress';

const cMajor = Theory.makeKey(0, 'major');
const labelA = ['A', 'A'] as const;
const labelB = ['B', 'B'] as const;
const nameOptions = (names: readonly string[]) => names.map((name) => [name, [name, name]] as const);
const heard = (progress: StepProgress, clips: readonly Clip[]) =>
  progress.visual || clips.every(({ id }) => progress.listened?.includes(id));

const preparation: Clip[] = [
  { id: 'a', label: labelA, draft: { tonic: 0, voicing: 'block', chords: chords('d0', 'd0', 'd4', 'd0') } },
  { id: 'b', label: labelB, draft: { tonic: 0, voicing: 'block', chords: chords('d0', 'd3', 'd4', 'd0') } },
];
const preparationShort: Clip[] = [
  { id: 'short', label: ['F–G–C', 'F–G–C'], draft: { ...preparation[1].draft, chords: preparation[1].draft.chords.slice(1) } },
];

export function HearPreparation({ progress, patch }: StepProps) {
  const { tx } = useText();
  const ready = progress.passed || heard(progress, preparation);
  return <>
    <p>{tx('Listen to both phrases. Focus on the second bar, just before G. Which sounds more like it is setting up what comes next?', '分别听两段进行，注意 G 前面的第二格。你觉得哪一版更像在为接下来的和弦铺路？')}</p>
    <ClipPlayer clips={preparation} progress={progress} patch={patch} anonymous
      observation={['Compare the second slot. The first, third, and fourth chords stay the same.', '对照第二格。第一、三、四格的和弦都相同。']} />
    {ready && <Choices label={['Which second chord prepares G?', '哪一版的第二格更像在为 G 铺垫？']} items={[
      ['a', ['A', 'A']], ['b', ['B', 'B']], ['unsure', ['I can’t tell yet', '暂时听不出来']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, passed: false })} />}
    <ContinueExercise ready={Boolean(ready && progress.choice)} progress={progress} patch={patch}>
      {progress.passed && <p className="learn-explanation">{tx('Keep that impression in mind. Next, you can hear what each chord does.', '记住这个听感。下一步会重听每个和弦的作用。')}</p>}
    </ContinueExercise>
  </>;
}

export function FindDominant({ progress, patch }: StepProps) {
  const { tx } = useText();
  return <>
    <p>{tx('Play the last three chords of version B and follow the highlighted Roman numerals.', '重听 B 版的最后三个和弦，跟着高亮的级数看它们的作用。')}</p>
    <ClipPlayer clips={preparationShort} progress={progress} patch={patch} showNumerals
      observation={['IV prepares V. V leads to the tonic, I.', 'IV 为 V 铺垫，V 引向主和弦 I。']} />
    <p className="learn-explanation">{tx('F is IV (predominant), G is V (dominant), and C is I (tonic).', 'F 是 IV（属前功能），G 是 V（属功能），C 是 I（主功能）。')}</p>
    <div className="learn-harmony-pairs">
      <ol className="learn-tokens" aria-label={tx('Progression with IV', '含 IV 的和弦进行')}>{['C', 'F', 'G', 'C'].map((chord, index) => <li key={index}>{chord}</li>)}</ol>
      <ol className="learn-tokens" aria-label={tx('Progression with ii', '含 ii 的和弦进行')}>{['C', 'Dm', 'G', 'C'].map((chord, index) => <li key={index}>{chord}</li>)}</ol>
    </div>
    <Choices showLabel label={['Which dominant chord do both phrases use?', '两个例子共用的属和弦是哪个？']}
      items={nameOptions(['C', 'F', 'Dm', 'G'])} selected={[progress.choice ?? '']}
      choose={(choice) => patch({ choice, passed: false, wrong: false })} />
    <Check progress={progress} patch={patch} correct={progress.choice === 'G'} disabled={!progress.choice}
      feedback={['Look at slot 3. Which chord appears there in both phrases?', '看第三格，两个例子里是哪一个和弦？']}
      success={['Both use G as V. F (IV) and Dm (ii) each prepare it in these examples.', '两段都用 G 作 V。在这两个例子里，F（IV）和 Dm（ii）都放在 V 前作铺垫。']} />
  </>;
}

const gMajor = Theory.makeKey(7, 'major');
const fillOptions = Theory.DEFS.major.slice(0, 7).map(({ id }) => Theory.resolve({ id }, gMajor));
function fillDraft(choice?: string) {
  const filled = fillOptions.some((chord) => chord.def.id === choice);
  const progression = filled && choice
    ? chords('d0', choice, 'd4', 'd0')
    : toInsts([['d0'], ['d4', 'triad', 0, 1, 1], ['d0']]);
  return { tonic: 7, chords: progression, voicing: 'block' } as const;
}

export function FillPredominant(props: StepProps) {
  return <PracticeArea initial={fillDraft(props.progress.choice)}><FillExercise {...props} /></PracticeArea>;
}

function FillExercise({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  return <>
    <p>{tx('Complete I–ii–V–I in G major. Fill the second slot, then play it to hear how it leads to D.', '在 G 大调完成 I–ii–V–I。补上第二格，再试听它怎样引向 D。')}</p>
    <div className="learn-edit-ending">
      <ol className="learn-tokens" aria-label={tx('First chord', '第一格')}><li>G</li></ol>
      <label className="learn-field">{tx('Chord 2 · ii', '第 2 格 · ii')}
        <select value={progress.choice ?? ''} onChange={(event) => {
          const choice = event.currentTarget.value;
          Sound.silence();
          lab.stop();
          lab.load(fillDraft(choice).chords, 'major', 7);
          patch({ choice, passed: false, wrong: false });
        }}>
          <option value="">{tx('Empty bar', '空位（一小节）')}</option>
          {fillOptions.map((chord) => <option value={chord.def.id} key={chord.def.id}>{chord.text} · {chord.name}</option>)}
        </select>
      </label>
      <ol className="learn-tokens" aria-label={tx('Final two chords', '最后两格')}><li>D</li><li>G</li></ol>
    </div>
    <PlayPractice />
    <Check progress={progress} patch={patch} correct={progress.choice === 'd1'} disabled={!progress.choice}
      feedback={progress.choice === 'd3'
        ? ['C can also lead to D as IV. This exercise asks for ii.', 'C 也能作为 IV 放在 D 前作铺垫，这里练的是 ii。']
        : ['Look for ii in the G-major chord list. Leave G–D–G in their original slots.', '在 G 大调和弦列表里找 ii。其他三格的 G、D、G 保持原样。']}
      success={['G–Am–D–G is I–ii–V–I in G major. Play it to hear Am lead to D.', 'G–Am–D–G 就是 G 大调的 I–ii–V–I。可以再听一次 Am 怎样引向 D。']}
      model={['In D major, I–ii–V–I is D–Em–A–D. Find the same ii label in G major.', 'D 大调的 I–ii–V–I 是 D–Em–A–D。回到 G 大调，找同样标着 ii 的和弦。']} />
  </>;
}

const dominant = Theory.resolve({ id: 'd4' }, cMajor);
const seventh = Theory.resolve({ id: 'd4', ext: 'b7' }, cMajor);
const gVoicing = { bass: 43, upper: [55, 59, 62] };
const g7Voicing = { bass: 43, upper: [55, 59, 62, 65] };
const baseSeventh = toInsts([['d0'], ['d3'], ['d4', 'b7'], ['d0']]);
const baseVoicings = Theory.voice(baseSeventh.map((chord) => Theory.resolve(chord, cMajor)), 'block');
baseVoicings[2] = g7Voicing;
const seventhClips: Clip[] = [
  { id: 'a', label: labelA, draft: { tonic: 0, chords: chords('d0', 'd3', 'd4', 'd0') }, voicings: [baseVoicings[0], baseVoicings[1], gVoicing, baseVoicings[3]] },
  { id: 'b', label: labelB, draft: { tonic: 0, chords: baseSeventh }, voicings: baseVoicings },
];
const endingClips: Clip[] = [
  { ...seventhClips[1], id: 'ending-a', label: labelA },
  { id: 'ending-b', label: labelB, draft: { tonic: 0, chords: [...baseSeventh.slice(0, 3), ...chords('d5')] },
    voicings: [...baseVoicings.slice(0, 3), Theory.voice([Theory.resolve({ id: 'd5' }, cMajor)], 'block')[0]] },
];
const shortEndings: Clip[] = endingClips.map((clip) => ({ ...clip, id: `${clip.id}-short`,
  draft: { ...clip.draft, chords: clip.draft.chords.slice(2) }, voicings: clip.voicings?.slice(2) }));

export function HearSeventh({ progress, patch }: StepProps) {
  const { tx } = useText();
  return <>
    <p>{tx('Listen to both examples. In the third slot, B adds one note. Find it by listening or by comparing the keyboards.', '试听两段进行。B 版第三格多了一个音，可以靠耳朵辨认，也可以打开琴键对照。')}</p>
    <ClipPlayer clips={seventhClips} progress={progress} patch={patch} anonymous
      observation={['Compare the highlighted keys in slot 3. Every other slot matches.', '比较第三格的高亮琴键，其他格的音高完全一致。']} />
    {progress.visual && <div className="learn-keyboard-pair">
      {([
        [labelA, dominant, gVoicing, 'G2 · G3 · B3 · D4'],
        [labelB, seventh, g7Voicing, 'G2 · G3 · B3 · D4 · F4'],
      ] as const).map(([label, chord, voicing, names]) => <div key={label[0]}>
        <h3>{label[0]}</h3>
        <ScrollRegion className="piano-wrap" label={tx('Example keyboard', '示例琴键')}>
          <div className="piano" role="group" aria-label={label[0]}><Piano example={{ chord, voicing }} /></div>
        </ScrollRegion>
        <p className="learn-caption">{names}</p>
      </div>)}
    </div>}
    {(progress.passed || heard(progress, seventhClips)) && <>
      <Choices showLabel label={['Which note did B add?', 'B 版新加了哪个音？']} items={nameOptions(['B', 'D', 'F', 'G'])}
        selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, passed: false, wrong: false })} />
      <Check progress={progress} patch={patch} correct={progress.choice === 'F'} disabled={!progress.choice}
        feedback={['Open the observation guide and compare the highlighted note names one at a time.', '可以打开观察指引，逐个对照两版高亮的音名。']}
        success={['G7 adds F to G–B–D. In C major, G7 is V7.', '在 G、B、D 上加 F 就得到 G7。在 C 大调里，它标为 V7。']} />
    </>}
  </>;
}

export function ResolveSeventh({ progress, patch }: StepProps) {
  const { tx } = useText();
  const ready = progress.passed || heard(progress, endingClips) || heard(progress, shortEndings);
  return <>
    <p>{tx('Both versions lead up to the same G7. Listen for what changes when the last chord changes.', '两版都走到同一个 G7。听听只换最后一格会有什么变化。')}</p>
    <ClipPlayer clips={endingClips} progress={progress} patch={patch} anonymous />
    <details><summary>{tx('Replay just the last two chords', '只重听最后两个和弦')}</summary>
      <ClipPlayer clips={shortEndings} progress={progress} patch={patch} anonymous />
    </details>
    {ready && <Choices showLabel label={['Which feels more final to you?', '你觉得哪一版更像收尾？']} items={[
      ['a', labelA], ['b', labelB], ['unsure', ['I can’t tell yet', '暂时听不出来']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice })} />}
    {ready && progress.choice && <>
      <div className="learn-harmony-pairs" aria-label={tx('The two endings', '两个结尾')}>
        <p className="learn-explanation">A · G7 → C</p><p className="learn-explanation">B · G7 → Am</p>
      </div>
      <Choices showLabel label={['Which version ends on I?', '哪一版结束在 I？']} items={[['a', labelA], ['b', labelB]]}
        selected={progress.selected ?? []} choose={(option) => patch({ selected: [option], passed: false, wrong: false })} />
      <Check progress={progress} patch={patch} correct={progress.selected?.[0] === 'a'} disabled={!progress.selected?.length}
        feedback={['Check the last slot: A ends on C, B ends on Am. In C major, the home chord I is C.', '看最后一格。A 停在 C，B 停在 Am。在 C 大调里，主和弦 I 是 C。']}
        success={['A is V7→I (G7→C). B is V7→vi (G7→Am).', 'A 是 V7→I（G7→C），B 是 V7→vi（G7→Am）。']} />
    </>}
  </>;
}

const dMajorSeventh = { tonic: 2, chords: chords('d0', 'd3', 'd4', 'd0') };

export function BuildSeventh(props: StepProps) {
  return <PracticeArea initial={dMajorSeventh} saved={props.progress.draft}
    onEdit={(draft) => props.patch({ draft, passed: false, wrong: false })}><SeventhExercise {...props} /></PracticeArea>;
}

function SeventhExercise({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const { state, data } = useLab();
  const third = state.prog[2];
  const chord = data.chords[2];
  useLayoutEffect(() => {
    lab.selectChord(lab.get().state.prog[2].uid, false);
  }, [lab]);
  const chordRight = chord.ext === 'b7' && chord.inv === 0 && third.id === 'd4';
  const noteRight = progress.choice === 'G';
  return <>
    <p>{tx('In D major, turn the third chord A into A7. Then pick the note you added.', '在 D 大调把第三格的 A 改成 A7，再选出新增的音名。')}</p>
    <div className="learn-edit-ending">
      <ol className="learn-tokens" aria-label={tx('First two chords', '前两格')}><li>D</li><li>G</li></ol>
      <label className="learn-field">{tx('Chord 3 · Chord quality', '第 3 格 · 和弦类型')}
        <select value={third.ext} onChange={(event) => {
          Sound.silence();
          lab.stop();
          lab.editChord(third.uid, { ext: event.currentTarget.value as Theory.Extension, inv: 0 });
        }}>
          {Theory.extOptions(chord.def).map((ext) => <option key={ext} value={ext}>{Theory.resolve({ id: third.id, ext }, data.key).name}</option>)}
        </select>
      </label>
      <ol className="learn-tokens" aria-label={tx('Last chord', '最后一格')}><li>D</li></ol>
    </div>
    <PlayPractice />
    <Keyboard />
    <Choices showLabel label={['Which note was added?', '新加了哪个音？']} items={nameOptions(noteNames)}
      selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, passed: false, wrong: false })} />
    <Check progress={progress} patch={patch} correct={chordRight && noteRight} disabled={!progress.choice}
      feedback={chordRight ? ['A7 is right. Compare A–C♯–E with the notes on the keyboard to find the added note.', 'A7 已经选对了。把 A、C♯、E 和键盘上的音对照一下，找出多出的音。']
        : noteRight ? ['G is the right note. Change the third chord to A7.', '新增音 G 答对了。把第三格改成 A7。']
          : ['Check both parts: choose A7 in slot 3, then compare its notes with A–C♯–E.', '两项都可以再检查一下。先在第三格选 A7，再把音名与 A、C♯、E 对照。']}
      success={['A7 adds G to A–C♯–E. A7→D is V7→I in D major.', 'A7 在 A、C♯、E 上加了 G。A7→D 就是 D 大调的 V7→I。']}
      model={['G7 keeps G–B–D and adds F. Use the same method to compare A with A7.', 'G7 保留 G、B、D，再加 F。换到 D 大调，用同样的方法对照 A 和 A7。']} />
  </>;
}
