import { useState } from 'react';
import { Sound } from '../audio';
import { PRESETS, toInsts } from '../data';
import { useText } from '../i18n';
import { Inspector, PaletteChords } from '../Inspector';
import { useLab, useLabActions } from '../lab';
import type { Timing } from '../lab';
import * as Theory from '../theory';
import { Timeline } from '../Timeline';
import { Check, Choices, ClipPlayer, ContinueExercise, PlayPractice, PracticeArea } from './Examine';
import type { Clip, StepProps } from './Examine';

const axis = PRESETS[0];
const fifties = PRESETS[1];
const axisDraft = { tonic: 0, chords: toInsts(axis.prog) };
const markers = ['I', 'V', 'vi', 'IV'];
const keyIds = ['d0', 'd4', 'd5', 'd3'];
const examples: Clip[] = [
  { id: 'axis', label: ['Axis', '流行四和弦'], draft: axisDraft },
  { id: 'fifties', label: ['1950s', '五十年代进行'], draft: { tonic: 0, chords: toInsts(fifties.prog) } },
];

export function ComparePresets({ progress, patch }: StepProps) {
  const { tx } = useText();
  const ready = progress.passed || progress.visual || (progress.listened?.length ?? 0) >= 2;
  return <>
    <p>{tx('Play both library examples once. Then try Loop playback and listen to what happens at the end of each pass.', '先各播一次曲库里的两个例子，再开启循环，听每一轮尾巴接回开头的感觉。')}</p>
    <ClipPlayer clips={examples} progress={progress} patch={patch} loopable showNumerals={progress.passed} />
    {ready && <>
      <p>{tx('Name the chords you see in both rows. Then pick the last chord of Axis first, followed by the last chord of 1950s.', '先念一遍两行共有的和弦，再选出两组的最后一个和弦。请按「流行四和弦」「五十年代进行」的顺序选。')}</p>
      <Choices label={['Last chords', '最后的和弦']} items={[
        ['f-g', ['F, then G', '先 F，后 G']], ['g-f', ['G, then F', '先 G，后 F']], ['same', ['Both end on C', '都停在 C']],
      ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice, passed: false, wrong: false })} />
      <Check progress={progress} patch={patch} correct={progress.choice === 'f-g'} disabled={!progress.choice}
        feedback={['Check the fourth position in each row. The two rows use the same four chord names.', '看每行的第 4 格。两行用的是同样四个和弦。']}
        success={['Axis ends on F; 1950s ends on G. Both use C, G, Am, and F.', '流行四和弦停在 F，五十年代进行停在 G。两组都用了 C、G、Am、F。']}
        model={['Read the fourth box on the first row (F), then the fourth box on the second row (G).', '先读第一行的第 4 格 F，再读第二行的第 4 格 G。']} />
    </>}
    {progress.passed && <p className="learn-explanation">{tx('In these examples, uppercase Roman numerals mark major chords and lowercase ones mark minor chords. The number gives the chord’s place in the key.', '在这两个例子里，大写罗马数字表示大三和弦，小写表示小三和弦。数字表示和弦在调里的位置。')}</p>}
  </>;
}

export function ChangeKey(props: StepProps) {
  return <PracticeArea initial={axisDraft} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, passed: false })}><KeyActivity {...props} /></PracticeArea>;
}

function KeyActivity({ progress, patch }: StepProps) {
  const { tx } = useText();
  const lab = useLabActions();
  const { data, state } = useLab();
  return <>
    <p>{tx('The first chord of Axis in C major is C. What will happen to that chord when you switch to D major?', '流行四和弦在 C 大调里从 C 开始。换到 D 大调，第一个和弦还叫 C 吗？')}</p>
    <Choices label={['Predict the first chord', '预测第一个和弦']} items={[
      ['same', ['Still C', '还是 C']], ['changes', ['It changes', '会变']], ['unsure', ['I’m not sure yet', '暂时不确定']],
    ]} selected={[progress.choice ?? '']} choose={(choice) => patch({ choice })} />
    {progress.choice && <>
      <label className="learn-field">{tx('Key', '调性')}
        <select value={state.tonic} onChange={(event) => { Sound.silence(); lab.stop(); lab.setKey(Number(event.currentTarget.value)); }}>
          <option value={0}>{tx('C major', 'C 大调')}</option><option value={2}>{tx('D major', 'D 大调')}</option>
        </select>
      </label>
      <div className="learn-key-compare">
        <span>{tx('C major', 'C 大调')}</span><ol className="learn-tokens">{['C', 'G', 'Am', 'F'].map((name, i) => <li key={name}>{name}<small>{markers[i]}</small></li>)}</ol>
        {state.tonic === 2 && <><span>{tx('D major', 'D 大调')}</span><ol className="learn-tokens">{data.chords.map((chord, i) => <li key={i}>{chord.name}<small>{chord.text}</small></li>)}</ol></>}
      </div>
      <PlayPractice />
    </>}
    <ContinueExercise ready={state.tonic === 2} progress={progress} patch={patch}>
      {state.tonic === 2 && <p className="learn-explanation">{tx('The names changed to D, A, Bm, G. Both rows still use I–V–vi–IV.', '和弦名变成 D、A、Bm、G，两行的级数都还是 I–V–vi–IV。')}</p>}
    </ContinueExercise>
  </>;
}

export function ProgressionBuilder({ present, add = true, inspect = false, clear = true }: { present: boolean; add?: boolean; inspect?: boolean; clear?: boolean }) {
  const { tx } = useText();
  const { state } = useLab();
  const lab = useLabActions();
  const [preview, setPreview] = useState<Timing | null>(null);
  return <div className="learn-builder">
    <div className="learn-actions">
      <PlayPractice />
      {clear && <button type="button" className="btn ghost" disabled={!state.prog.length} onClick={() => { Sound.silence(); lab.clear(); }}>{tx('Clear progression', '清空进行')}</button>}
    </div>
    <p className="visually-hidden" id="laneHelp">{tx('Select a chord to edit it. Add chords from the palette. Each chord has a remove button.', '选中一个和弦即可编辑，从和弦区添加和弦。每个和弦都有删除按钮。')}</p>
    <p className="visually-hidden" id="laneNote">{tx('The exercise uses whole bars.', '本步练习使用整小节。')}</p>
    <Timeline present={present} preview={preview} onPreview={setPreview} />
    {add && <div className="learn-palette">
      <h3 id="learn-diatonic">{tx('Chords in the key', '调内和弦')}</h3>
      <div className="pal" role="group" aria-labelledby="learn-diatonic"><PaletteChords diatonic /></div>
    </div>}
    {inspect && state.prog.length > 0 && <details><summary>{tx('Edit the selected chord', '编辑选中的和弦')}</summary><div className="inspector"><Inspector /></div></details>}
  </div>;
}

export function BuildInKey(props: StepProps) {
  const initial = { tonic: props.progress.variant ? 5 : 7, chords: [] };
  return <PracticeArea initial={initial} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, passed: false, wrong: false })}><BuildActivity {...props} /></PracticeArea>;
}

function BuildActivity({ progress, patch, present }: StepProps) {
  const { tx } = useText();
  const { state, data } = useLab();
  const key = data.key.name;
  const firstMismatch = keyIds.findIndex((id, i) => state.prog[i]?.id !== id);
  const feedback = firstMismatch >= 0 ? [
    `Look at slot ${firstMismatch + 1}. Find ${markers[firstMismatch]} in the chord palette.`,
    `看第 ${firstMismatch + 1} 格。在调内和弦区找到 ${markers[firstMismatch]}。`,
  ] as const : ['Keep just the four requested chords.', '只保留要求的四个和弦。'] as const;
  const names = data.chords.map((chord) => chord.name).join('–');
  return <>
    <p>{tx(`Start with an empty progression in ${key} major. Add I–V–vi–IV in that order.`, `从空白的 ${key} 大调开始，按顺序添加 I–V–vi–IV。`)}</p>
    <ProgressionBuilder present={present} inspect />
    <Check progress={progress} patch={patch} correct={firstMismatch < 0 && state.prog.length === keyIds.length} disabled={!state.prog.length}
      feedback={feedback} success={[`You built I–V–vi–IV in ${key} major: ${names}.`, `你在 ${key} 大调搭出了 I–V–vi–IV，就是 ${names}。`]}
      hint={['Read the numeral labels in the chord palette. Start with the button labeled I.', '看调内和弦按钮上的罗马数字，先添加标着 I 的那一个。']}
      model={['In D major, I–V–vi–IV spells D–A–Bm–G. In any major key, find the chord with each numeral in order.', '在 D 大调，I–V–vi–IV 是 D–A–Bm–G。换到新大调，仍然依次找这四个级数。']}
      retry={() => patch({ variant: progress.variant ? 0 : 1, draft: undefined, attempts: 0, wrong: false })} />
  </>;
}

export function chordNameList(tonic: number, progression: ReturnType<typeof toInsts>) {
  const key = Theory.makeKey(tonic, 'major');
  return progression.map((chord) => Theory.resolve(chord, key).name);
}
