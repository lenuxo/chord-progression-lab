import { useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { CircleStats, CircleStatus, VoiceStats, VoiceTableRows } from './Analysis';
import { Circle, Piano, PianoStatus, Tension, VoiceGraph } from './Charts';
import type { PlayedCircle } from './Charts';
import { meterCounts } from './data';
import { useText } from './i18n';
import { Inspector, PaletteChords, PaletteHint } from './Inspector';
import { lab, slotIndex, TABS, useLab } from './lab';
import type { Tab, Timing } from './lab';
import { timeLabels } from './labels';
import { PresetList, Quiz } from './Practice';
import { Timeline } from './Timeline';
import { ModelNotes } from './ModelNotes';
import { Transport } from './Transport';
import { ScrollRegion } from './ui';

function focusPanel(id: string) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: 'start' });
}

export function Page({ present }: { present: boolean }) {
  const { state, data } = useLab();
  const { tx, tr } = useText();
  const [played, setPlayed] = useState<PlayedCircle | null>(null);
  const [timingPreview, setTimingPreview] = useState<Timing | null>(null);
  const counts = meterCounts(data.meter);
  const scrollRevision = data;
  const current = state.playing ? state.current : slotIndex(state.prog, state.selected);
  const tension = data.chords[current]?.tension;
  const restAt = state.playing ? slotIndex(state.prog, state.currentRest) : -1;
  const tensionText =
    restAt >= 0
      ? tr('Rest before chord {n}', { n: restAt + 1 })
      : tension === undefined
        ? ''
        : tr(
            state.playing ? 'Playing chord {n}, {chord}: tension {value}' : 'Chord {n}, {chord}: tension {value}',
            {
              n: current + 1,
              chord: data.chords[current].text,
              value: tension,
            },
          );
  const total = timingPreview
    ? [...timingPreview.beats, ...timingPreview.rests].reduce((sum, beats) => sum + beats, 0)
    : data.totalBeats;
  const countText = timeLabels(tr, data.meter.beats.length).count(state.prog.length, total);

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const i = TABS.indexOf(event.target.id.replace('tabbtn-', '') as Tab);
    if (i < 0) return;
    const n = TABS.length;
    const indices: Record<string, number> = {
      ArrowRight: (i + 1) % n,
      ArrowLeft: (i + n - 1) % n,
      Home: 0,
      End: n - 1,
    };
    const next = indices[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = TABS[next];
    lab.configure({ tab });
    event.currentTarget.querySelector<HTMLButtonElement>(`#tabbtn-${tab}`)?.focus();
  }

  return (
    <main id="main" tabIndex={-1}>
      <Transport />
      <section className="card controls builder" aria-labelledby="h-prog">
        <div className="panel-head">
          <h2 id="h-prog" tabIndex={-1}>{tx('Your Progression', '你的和弦进行')}</h2>
          <p className="card-sub" id="count">
            {countText}
          </p>
          <div className="actions">
            <button type="button" className="btn" id="suggest" onClick={lab.suggest}>
              {tx('Suggest one', '推荐一个')}
            </button>
            <button type="button" className="btn" id="clear" onClick={lab.clear}>
              {tx('Clear', '清空')}
            </button>
          </div>
        </div>
        <div className="beat-strip">
          <p className="beat-caption">
            <strong id="beatMeter">{data.meter.id}</strong>{' '}
            <span id="beatCount">
              {tr('{kind}. Count: {counts}', {
                kind: tr(data.meter.kind),
                counts: counts.map((c) => c.text).join(' '),
              })}
            </span>
          </p>
          <ol className="beats" id="beats" aria-hidden="true">
            <BeatGroups counts={counts} />
          </ol>
        </div>
        <Timeline present={present} preview={timingPreview} onPreview={setTimingPreview} />
        <p className="visually-hidden" id="laneHelp">
          {tx(
            "Each chord and rest is a button: select it to change it in the Chord panel. Pointer users can drag a chord's right edge to change how long it plays, which moves the chords after it, or its left edge to move only where it starts, which leaves a rest of silence before it. The Length and Starts sliders in the Chord panel do the same. To fill a rest, select it and pick a chord from the palette, or drop a chord onto it.",
            '每个和弦和休止都可选中，并在「和弦」面板编辑。拖动和弦右边缘可以改变时值，后续和弦也会移动。拖动左边缘只改变起拍，起拍推迟时会留下休止。「时值」和「起拍」滑块也能进行这两项操作。要填补休止，请先选中休止再从和弦列表点选，或直接拖入一个和弦。',
          )}
        </p>
        {(state.selected !== null || state.selectedRest !== null) && (
          <div className="workbench-mobile-action">
            <button type="button" className="btn" onClick={() => focusPanel('h-chord')}>
              {state.selectedRest !== null ? tx('Edit selected rest', '编辑选中的休止') : tx('Edit selected chord', '编辑选中的和弦')}
            </button>
          </div>
        )}
        <div className="tension">
          <div className="tension-head">
            <span className="control-label">{tx('Tension curve', '张力曲线')}</span>
            <span id="tensionNow">{tensionText}</span>
          </div>
          <div className="tension-axis" aria-hidden="true">
            <span>{tx('pull', '紧张')}</span>
            <span>{tx('rest', '稳定')}</span>
          </div>
          <Tension
            present={present}
            label={tx(
              "Tension curve, one point per chord; the point's shape shows the chord's function, as on the circle of fifths. Each point is a button that selects its chord and plays it. Each chord's tension value is also in the Chord panel and in the table under Voice Leading.",
              '张力曲线，每个点对应一个和弦。与五度圈一样，点的形状表示和弦功能。按下一个点可选中并试听和弦。每个和弦的张力分数也列在「和弦」面板和「声部进行」表格中。',
            )}
          />
        </div>
        <div className="palette">
          <h3 id="h-diatonic">{tx('Chords in the key', '调内和弦')}</h3>
          <div className="pal" id="palDiatonic" role="group" aria-labelledby="h-diatonic">
            <PaletteChords diatonic />
          </div>
          <h3 id="h-extra">{tx('Borrowed and chromatic', '借用与变化和弦')}</h3>
          <div className="pal" id="palExtra" role="group" aria-labelledby="h-extra">
            <PaletteChords />
          </div>
          <p className="hint" id="palHint">
            <PaletteHint />
          </p>
        </div>
      </section>
      <section className="card visual-card" aria-labelledby="h-keys">
        <div className="panel-head">
          <h2 id="h-keys">{tx('Keyboard', '键盘')}</h2>
          <p className="card-sub" id="pianoNow">
            <PianoStatus />
          </p>
        </div>
        <ScrollRegion className="piano-wrap" label="Piano keyboard" revision={scrollRevision}>
          <div
            className="piano"
            id="piano"
            role="group"
            aria-label={tx('Piano keyboard from C2 to E6', '从 C2 到 E6 的钢琴键盘')}
          >
            <Piano />
          </div>
        </ScrollRegion>
        <p className="hint">
          {tx(
            'Keys with a name label are the notes of the chord; the darkest shaded key is the bass note. Click or press any key to hear it.',
            '标有音名的琴键是当前的和弦音，底色最深的是低音。点击或按下琴键即可试听。',
          )}
        </p>
      </section>
      <div className="grid-2">
        <section className="card controls" aria-labelledby="h-chord">
          <div className="panel-head">
            <h2 id="h-chord" tabIndex={-1}>{tx('Chord', '和弦')}</h2>
            <div className="workbench-mobile-action">
              <button type="button" className="btn ghost" onClick={() => focusPanel('h-prog')}>
                {tx('Back to progression', '返回和弦进行')}
              </button>
            </div>
          </div>
          <div className="inspector" id="inspector">
            <Inspector />
          </div>
        </section>
        <section className="card visual-card" aria-labelledby="h-circle">
          <div className="panel-head">
            <h2 id="h-circle">{tx('Circle of Fifths', '五度圈')}</h2>
            <div
              className="presets"
              role="group"
              aria-label={tx('What a click on the circle does', '点击五度圈时的操作')}
            >
              <button
                type="button"
                className="chip"
                data-cof="play"
                aria-pressed={state.circleClick === 'play'}
                onClick={() => lab.configure({ circleClick: 'play' })}
              >
                {tx('Play only', '仅试听')}
              </button>
              <button
                type="button"
                className="chip"
                data-cof="key"
                aria-pressed={state.circleClick === 'key'}
                onClick={() => lab.configure({ circleClick: 'key' })}
              >
                {tx('Play + change key', '试听并切换调性')}
              </button>
            </div>
            <label className="check">
              <input
                type="checkbox"
                id="cofShow"
                checked={state.circlePath}
                onChange={(e) => lab.configure({ circlePath: e.currentTarget.checked })}
              />
              {tx(' Show your progression', ' 显示和弦进行')}
            </label>
          </div>
          <div className="circle-box">
            <ScrollRegion className="circle-scroll" label="Circle of fifths" revision={scrollRevision}>
              <Circle present={present} onPlayed={setPlayed} />
            </ScrollRegion>
            <p className="card-sub" id="cofPlayed" role="status">
              <CircleStatus played={played} />
            </p>
            <ul className="legend" role="list" aria-label={tx('Circle of fifths key', '五度圈图例')}>
              <li className="lg">
                <span
                  className="lg-wash"
                  style={{ '--key': 'var(--accent)' } as CSSProperties}
                  aria-hidden="true"
                />
                <span>
                  {tx(
                    'Shaded wedges: the chords of the key, with their numerals; darkest: the key itself, named in the middle',
                    '有底色的扇区表示调内和弦及其罗马数字。底色最深的是当前调，调名标在圆心。',
                  )}
                </span>
              </li>
              <li className="lg" data-cof-path="" hidden={!state.circlePath}>
                <span
                  className="lg-dot"
                  style={{ '--key': 'var(--text-primary)' } as CSSProperties}
                  aria-hidden="true"
                />
                <span>
                  {tx(
                    "Marks on the wedges: your chords' roots; the shape shows function: circle tonic, square predominant, diamond dominant, triangle borrowed or chromatic",
                    '扇区上的标记表示和弦根音。圆形代表主功能，方形代表属前功能，菱形代表属功能，三角形代表借用或变化和弦。',
                  )}
                </span>
              </li>
              <li className="lg" data-cof-path="" hidden={!state.circlePath}>
                <span
                  className="lg-key"
                  style={{ '--key': 'var(--text-primary)' } as CSSProperties}
                  aria-hidden="true"
                />
                <span>
                  {tx('Arrows: how the roots move from chord to chord', '箭头表示相邻和弦的根音走向。')}
                </span>
              </li>
              <li className="lg" data-cof-path="" hidden={!state.circlePath}>
                <span
                  className="lg-dot hollow now"
                  style={{ '--key': 'var(--accent)' } as CSSProperties}
                  aria-hidden="true"
                />
                <span>
                  {tx(
                    'Larger mark with a thick blue outline: the chord now playing',
                    '带粗蓝色边框的大标记表示正在播放的和弦。',
                  )}
                </span>
              </li>
            </ul>
            <div id="circleStats">
              <CircleStats />
            </div>
          </div>
        </section>
      </div>
      <section className="card visual-card" aria-labelledby="h-vl">
        <div className="panel-head">
          <h2 id="h-vl">{tx('Voice Leading', '声部进行')}</h2>
          <div className="presets" role="group" aria-label={tx('Voicing', '和弦配置')}>
            <button
              type="button"
              className="chip"
              data-voicing="smooth"
              aria-pressed={state.voicing === 'smooth'}
              onClick={() => lab.configure({ voicing: 'smooth' })}
            >
              {tx('Smooth', '平滑')}
            </button>
            <button
              type="button"
              className="chip"
              data-voicing="block"
              aria-pressed={state.voicing === 'block'}
              onClick={() => lab.configure({ voicing: 'block' })}
            >
              {tx('Block', '柱式')}
            </button>
          </div>
        </div>
        <ul className="legend" role="list" aria-label={tx('Line and marker key', '线条与标记图例')}>
          <li className="lg">
            <span
              className="lg-key thick"
              style={{ '--key': 'var(--vl-hold)' } as CSSProperties}
              aria-hidden="true"
            />
            <span>{tx('Common tone held: thick grey line', '共同音保留：灰色粗线。')}</span>
          </li>
          <li className="lg">
            <span className="lg-key" style={{ '--key': 'var(--vl-step)' } as CSSProperties} aria-hidden="true" />
            <span>
              {tx('Step of 1 or 2 semitones: thin solid blue line', '级进 1 或 2 个半音：蓝色细实线。')}
            </span>
          </li>
          <li className="lg">
            <span
              className="lg-key dashed"
              style={{ '--key': 'var(--vl-leap)' } as CSSProperties}
              aria-hidden="true"
            />
            <span>{tx('Leap of 3 or more: dashed orange line', '跳进 3 个及以上半音：橙色虚线。')}</span>
          </li>
          <li className="lg">
            <span
              className="lg-sq"
              style={{ '--key': 'var(--text-primary)' } as CSSProperties}
              aria-hidden="true"
            />
            <span>{tx('Bass note: hollow square', '低音：空心方块。')}</span>
          </li>
          <li className="lg">
            <span
              className="lg-dot"
              style={{ '--key': 'var(--text-primary)' } as CSSProperties}
              aria-hidden="true"
            />
            <span>{tx('Upper voice: filled dot', '上方声部：实心圆点。')}</span>
          </li>
          <li className="lg">
            <span
              className="lg-dot hollow now"
              style={{ '--key': 'var(--accent)' } as CSSProperties}
              aria-hidden="true"
            />
            <span>
              {tx(
                'Chord now playing or just clicked: thick blue outline on its notes, bold name',
                '正在播放或刚点选的和弦：音符带粗蓝色边框，和弦名加粗。',
              )}
            </span>
          </li>
        </ul>
        <p className="hint">
          {tx(
            'Each column is one chord. Click a note to hear it, or click anywhere else in a column (or Tab to it and press Enter) to hear the whole chord. Numbers along the bottom count how many semitones the upper voices moved.',
            '每一列对应一个和弦。点击单个音符可试听该音，点击列内的其他位置可试听整个和弦，也可按 Tab 聚焦该列后按 Enter。下方数字表示上方声部移动的半音数。',
          )}
        </p>
        <ScrollRegion className="vl-wrap" label="Voice-leading graph" revision={scrollRevision}>
          <VoiceGraph present={present} />
        </ScrollRegion>
        <div id="vlStats">
          <VoiceStats />
        </div>
        <details className="table-view">
          <summary>{tx('Show the chords and voicings as a table', '以表格查看和弦与声部配置')}</summary>
          <div className="table-scroll">
            <table id="vlTable">
              <caption className="visually-hidden">
                {tx(
                  "Each chord's length, tension and notes from the bass up, and how far the upper voices move into it",
                  '各和弦的时值、张力、从低音向上排列的音符，以及上方声部进入该和弦时移动的距离',
                )}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{tx('Chord no.', '和弦序号')}</th>
                  <th scope="col">{tx('Chord', '和弦')}</th>
                  <th scope="col">{tx('Function', '和声功能')}</th>
                  <th scope="col" className="num">
                    {tx('Rest before (beats)', '前置休止（拍）')}
                  </th>
                  <th scope="col">{tx('Starts', '起拍')}</th>
                  <th scope="col" className="num">
                    {tx('Length (beats)', '时值（拍）')}
                  </th>
                  <th scope="col" className="num">
                    {tx('Tension', '张力')}
                  </th>
                  <th scope="col">{tx('Bass', '低音')}</th>
                  <th scope="col">{tx('Upper voices, low to high', '上方声部（从低到高）')}</th>
                  <th scope="col" className="num">
                    {tx('Upper-voice motion (semitones)', '上方声部移动（半音）')}
                  </th>
                  <th scope="col" className="num">
                    {tx('Common tones held', '保留的共同音')}
                  </th>
                </tr>
              </thead>
              <tbody>
                <VoiceTableRows />
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <section className="card controls tabs-panel" aria-labelledby="h-explore">
        <h2 id="h-explore">{tx('Listen and Practice', '试听与练习')}</h2>
        <div className="tablist" role="tablist" aria-labelledby="h-explore" onKeyDown={handleTabKey}>
          <button
            type="button"
            role="tab"
            id="tabbtn-library"
            aria-controls="tab-library"
            aria-selected={state.tab === 'library'}
            tabIndex={state.tab === 'library' ? 0 : -1}
            onClick={() => lab.configure({ tab: 'library' })}
          >
            {tx('Library', '和弦进行库')}
          </button>
          <button
            type="button"
            role="tab"
            id="tabbtn-cadences"
            aria-controls="tab-cadences"
            aria-selected={state.tab === 'cadences'}
            tabIndex={state.tab === 'cadences' ? 0 : -1}
            onClick={() => lab.configure({ tab: 'cadences' })}
          >
            {tx('Cadences', '终止式')}
          </button>
          <button
            type="button"
            role="tab"
            id="tabbtn-quiz"
            aria-controls="tab-quiz"
            aria-selected={state.tab === 'quiz'}
            tabIndex={state.tab === 'quiz' ? 0 : -1}
            onClick={() => lab.configure({ tab: 'quiz' })}
          >
            {tx('Ear training', '听力训练')}
          </button>
        </div>
        <div
          id="tab-library"
          className="tabpanel"
          role="tabpanel"
          aria-labelledby="tabbtn-library"
          tabIndex={0}
          hidden={state.tab !== 'library'}
        >
          <PresetList kind="p" />
        </div>
        <div
          id="tab-cadences"
          className="tabpanel"
          role="tabpanel"
          aria-labelledby="tabbtn-cadences"
          tabIndex={0}
          hidden={state.tab !== 'cadences'}
        >
          <PresetList kind="c" />
        </div>
        <div
          id="tab-quiz"
          className="tabpanel"
          role="tabpanel"
          aria-labelledby="tabbtn-quiz"
          tabIndex={0}
          hidden={state.tab !== 'quiz'}
        >
          <Quiz />
        </div>
      </section>
      <ModelNotes />
    </main>
  );
}

function BeatGroups({ counts }: { counts: ReturnType<typeof meterCounts> }) {
  const {
    state,
    data: { meter },
  } = useLab();
  return meter.beats.map((_, beat) => (
    <li className="beat-group" key={beat}>
      {counts.map(
        (count, i) =>
          count.beat === beat && (
            <span
              key={i}
              className={`pulse${count.start ? ' start' : ''}${count.start && (beat === 0 || meter.strong.includes(beat)) ? ' strong' : ''}${state.playing && state.pulse === i ? ' now' : ''}`}
            >
              <i />
              <b>{count.text}</b>
            </span>
          ),
      )}
    </li>
  ));
}
