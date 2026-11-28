import { useState } from 'react';
import { PATTERNS, Sound } from '../audio';
import type { Pattern } from '../audio';
import { useText } from '../i18n';
import { useLab, useLabActions } from '../lab';
import * as Theory from '../theory';
import { Check, ClipPlayer, PlayPractice, PracticeArea, chords, draftOf } from './Examine';
import type { Clip, StepProps } from './Examine';
import type { Draft, StepProgress } from './progress';
import { ProgressionBuilder, chordNameList } from './Transpose';

const blank: Draft = { tonic: 0, chords: [] };

export function MakeA(props: StepProps) {
  return <PracticeArea initial={blank} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, passed: false, wrong: false })}><ComposeA {...props} /></PracticeArea>;
}

function ComposeA({ progress, patch, present }: StepProps) {
  const { tx } = useText();
  const { state, data } = useLab();
  const lab = useLabActions();
  const fourBars = state.prog.length === 4 && data.spans.every((span) => span.beats === 4 && !span.restBeats);
  const diatonic = data.chords.every((chord) => chord.def.src === 'diatonic');
  const variety = new Set(state.prog.map(({ id }) => id)).size >= 3;
  return <>
    <p>{tx('Build four bars in C major. Use one chord per bar and at least three different Roman numerals.', '在 C 大调搭四小节，每格一个和弦，用到至少三个不同的级数。')}</p>
    <ProgressionBuilder present={present} inspect />
    <Check progress={progress} patch={patch} correct={fourBars && diatonic && variety} disabled={!state.prog.length}
      feedback={!fourBars ? ['Use four chords, each one bar long, without a rest between them.', '摆好四个各占一整小节的和弦，中间留空的地方也填上。'] : !diatonic ? ['Choose from Chords in the key for this version.', '用「调内和弦」里的选项搭这一版。'] : ['Add another distinct chord so that at least three Roman numerals are used.', '换进一个不同的和弦，凑到至少三个不同的级数。']}
      success={['Version A is saved. You’ll copy it and vary the ending next.', 'A 版已保存。下一步复制它，再换一个结尾。']}
      hint={['Try G followed by C if you want the ending to return home.', '如果想做一个回到主和弦的结尾，可以先试让 G 接到 C。']}
      model={['C–F–G–C is one example. It uses three distinct chords and fills four bars.', 'C–F–G–C 是一个例子。它用到三个不同的和弦，填满四小节。']}
      onPass={() => patch({ draft: draftOf(lab) })} />
  </>;
}

export function MakeB(props: StepProps) {
  const { tx } = useText();
  const a = props.previous('make-a');
  if (!a?.passed || !a.draft) return <p>{tx('Save version A in the first step, then come back to make its alternate ending.', '请先回到第一步保存 A 版，再来做第二个结尾。')}</p>;
  return <PracticeArea initial={a.draft} saved={props.progress.draft} onEdit={(draft) => props.patch({ draft, passed: false, wrong: false })}><ComposeB {...props} source={a.draft} /></PracticeArea>;
}

function ComposeB({ progress, patch, source }: StepProps & { source: Draft }) {
  const { tx } = useText();
  const lab = useLabActions();
  const { state, data } = useLab();
  const last = state.prog[3];
  return <>
    <p>{tx('Version B starts as a copy of A. Leave the first three chords and change only the fourth.', 'B 版从 A 版复制而来。保留前三格，只换第 4 格。')}</p>
    <div className="learn-edit-ending">
      <ol className="learn-tokens" aria-label={tx('First three chords', '前三个和弦')}>{data.chords.slice(0, 3).map((chord, i) => <li key={i}>{chord.name}</li>)}</ol>
      <label className="learn-field">{tx('Chord 4 · Chord', '第 4 格 · 和弦')}
        <select value={last.id} onChange={(event) => { Sound.silence(); lab.stop(); lab.editChord(last.uid, { id: event.currentTarget.value, ext: 'triad', inv: 0 }); }}>
          {Theory.DEFS.major.filter(({ src }) => src === 'diatonic').map(({ id }) => {
            const chord = Theory.resolve({ id }, data.key);
            return <option key={id} value={id}>{chord.text} · {chord.name}</option>;
          })}
        </select>
      </label>
    </div>
    <PlayPractice loop />
    <Check progress={progress} patch={patch} correct={last.id !== source.chords[3].id}
      feedback={['Choose a different fourth chord from the one in version A.', '第 4 格要选一个和 A 版不同的和弦。']}
      success={['Version B is saved. The first three bars match; only the last chord changed.', 'B 版已保存。前三小节相同，第四格换了一个和弦。']}
      onPass={() => patch({ draft: draftOf(lab) })} />
  </>;
}

export function workClips(a?: StepProgress, b?: StepProgress): Clip[] {
  if (!a?.passed || !a.draft || !b?.passed || !b.draft) return [];
  return [
    { id: 'a', label: ['version A', 'A 版'], draft: a.draft },
    { id: 'b', label: ['version B', 'B 版'], draft: b.draft },
  ];
}

export function ChooseVersion({ progress, patch, previous, present }: StepProps) {
  const { tx } = useText();
  const clips = workClips(previous('make-a'), previous('make-b'));
  const [explore, setExplore] = useState(false);
  if (!clips.length) return <p>{tx('Save versions A and B in the first two steps to compare them here.', '请先在前两步保存 A 版和 B 版，再回来比较。')}</p>;
  const read = progress.passed || progress.visual || (progress.listened?.length ?? 0) >= 2;
  const changed = clips.map(({ draft }) => chordNameList(draft.tonic, draft.chords)[3]);
  const readReason = Boolean(progress.reason && (progress.reason !== 'other' || progress.reasonNote?.trim()));
  const answer = progress.closing === 'b' ? clips[1].draft : clips[0].draft;

  return <>
    <p>{tx('Play the two versions. Try both with Loop playback and once with it off. Decide how you would use each ending.', '试听两个版本。打开循环听一遍，再关掉循环听一遍，然后给两个结尾选用途。')}</p>
    <ClipPlayer clips={clips} progress={progress} patch={patch} showNumerals={progress.passed} loopable />
    {read && <div className="learn-finish-form">
      {([
        ['closing', ['Which version would you use to close the phrase?', '用哪一版收尾？']],
        ['looping', ['Which version would you use to keep it going?', '用哪一版继续循环？']],
      ] as const).map(([field, label]) => <label className="learn-field" key={field}>{tx(label[0], label[1])}
        <select value={progress[field] ?? ''} onChange={(event) => patch({ [field]: event.currentTarget.value, passed: false, wrong: false })}>
          <option value="">{tx('Choose a version', '选择版本')}</option><option value="a">{tx('Version A', 'A 版')}</option><option value="b">{tx('Version B', 'B 版')}</option>
        </select>
      </label>)}
      <label className="learn-field">{tx('Which slot changed?', '哪一格换了和弦？')}
        <select value={progress.choice ?? ''} onChange={(event) => patch({ choice: event.currentTarget.value, passed: false, wrong: false })}>
          <option value="">{tx('Choose a slot', '选择一格')}</option>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="learn-field">{tx('What did you notice about the ending?', '你在结尾处听到或观察到了什么？')}
        <select value={progress.reason ?? ''} onChange={(event) => patch({ reason: event.currentTarget.value, passed: false, wrong: false })}>
          <option value="">{tx('Choose a reason', '选择理由')}</option>
          <option value="settled">{tx('One ending felt more settled', '有一个结尾感觉更安定')}</option>
          <option value="forward">{tx('One ending made me expect another chord', '有一个结尾感觉还要接下去')}</option>
          <option value="similar">{tx('The endings felt similar to me', '我感觉两个结尾很像')}</option>
          <option value="other">{tx('Describe it in my own words', '用自己的话描述')}</option>
        </select>
      </label>
      {progress.reason === 'other' && <label className="learn-field">{tx('Your description', '你的描述')}
        <textarea value={progress.reasonNote ?? ''} maxLength={240} rows={2} onChange={(event) => patch({ reasonNote: event.currentTarget.value, passed: false, wrong: false })} />
      </label>}
      <Check progress={progress} patch={patch} disabled={!progress.closing || !progress.looping || !progress.choice || !readReason} correct={progress.choice === '4'}
        feedback={['Compare the two rows one slot at a time. Which position has two different chord names?', '从左到右逐格比较两行。哪一格的和弦名不同？']}
        success={[`You changed the fourth chord from ${changed[0]} to ${changed[1]}. Both versions are ready to replay.`, `你把第四格从 ${changed[0]} 换成 ${changed[1]}。两版都可以随时重听。`]} />
    </div>}
    {progress.passed && <details onToggle={(event) => setExplore(event.currentTarget.open)}><summary>{tx('Try one more change', '再试一种变化')}</summary>
      {explore && <PracticeArea initial={answer}><Explore present={present} /></PracticeArea>}
    </details>}
  </>;
}

function Explore({ present }: { present: boolean }) {
  const { tx, tr } = useText();
  const { state } = useLab();
  const lab = useLabActions();
  return <div className="learn-builder">
    <p>{tx('Try a different pattern, move a chord’s start to make a rest, or load the example where F becomes Fm.', '换一种伴奏，挪动和弦起点来加休止，或者载入 F 变成 Fm 的例子。')}</p>
    <div className="learn-actions">
      <label className="learn-field">{tr('Pattern')}
        <select value={state.pattern} onChange={(event) => { Sound.silence(); lab.stop(); lab.configure({ pattern: event.currentTarget.value as Pattern }); }}>
          {PATTERNS.map((pattern, i) => <option key={pattern} value={pattern}>{tr(['Sustained', 'Pulse on each beat', 'Arpeggio', 'Bass + chords'][i])}</option>)}
        </select>
      </label>
      <button type="button" className="btn" onClick={() => { Sound.silence(); lab.stop(); lab.load(chords('d0', 'd3', 'iv', 'd0'), 'major', 0); }}>{tx('Load the F → Fm example', '载入 F → Fm 的例子')}</button>
    </div>
    <ProgressionBuilder present={present} inspect clear={false} />
  </div>;
}
