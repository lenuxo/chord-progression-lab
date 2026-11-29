import { Fragment, createContext, useContext } from 'react';
import type { ReactNode } from 'react';

export type Language = 'en' | 'zh-CN';
export const LanguageContext = createContext<Language>('en');

const zh: Record<string, string> = {
  Play: '播放',
  'Simple quadruple': '单四拍子',
  'quarter notes': '四分音符为一拍',
  Bass: '低音',
  Voicing: '和弦配置',
  Smooth: '平滑',
  Block: '柱式',
  'Piano keyboard': '钢琴键盘',
  Chord: '和弦',
  'Circle of fifths': '五度圈',
  'Voice-leading graph': '声部进行图',
  Starts: '起拍',
  Cadences: '终止式',
  Tonic: '主功能',
  Predominant: '属前功能',
  Dominant: '属功能',
  'Home. It sounds stable and finished.': '主功能像归家，听起来稳定，有结束感。',
  'Moves away from home and sets up the dominant.': '离开主功能，为属和弦作准备。',
  'Builds tension that wants to resolve to the tonic.': '积累张力，倾向于解决到主和弦。',
  root: '根音',
  '2nd': '二音',
  '3rd': '三音',
  '4th': '四音',
  '5th': '五音',
  '6th': '六音',
  '7th': '七音',
  '9th': '九音',
  major: '大调',
  minor: '小调',
  'No sharps or flats': '无升降号',
  '{n} sharp': '{n} 个升号',
  '{n} sharps': '{n} 个升号',
  '{n} flat': '{n} 个降号',
  '{n} flats': '{n} 个降号',
  'bar {bar}, beat {beat}': '第 {bar} 小节第 {beat} 拍',
  'Bar {bar}, beat {beat}': '第 {bar} 小节第 {beat} 拍',
  '{n} beat': '{n} 拍',
  '{n} beats': '{n} 拍',
  '{n} bar': '{n} 小节',
  '{n} bars': '{n} 小节',
  '{n} chord': '{n} 个和弦',
  '{n} chords': '{n} 个和弦',
  '{beats}, {bars}': '{beats}（{bars}）',
  '{beats}, {bars} and {extra}': '{beats}（{bars}又 {extra}）',
  '{note} = {tempo} BPM': '{note} = 每分钟 {tempo} 拍',
  'dotted quarter notes': '附点四分音符为一拍',
  Stop: '停止',
  '{kind}. Count: {counts}': '{kind}。计拍：{counts}',
  Ton: '主',
  Pre: '属前',
  Dom: '属',
  Bor: '借用',
  Harm: '和声',
  Dor: '多利亚',
  Pic: '皮卡第',
  Neap: '那不勒斯',
  borrowed: '借用',
  'harmonic minor': '和声小调',
  'Dorian IV': '多利亚 IV',
  Picardy: '皮卡第',
  'V of {target}': '{target} 的属和弦',
  Rest: '休止',
  '16 chords is the limit': '最多 16 个和弦',
  'Drop or pick a chord here': '拖入或点选和弦',
  ', before chord {n}': '，第 {n} 个和弦之前',
  'Remove the rest before chord {n}': '移除第 {n} 个和弦前的休止',
  'Remove this rest; the chords after it move earlier': '移除休止，后续和弦提前',
  'Chord {n}': '第 {n} 个和弦',
  ', tension {value}': '，张力 {value}',
  'Remove chord {n}': '移除第 {n} 个和弦',
  'Drag to move where this chord starts; nothing else moves': '拖动以调整此和弦的起拍',
  'Drag to change how long this chord plays; the chords after it move': '拖动以调整和弦时值，后续和弦随之移动',
  'Drop a chord here': '将和弦拖到这里',
  'Add chords from below': '从下方添加和弦',
  '{chords}, {length}': '{chords}，{length}',
  'The chords fill {bars} and {beats} of {total} beats, so the last bar is played short when the progression loops.':
    '此进行占 {bars}，另占下一小节 {total} 拍中的 {beats}。循环时最后一小节会提前结束。',
  'often next': '常见接续',
  'Click a chord to fill the {beats}-beat rest before chord {n}.':
    '点击一个和弦，填补第 {n} 个和弦前的 {beats} 拍休止。',
  'Click a chord to add it to the end, or drag it onto a chord in the progression to replace it, or onto a rest to fill it. "Often next" marks chords that commonly follow {chord}.':
    '点击和弦可追加到结尾，也可拖到已有和弦上替换它，或拖进休止来填补空位。「常见接续」标出经常接在 {chord} 之后的和弦。',
  'Click a chord to add it to the progression.': '点击和弦，将它添加到进行中。',
  'The V chord of {chord}. For a moment {chord} sounds like home, so this chord pulls toward it.':
    '这是 {chord} 的属和弦。它把 {chord} 暂时当作主和弦，并产生向其解决的倾向。',
  'A major chord on the lowered 2nd degree. It works as a predominant and usually moves to V.':
    '建在降二级上的大三和弦，具有属前功能，通常接到 V。',
  'A major tonic in a minor key, called a Picardy third. It brightens a final cadence.':
    '小调中的大三主和弦，称为皮卡第三度，让乐句的结尾更明亮。',
  'Borrowed from {key} Dorian. The raised 6th makes iv major.':
    '借自 {key} 多利亚调式。升高的第六级让 iv 变成大三和弦。',
  'Uses the raised 7th from harmonic minor ({note}), which pulls up by a half step to {key}.':
    '使用和声小调升高的第七级（{note}），它倾向于向上半音解决到 {key}。',
  'Borrowed from {key} minor. The function stays the same and the color turns darker.':
    '借自 {key} 小调。和声功能保留，色彩更暗。',
  Triads: '三和弦',
  'Diatonic 7ths': '调内七和弦',
  'Add 9ths': '添加九音',
  'Sus4 on dominants': '属和弦挂四',
  'Every chord': '应用到所有和弦',
  'before chord {n}, starts {position}': '在第 {n} 个和弦之前，起于{position}',
  'Nothing plays here; the beat keeps counting.': '此处休止，计拍继续。',
  'The progression already has 16 chords, the most it can hold, so remove a chord before filling this rest.':
    '进行已达到 16 个和弦的上限。先移除一个和弦，就能填补此处。',
  'Click a chord in the palette below to fill the rest exactly, or drag one onto it.':
    '在和弦列表中点选或拖入一个和弦，可填满这段休止。',
  'Removing the rest closes the gap, and the chords after it move earlier.':
    '移除休止会合拢空位，让后续和弦提前。',
  'Remove rest': '移除休止',
  'Select chord {n}': '选中第 {n} 个和弦',
  'Select a chord in your progression to change its length, color and inversion.':
    '在进行中选中一个和弦，即可改变时值、色彩和转位。',
  Root: '原位',
  'First inversion': '第一转位',
  'Second inversion': '第二转位',
  'Third inversion': '第三转位',
  '{inversion}, {note} in bass': '{inversion}，低音为 {note}',
  'chord {n}, starts {position}': '第 {n} 个和弦，起于{position}',
  'Tension {value}': '张力 {value}',
  'Chord tones': '和弦音',
  Length: '时值',
  '1 beat to {bars} bars of {meter}': '1 拍至 {bars} 小节（{meter} 拍）',
  "Snaps to each beat. The chords after this one move to make room. Dragging the chord's right edge does the same.":
    '以整拍调整时值，后续和弦随之移动。拖动和弦的右边缘也可调整。',
  Color: '和弦色彩',
  Inversion: '转位',
  Arrange: '排列',
  'Already the first chord': '已经是第一个和弦',
  'Already the last chord': '已经是最后一个和弦',
  'Move left': '左移',
  'Move right': '右移',
  Duplicate: '复制',
  Remove: '移除',
  'A one-beat chord right after the chord before it has no room to move its start. Make it longer first.':
    '这个一拍长的和弦紧接前一个和弦。先延长它，再调整起拍。',
  'After a {n}-beat rest': '在 {n} 拍休止之后',
  'Right after the chord before': '紧接前一个和弦',
  '{position} after a {n}-beat rest': '{position}，前有 {n} 拍休止',
  "Moves only this chord's start; its end and every other chord stay put. Starting later leaves a rest, which plays silence and can take another chord. Dragging the chord's left edge does the same.":
    '仅移动这个和弦的起拍。结束时刻和其他和弦保持原位。推迟起拍会留下休止，可以再填入一个和弦。拖动和弦的左边缘也可调整。',
  'Rest before chord {n}: nothing playing': '第 {n} 个和弦前的休止，当前无声',
  'No chord selected': '未选中和弦',
  'Playing chord {n}: {chord}, bass {bass}': '正在播放第 {n} 个和弦：{chord}，低音 {bass}',
  'Chord {n}: {chord}, bass {bass}': '第 {n} 个和弦：{chord}，低音 {bass}',
  'Click any wedge to hear its chord and move the key there.': '点击任意扇区可试听该和弦，并切换到相应的调。',
  'Click any wedge to hear its chord. The key stays where it is.': '点击任意扇区可试听该和弦，当前调保持不变。',
  '{n} falling fifth': '下行五度 {n} 次',
  '{n} falling fifths': '下行五度 {n} 次',
  '{n} rising fifth': '上行五度 {n} 次',
  '{n} rising fifths': '上行五度 {n} 次',
  '{n} step': '级进 {n} 次',
  '{n} steps': '级进 {n} 次',
  '{n} third or tritone': '三度或三全音 {n} 次',
  '{n} thirds or tritones': '三度或三全音 {n} 次',
  '{n} repeat': '根音重复 {n} 次',
  '{n} repeats': '根音重复 {n} 次',
  'Falling fifths (like V→I) move counter-clockwise and give the strongest sense of arrival.':
    '下行五度（如 V→I）沿逆时针方向移动，带来最明显的到达感。',
  'Add a few chords to see their roots drawn on the circle.': '添加几个和弦，即可在五度圈上看到它们的根音。',
  'Played {key}: {notes}.': '已试听 {key}：{notes}。',
  'Played {key}: {notes}. The key is now {key}.': '已试听 {key}：{notes}。当前调已切换为 {key}。',
  'Add at least two chords to see how the voices move.': '至少添加两个和弦，即可观察声部如何移动。',
  '{n} semitones of upper-voice motion': '上方声部共移动 {n} 个半音',
  '{n} common tones held': '保留 {n} 个共同音',
  '{n} leaps': '跳进 {n} 次',
  '{voicing} voicing: {total} semitones, {held} held': '{voicing}配置：移动 {total} 个半音，保留 {held} 个共同音',
  'Rest before chord {n}': '第 {n} 个和弦前的休止',
  'Playing chord {n}, {chord}: tension {value}': '正在播放第 {n} 个和弦 {chord}，张力 {value}',
  'Chord {n}, {chord}: tension {value}': '第 {n} 个和弦 {chord}，张力 {value}',
  Listen: '试听',
  'Listen to {item}': '试听「{item}」',
  'Stop listening to {item}': '停止试听「{item}」',
  'Load into builder': '载入编辑区',
  'Load into builder: {item}': '将「{item}」载入编辑区',
  'A cadence is the way a phrase ends. Listen to each one in {key}, then load it and try other endings.':
    '终止式是乐句收尾的方式。试听以 {key} 为主音的各类终止式，再载入编辑区尝试其他结尾。',
  'Theme: {theme}': '主题：{theme}',
  auto: '自动',
  light: '浅色',
  dark: '深色',
  'Presentation mode on. Press Escape to exit.': '已开启演示模式。按 Esc 退出。',
  'Presentation mode off.': '已退出演示模式。',
  '{pitch}, bass note {note}': '{pitch}，低音 {note}',
  '{pitch}, chord tone {note}': '{pitch}，和弦音 {note}',
  'Circle of fifths: major keys on the outer ring, minor keys on the inner ring. The shaded wedges are the chords of {key}. Each wedge is a button that plays its chord.':
    '五度圈。外环是大调，内环是小调。有底色的扇区表示 {key} 的调内和弦。按下扇区即可试听和弦。',
  "Marks on the wedges show your chords' roots, and arrows trace how they move.":
    '扇区上的标记表示你的和弦根音，箭头指示根音走向。',
  'The key and the counts of each kind of root motion are below the circle.':
    '五度圈下方列出调名和各类根音进行的次数。',
  '{key}, {degree} in this key': '{key}，当前调的 {degree} 级',
  'Voice-leading graph: one column per chord, each note drawn at its pitch, with lines showing where each voice moves. The same notes are listed in the table below.':
    '声部进行图。每列对应一个和弦，音符按音高排列，连线表示各声部的走向。下方表格列出同样的音符。',
  'Play chord {n}, {chord}': '试听第 {n} 个和弦 {chord}',
  'Play {chord}': '试听 {chord}',
  'Bass {note}': '低音 {note}',
  'Select and play this chord': '选中并试听这个和弦',
  'Chord {n}, {degree} ({chord}): tension {value}': '第 {n} 个和弦，{degree}（{chord}），张力 {value}',
  '{label}, scrolls sideways': '{label}，可横向滚动',
  Progressions: '和弦进行',
  'Which progression is this?': '这是什么和弦进行？',
  'How does this phrase end?': '这个乐句用了哪种终止式？',
  'Chord in the key': '调内和弦',
  'After the key is set up, which chord plays last?': '听完建立调性的和弦后，最后响起的是哪一级和弦？',
  '✓ Correct. That was {answer} in {key}. Score {right} of {total}.':
    '✓ 答对了！{key}中的答案是「{answer}」。答对 {right} / {total} 题。',
  '✕ Not this time. That was {answer} in {key}. Score {right} of {total}.':
    '✕ 这次答错了。{key}中的答案是「{answer}」。答对 {right} / {total} 题。',
  'That was {answer} in {key}. Score {right} of {total}.':
    '{key}中的答案是「{answer}」。答对 {right} / {total} 题。',
  'an authentic cadence': '正格终止',
  'a plagal cadence': '变格终止',
  'a half cadence': '半终止',
  'a deceptive cadence': '阻碍终止',
  'a Phrygian half cadence': '弗里几亚半终止',
  'Hear it again': '再听一次',
  'Streak {n}': '连对 {n} 题',
  'Press Start and listen. Each question plays in a random key.': '点击「开始」试听。每题使用随机调性。',
  'Press Start and listen. Each question plays in the current key.':
    '点击「开始」试听。每题以编辑区当前的主音为起点。',
  Start: '开始',
  '✓ Answer': '✓ 正确答案',
  '✕ Your pick': '✕ 你的选择',
  Answers: '选项',
  'Next question': '下一题',
  'Open in builder': '在编辑区打开',
  'Quiz type': '题型',
  'Random key': '随机调性',
  '{right} / {total} correct': '答对 {right} / {total} 题',
  Axis: '流行四和弦',
  Pop: '流行',
  'The four-chord loop under a large share of pop since the 2000s. IV back to I avoids a hard V→I landing, so it can repeat forever.':
    '2000 年代以来许多流行歌曲采用的四和弦循环。从 IV 回到 I 的收束感比 V→I 柔和，适合反复循环。',
  '1950s': '五十年代进行',
  'Doo-wop': '嘟哇',
  'The doo-wop ballad loop. Ending each pass on V pulls you straight back to the top.':
    '嘟哇抒情歌曲中常见的循环。每轮结束在 V，自然地把听觉拉回开头。',
  'Axis from vi': '从 vi 开始的流行四和弦',
  'The same four chords as Axis, started on vi. Opening on the minor chord makes the loop sound sadder.':
    '使用与流行四和弦相同的四个和弦，从 vi 开始。小三和弦开场，听起来更忧伤。',
  Jazz: '爵士',
  'The core jazz cadence. Each root falls a fifth, and the 7th of each chord steps down into the next.':
    '爵士乐中常见的终止进行。根音连续下行五度，各和弦的七音级进下行，进入下一个和弦。',
  '12-bar blues': '十二小节布鲁斯',
  Blues: '布鲁斯',
  'Every chord is a dominant 7th, so nothing fully settles. Bars 9–12 are the turnaround that sends you back to bar 1.':
    '每个和弦都是属七和弦，持续保留张力。第 9 至 12 小节构成回转段，引回第一小节。',
  Pachelbel: '帕赫贝尔卡农',
  Baroque: '巴洛克',
  'The Canon in D pattern. The bass walks down while the roots alternate falling fourths and rising steps.':
    'D 大调卡农的和弦进行。低音逐步下行，根音则交替下行四度与级进上行。',
  'Andalusian cadence': '安达卢西亚终止式',
  Flamenco: '弗拉门戈',
  'Four chords over a bass that steps straight down to a major V. Common in flamenco and surf rock.':
    '四个和弦的低音依次下行，落在大三和弦 V。常见于弗拉门戈与冲浪摇滚。',
  'Mixolydian vamp': '混合利底亚循环',
  Rock: '摇滚',
  '♭VII, borrowed from minor, replaces V. The loop never uses the leading tone, which gives classic rock its open sound.':
    '从小调借来的 ♭VII 取代 V。循环避开导音，营造经典摇滚的开阔感。',
  'Minor pop loop': '小调流行循环',
  'The Axis chords heard from the minor side. i–VI–III–VII is the same set of triads as vi–IV–I–V.':
    '从关系小调出发来听流行四和弦。i–VI–III–VII 和 vi–IV–I–V 使用同一组四个三和弦。',
  'The minor iv': '小下属和弦',
  Ballad: '抒情曲',
  'IV turns minor for one bar. The 6th scale degree drops a half step, then the phrase settles home.':
    'IV 变成小三和弦，持续一小节。第六级降低半音，随后乐句回到主和弦。',
  'Diatonic circle': '调内五度循环',
  Standards: '爵士标准曲',
  'Every root falls a fifth through all seven chords of the key. Watch the path wind around the circle of fifths.':
    '根音一路下行五度，经过调内七个和弦。观察五度圈上根音如何绕行。',
  'Secondary dominants': '副属和弦',
  Classical: '古典',
  'Each secondary dominant treats the next chord as a temporary home, adding one note from outside the key.':
    '副属和弦把下一个和弦暂时当成主和弦，并引入一个调外音。',
  'Picardy ending': '皮卡第三度结尾',
  'A minor phrase that ends on a major tonic. Baroque composers used it to brighten a final cadence.':
    '小调乐句落在大三主和弦上。巴洛克作曲家用它为终止式增添明亮色彩。',
  Neapolitan: '那不勒斯和弦',
  '♭II in first inversion is a dramatic predominant. Its lowered 2nd falls to the leading tone of V.':
    '降二级大三和弦的第一转位具有鲜明的属前功能。降低的第二级会向下走到 V 和弦中的导音。',
  Authentic: '正格终止',
  'Dominant to tonic. The strongest way to end a phrase, like a period at the end of a sentence.':
    '属和弦接到主和弦。收束感最强，像句末的句号。',
  Plagal: '变格终止',
  'Subdominant to tonic. A softer landing, known from the "amen" at the end of hymns.':
    '下属和弦接到主和弦，收束较柔和，常见于赞美诗末尾的「阿门」。',
  Half: '半终止',
  'The phrase stops on the dominant. It sounds like a question or a comma.':
    '乐句停在属和弦上，像问号或逗号，听起来还有后续。',
  Deceptive: '阻碍终止',
  'After V the ear expects I and gets vi instead. Composers use it to keep a phrase going.':
    'V 后通常会期待 I，这里接到 vi，让乐句得以延续。',
  'Phrygian half': '弗里几亚半终止',
  'A minor-key half cadence. The bass falls a half step onto the root of V.':
    '小调中的半终止。低音下行半音，落在 V 的根音上。',
  'Simple duple': '单二拍子',
  'Simple triple': '单三拍子',
  'Irregular, 3 + 2': '不规则拍子，3 + 2',
  'Compound duple': '复二拍子',
  'Irregular, 2 + 2 + 3': '不规则拍子，2 + 2 + 3',
  'Compound triple': '复三拍子',
  'Compound quadruple': '复四拍子',
  'Two beats, each split into two eighth notes.': '每小节两拍，每拍分为两个八分音符。',
  'Three beats, each split into two eighth notes.': '每小节三拍，每拍分为两个八分音符。',
  'Four beats, each split into two. Beat 3 takes a lighter accent.':
    '每小节四拍，每拍分为两个八分音符。第三拍为次重拍。',
  'Five beats grouped 3 + 2, with a lighter accent on beat 4.': '每小节五拍，按 3 + 2 分组。第四拍为次重拍。',
  'Two beats, each split into three eighth notes.': '每小节两拍，每拍分为三个八分音符。',
  'Seven eighth notes grouped 2 + 2 + 3. The last beat is half again as long as the others.':
    '七个八分音符按 2 + 2 + 3 分组，最后一拍是前两拍各自时长的 1.5 倍。',
  'Three beats, each split into three eighth notes.': '每小节三拍，每拍分为三个八分音符。',
  'Four beats, each split into three. Common in slow blues and ballads.':
    '每小节四拍，每拍分为三个八分音符。常见于慢速布鲁斯和抒情曲。',
};

// English source strings are the keys. Named slots let translations reorder phrases.
export function useText() {
  const language = useContext(LanguageContext);
  const localize = (source: string) => (language === 'zh-CN' && Object.hasOwn(zh, source) ? zh[source] : source);
  const tr = (source: string, values: Record<string, string | number> = {}) =>
    localize(source).replace(/\{(\w+)\}/g, (slot, key: string) => String(values[key] ?? slot));
  return {
    tr,
    tx: (en: string, chinese: string) => (language === 'zh-CN' ? chinese : en),
    keyName: (name: string, mode: string) => `${name} ${tr(mode)}`,
    rich: (source: string, values: Record<string, ReactNode>) =>
      localize(source)
        .split(/\{(\w+)\}/g)
        .map((part, i) => <Fragment key={i}>{i % 2 ? values[part] : part}</Fragment>),
  };
}
