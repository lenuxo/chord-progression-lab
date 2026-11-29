import { chords as c, label as t, tones as n, voiced as v, meter as m, midi, overMelody } from './score';
import type { Clip, Text } from './score';

export type Question =
  | { kind: 'choice'; prompt: Text; options: Text[]; answer: number; hint: Text; audio?: Clip }
  | { kind: 'keys'; prompt: Text; notes: string[]; from: string; to: string; hint: Text; together: boolean }
  | { kind: 'build'; prompt: Text; slots: Text[]; options: Text[]; answers: number[][]; hint: Text; sound?: 'chords' | 'rhythm' | 'tones'; compare?: boolean };

export type Lesson = {
  id: string;
  title: Text;
  goal: Text;
  notice: Text;
  clips: Clip[];
  questions: Question[];
  feature?: 'circle' | 'voices';
  studio?: 'arrange' | 'draft' | 'final';
  prediction?: { prompt: Text; choices: Text[] };
  retry?: { question: Question; example: Text };
};

const options = (items: (string | Text)[]) => items.map((item) => typeof item === 'string' ? t(item) : item);
const q = (prompt: Text, values: (string | Text)[], answer: number, hint: Text, audio?: Clip): Question =>
  ({ kind: 'choice', prompt, options: options(values), answer, hint, audio });
const k = (prompt: Text, notes: string, from: string, to: string, hint: Text, together = false): Question =>
  ({ kind: 'keys', prompt, notes: notes.split(' '), from, to, hint, together });
const b = (prompt: Text, ids: string[], values: string[], right: (string | string[])[], hint: Text, sound?: 'chords' | 'rhythm' | 'tones', compare = false): Question =>
  ({ kind: 'build', prompt, slots: ids.map((id) => t(id)), options: options(values),
    answers: right.map((answer) => (Array.isArray(answer) ? answer : [answer]).map((value) => values.indexOf(value))), hint, sound, compare });

const selectChord = t('Listen to the transition into the last chord.', '把注意力放在最后两个和弦的连接上。');
const countFromRoot = t('Count semitones upward, starting at zero on the root.', '从根音向上数半音，根音本身算零。');
const familiarTune = ['C4 D4 E4', 'E4 C4 E4', 'D4 G4 B4', 'C5 E5 C5'];
const arrangeTune = ['G4 A4 B4', 'B4 G4 E4', 'A4 C5 E5', 'F♯4 A4 D5'];
const reworkedTune = ['C4 E4 G4', 'C5 A4 E4', 'A4 F4 F4', 'C5 E5 G4'];

export const units = [
  { id: 'foundations', title: t('Hear the foundations', '听辨音高、节拍和调性'), short: t('Pitch & time', '音高与节拍'),
    goal: t('Find notes on a keyboard, count a bar, and hear where a tune comes home.', '在键盘上找音、数拍，听一段旋律最后落在哪里。') },
  { id: 'diatonic', title: t('Build chords from a scale', '从音阶搭出调内和弦'), short: t('Build chords', '搭建和弦'),
    goal: t('Build triads, read Roman numerals, and move a progression into a new key.', '搭三和弦、读罗马数字，再把进行移到新调。') },
  { id: 'phrases', title: t('Shape a phrase', '大调的功能与乐句'), short: t('Function & phrases', '功能与乐句'),
    goal: t('Give a phrase direction and write two complementary endings.', '做出有方向的和弦进行，写两个互相呼应的句尾。') },
  { id: 'voices', title: t('Connect the voices', '用低音和声部连接和弦'), short: t('Bass & voices', '低音与声部'),
    goal: t('Follow individual notes, change the bass line, and hear a resolution.', '跟踪每条声部，改变低音线，听清和弦的解决。') },
  { id: 'minor', title: t('Work in a minor key', '在小调里建立和声'), short: t('Minor keys', '小调'),
    goal: t('Build a minor progression and decide when to raise its leading tone.', '搭小调进行，再决定什么时候升高导音。') },
  { id: 'sevenths', title: t('Add colour to a chord', '七和弦与和弦色彩'), short: t('Sevenths & colour', '七和弦与色彩'),
    goal: t('Build sevenths, follow their resolutions, and compare added and suspended notes.', '搭七和弦、听它们的解决，对比添加音和挂留音。') },
  { id: 'chromatic', title: t('Step outside the key', '借用、副属与转调'), short: t('Outside the key', '调外和弦'),
    goal: t('Hear the difference between borrowing, targeting a chord, and changing key.', '分辨借用、短暂指向另一个和弦和真正转调。') },
  { id: 'melody', title: t('Harmonise a melody', '给旋律配和声'), short: t('Harmonise', '旋律配和声'),
    goal: t('Match chords to strong notes and change when the harmony moves.', '为重拍上的旋律音配和弦，并试着改变换和弦的位置。') },
  { id: 'create', title: t('Analyse, arrange, create', '独立分析、改编与创作'), short: t('Create a piece', '分析与创作'),
    goal: t('Make two versions of an eight-bar piece and explain how both work.', '为八小节旋律做两版和声，并说明两版分别怎么成立。') },
];

export const lessons: Lesson[] = [
  {
    id: 'pitch', title: t('Notes on the keyboard', '认识音高和键盘'),
    goal: t('Hear an octave and find notes by name.', '听出八度，在键盘上找到指定音名。'),
    notice: t('C4 and C5 have the same note name. C5 sounds higher. G4 has a different name.', 'C4 和 C5 同名，C5 的音高更高。G4 则是另一个音名。'),
    clips: [n('C4 G4 C5'), n('C4 C5 C4')],
    prediction: { prompt: t('In clip A, which notes sound like two versions of the same pitch name?', '在 A 版里，哪两个音听起来像同一个音的高低两版？'), choices: options([t('First and second', '第 1 和第 2 个'), t('First and third', '第 1 和第 3 个')]) },
    questions: [k(t('Select F♯ and both A keys.', '选出 F♯ 和两个 A 键。'), 'F♯4 A4 A5', 'C4', 'A5',
      t('F♯ is the black key immediately above F. Look for A in two octaves.', 'F♯ 是 F 右边紧挨着的黑键。A 有两个不同八度。')),
    q(t('Which A is higher?', '哪个 A 的音高更高？'), ['A4', 'A5'], 1, t('A larger octave number means a higher register.', '八度编号越大，音区越高。'))],
  }, {
    id: 'intervals', title: t('Count semitones', '数半音和音程'),
    goal: t('Build a semitone, a whole tone, and a perfect fifth.', '找到半音、全音和纯五度。'),
    notice: t('E to F is one semitone. F to G is two. A perfect fifth spans seven semitones.', 'E 到 F 是一个半音，F 到 G 是两个，纯五度跨七个半音。'),
    clips: [n('E4 F4'), n('F4 G4'), n('C4 G4')],
    questions: [b(t('Build the three intervals above D.', '找出 D 上方的三个音。'), ['½', '1', '5th'], ['E♭', 'E', 'F', 'G', 'A'], ['E♭', 'E', 'A'],
      t('Count one, two, and seven adjacent keys from D.', '从 D 往上数一个、两个和七个琴键。'))],
  }, {
    id: 'counting', title: t('Beats, bars and rests', '数拍、分小节和留空'),
    goal: t('Place notes and a rest inside one bar.', '在一小节内安排两个音和一个休止。'),
    notice: t('The first beat has the strongest accent. A rest takes time, just like a note does.', '每小节第一拍最重。休止会占时间，拍子仍然往前走。'),
    clips: [m([2, 2, 2]), m([2, 2, 2, 2]), n('C4 – G4 –')],
    questions: [b(t('Make one beat on C, a beat of rest, and two beats on G.', '排出一拍 C、一拍休止和两拍 G。'), ['1', '2', '3', '4'], ['C4', 'G4', '–', '↔'], ['C4', '–', 'G4', '↔'],
      t('Use ↔ to hold the preceding note over beat 4.', '用 ↔ 把前一个音延长到第四拍。'), 'tones')],
  }, {
    id: 'scale', title: t('Find the tonic', '用音阶找主音'),
    goal: t('Build a major scale and follow a melody to its tonic.', '搭大调音阶，从旋律落点找主音。'),
    notice: t('A major scale follows whole, whole, half, whole, whole, whole, half. The tonic is the home pitch.', '大调音阶按全、全、半、全、全、全、半排列。主音是旋律建立的落点。'),
    clips: [n('C4 D4 E4 F4 G4 A4 B4 C5', 0.5), n('G4 A4 B4 C5 D5 E5 F♯5 G5', 0.5)],
    questions: [k(t('Build the F major scale from F4 to F5.', '搭出 F4 到 F5 的 F 大调音阶。'), 'F4 G4 A4 B♭4 C5 D5 E5 F5', 'F4', 'F5',
      t('The gap between the third and fourth notes is one semitone.', '第三个音和第四个音之间只有一个半音。')),
    q(t('Which note is home in this phrase?', '这段短句落在哪个主音上？'), ['F', 'G', 'C'], 0, t('Listen to the last note after the dominant.', '留意属和弦之后最后落下的音。'), n('F4 A4 G4 E4 F4'))],
  }, {
    id: 'triads', title: t('Build three kinds of triads', '搭大小减三和弦'),
    goal: t('Hear and build major, minor, and diminished chords.', '听辨并搭出大、小、减三和弦。'),
    notice: t('From the root, major uses 4 and 7 semitones, minor uses 3 and 7, and diminished uses 3 and 6.', '从根音数，大三和弦用 4、7 个半音，小三和弦用 3、7 个，减三和弦用 3、6 个。'),
    clips: [v('C4 E4 G4'), v('C4 E♭4 G4'), v('C4 E♭4 G♭4')],
    questions: [k(t('Build D major.', '搭 D 大三和弦。'), 'D4 F♯4 A4', 'D4', 'D5', countFromRoot, true),
      k(t('Now build D minor.', '再搭 D 小三和弦。'), 'D4 F4 A4', 'D4', 'D5', countFromRoot, true),
      k(t('Finish with D diminished.', '最后搭 D 减三和弦。'), 'D4 F4 A♭4', 'D4', 'D5', countFromRoot, true)],
  }, {
    id: 'degrees', title: t('Give each chord a number', '给七个级数编号'),
    goal: t('Connect chord symbols to their place in a major key.', '把和弦符号和它在大调里的位置连起来。'),
    notice: t('In a major key the triads are I, ii, iii, IV, V, vi, vii°. The circle marks a diminished chord.', '大调七个三和弦为 I、ii、iii、IV、V、vi、vii°。小圆圈表示减三和弦。'),
    clips: [c('C Dm Em F G Am Bdim', Array(7).fill(0.85)), c('G Am Bm C D Em F♯dim', Array(7).fill(0.85))],
    questions: [b(t('Match ii, IV, and vii° in G major.', '在 G 大调匹配 ii、IV 和 vii°。'), ['ii', 'IV', 'vii°'], ['Am', 'C', 'D', 'F♯dim', 'G'], ['Am', 'C', 'F♯dim'],
      t('Start the scale on G and count to the root of each chord.', '从 G 开始数音阶，找到每个和弦的根音。'), 'chords')],
  }, {
    id: 'transpose', title: t('Move a progression to a new key', '移调与五度圈'),
    goal: t('Keep the Roman numerals while changing the key.', '换调时保留同一组罗马数字。'),
    notice: t('C–G–Am–F and G–D–Em–C are both I–V–vi–IV. In the circle, adjacent major keys differ by one accidental.', 'C–G–Am–F 和 G–D–Em–C 都是 I–V–vi–IV。五度圈里相邻大调的调号相差一个升降号。'),
    clips: [c('C G Am F'), { ...c('G D Em C'), tonic: 7 }], feature: 'circle',
    questions: [b(t('Build I–V–vi–IV in D major.', '在 D 大调搭出 I–V–vi–IV。'), ['I', 'V', 'vi', 'IV'], ['D', 'Em', 'G', 'A', 'Bm'], ['D', 'A', 'Bm', 'G'], t('Use D as I. Keep vi minor.', '以 D 为 I，vi 保持小三和弦。'), 'chords'),
      q(t('Which keys sit next to D on the circle?', '五度圈里 D 大调的两侧是哪两个大调？'), ['C · A', 'G · A', 'G · B'], 1, t('Move one wedge in each direction from D.', '从 D 往两边各走一格。'))],
  }, {
    id: 'inversions', title: t('Root, bass, and inversion', '根音、低音与转位'),
    goal: t('Keep a chord’s pitch classes while changing its lowest note.', '保留和弦的组成音，只改变最低音。'),
    notice: t('C, C/E and C/G all contain C, E, and G. The note after the slash tells you what is lowest.', 'C、C/E 和 C/G 都包含 C、E、G。斜线后的音名是实际低音。'),
    clips: [c('C C/E C/G'), c('A♭ A♭/C A♭/E♭')],
    questions: [b(t('Put C in the bass of A♭ major.', '把 C 放在 A♭ 大三和弦的最低音。'), ['A♭'], ['A♭', 'A♭/C', 'A♭/E♭', 'Cm'], ['A♭/C'],
      t('C goes after the slash. Keep A♭ as the root.', '把 C 写在斜线后，根音仍是 A♭。'), 'chords')],
  }, {
    id: 'tonic', title: t('Hear what sounds like home', '建立主和弦的听感'),
    goal: t('Identify the tonic and the dominant of a phrase.', '认出乐句的主和弦和属和弦。'),
    notice: t('C is I in C major, but IV in G major. A chord’s job depends on the key and its neighbours.', 'C 在 C 大调是 I，在 G 大调是 IV。功能与当前调和前后和弦有关。'),
    clips: [c('C F G C'), c('C F C G')],
    questions: [q(t('In this phrase in F major, what are I and V, and where does it stop?', '这段 F 大调短句的 I 和 V 分别是谁？最后停在哪一级？'),
      [t('I = F, V = C. Stops on I.', 'I 是 F，V 是 C，停在 I。'), t('I = F, V = C. Stops on V.', 'I 是 F，V 是 C，停在 V。'), t('I = C, V = G. Stops on I.', 'I 是 C，V 是 G，停在 I。')], 1, selectChord, c('F B♭ F C'))],
  }, {
    id: 'predominant', title: t('Prepare the dominant', '为属和弦铺垫'),
    goal: t('Use IV or ii to lead toward V.', '用 IV 或 ii 为 V 铺垫。'),
    notice: t('In C major, F and Dm can each prepare G. They both contain F and A.', '在 C 大调，F 和 Dm 都可放在 G 前作铺垫，它们共有 F 和 A。'),
    clips: [c('C F G C'), c('C Dm G C')],
    questions: [b(t('Choose IV and ii for two versions of D–□–A–D.', '给 D–空位–A–D 做两版，分别补 IV 和 ii。'),
      ['IV', 'ii'], ['D', 'Em', 'G', 'A'], ['G', 'Em'], t('In D major, count up to G for IV and to E for ii.', '在 D 大调里，IV 的根音是 G，ii 的根音是 E。'), 'chords')],
  }, {
    id: 'cadences', title: t('Hear four kinds of endings', '辨认四种终止'),
    goal: t('Identify the pattern at the end of a phrase.', '听出或看出句尾的和弦关系。'),
    notice: t('V→I is authentic, V→vi deceptive, IV→I plagal, and a stop on V is a half cadence.', 'V→I 是正格终止，V→vi 是阻碍终止，IV→I 是变格终止，停在 V 是半终止。'),
    clips: [c('C Dm G C'), c('C Dm G Am'), c('C Dm F C'), c('C Dm F G')],
    questions: [q(t('Which ending is this in G major?', '这段 G 大调短句用的是哪种终止？'),
      [t('Authentic', '正格终止'), t('Deceptive', '阻碍终止'), t('Plagal', '变格终止'), t('Half', '半终止')], 1, selectChord, c('G Am D Em')),
    q(t('Is this G major ending on I or V?', '这段 G 大调短句停在 I 还是 V？'), ['I', 'V'], 1, selectChord, c('G Am C D'))],
  }, {
    id: 'phrases', title: t('Write a question and an answer', '阶段作品：写一问一答'),
    goal: t('Write a pair of phrases with the same beginning.', '用同一个开头写两句互相呼应的乐句。'),
    notice: t('The first phrase ends on V. In the second, V leads back to I. Hear how the endings change the sense of closure.', '第一句停在 V，第二句由 V 回到 I。比较两句结束时的落点。'),
    clips: [c('C F Dm G'), c('C F G C')],
    questions: [b(t('Write the two four-bar phrases in G major. Use IV or ii in each second bar.', '在 G 大调写两个四小节乐句。两句第二小节都可用 IV 或 ii。'),
      ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4'], ['G', 'Am', 'C', 'D', 'Em'], ['G', ['C', 'Am'], ['C', 'Am'], 'D', 'G', ['C', 'Am'], 'D', 'G'],
      t('Give both phrases the same first two chords. The first stops on D, and the second goes D–G.', '两句的前两个和弦相同。第一句停 D，第二句用 D–G 收尾。'), 'chords', true)],
  }, {
    id: 'common-tones', title: t('Find a note that stays', '在声部图找到共同音'),
    goal: t('Distinguish a held pitch from a step or a leap.', '区分保持同一音高、级进与跳进。'),
    notice: t('Two chords can share a pitch class. A voice holds a note only when its actual pitch stays put.', '两个和弦可有同名音。一条声部的实际音高也相同，才算留在原位。'),
    clips: [v('C4 E4 G4', 'C4 E4 A4', 'C4 F4 A4'), v('C4 E4 G4', 'A3 C4 E4', 'F3 A3 C4')], feature: 'voices',
    questions: [q(t('Which pitch stays unchanged in D4–F♯4–A4 → C♯4–E4–A4?', 'D4–F♯4–A4 → C♯4–E4–A4 中，哪个音高留在原位？'), ['D4', 'F♯4', 'A4'], 2, t('Compare the same position in both voicings.', '对照两组音中的相同位置。'), v('D4 F♯4 A4', 'C♯4 E4 A4')),
    q(t('How does the middle voice F♯4 → E4 move?', '中间声部 F♯4 → E4 怎样移动？'),
      [t('Holds', '保持'), t('Steps down a whole tone', '下行一个全音'), t('Leaps up', '向上跳进')], 1, t('Count from F♯ down to E on the keyboard.', '在键盘上从 F♯ 往下数到 E。'))],
  }, {
    id: 'bass-line', title: t('Write a bass line with inversions', '用转位写一条低音线'),
    goal: t('Make a stepwise bass without reordering the roots.', '保留根音顺序，用转位做出级进低音。'),
    notice: t('Changing G to G/B makes the bass C–B–A. The chord roots are still C–G–A.', '把 G 改成 G/B 后，低音变成 C–B–A，和弦根音仍是 C–G–A。'),
    clips: [c('C G Am'), c('C G/B Am')], feature: 'circle',
    questions: [b(t('Keep D–A–Bm as chord roots. Write D–C♯–B in the bass.', '保留 D–A–Bm 的根音，做出 D–C♯–B 的低音。'), ['1', '2', '3'], ['D', 'A', 'A/C♯', 'Bm', 'Bm/D'], ['D', 'A/C♯', 'Bm'], t('The second chord is still built on A. Put C♯ beneath it.', '第二个和弦还是 A，把 C♯ 放到最低。'), 'chords')],
  }, {
    id: 'leading-tone', title: t('Follow the leading tone', '带着导音回到主音'),
    goal: t('Hear a half-step resolution inside a chord change.', '在和弦转换中听清一个半音解决。'),
    notice: t('In G→C, B can move up a semitone to C. The G can stay in place.', 'G→C 时，B 可以上行半音到 C，G 可以保持原位。'),
    clips: [v('G2 D3 G3 B3', 'C3 E3 G3 C4'), v('G2 D3 G3 B3', 'C3 E3 G3 G3')], feature: 'voices',
    questions: [b(t('Connect the leading tone and keep the common pitch in A→D.', '在 A→D 里连接导音，并保留共同音。'),
      ['C♯→', 'A→'], ['D', 'A', 'E', 'F♯'], ['D', 'A'], t('The tonic is D. C♯ is one semitone below it.', '主音是 D，C♯ 在它下方半音。'))],
  }, {
    id: 'authentic', title: t('Make a clear authentic cadence', '做清楚一个正格终止'),
    goal: t('Control both the bass and the highest note at a cadence.', '在终止处控制低音和最高音。'),
    notice: t('A perfect authentic cadence has root-position V and I, with the tonic on top at the end.', '完全正格终止的 V、I 都用原位，结束时最高音是主音。'),
    clips: [v('G2 G3 D4 B4', 'C3 G3 E4 C5'), v('G2 G3 D4 B4', 'C3 E3 C4 G4')], feature: 'voices',
    questions: [b(t('In F major, choose the bass of both chords and the final top note.', '在 F 大调选择两个和弦的低音和最后的最高音。'),
      ['V ↓', 'I ↓', 'I ↑'], ['C', 'E', 'F', 'A', 'G'], ['C', 'F', 'F'], t('V is C, I is F, and the top voice lands on F.', 'V 是 C、I 是 F，最高声部落在 F。'))],
  }, {
    id: 'minor-keys', title: t('Hear the minor tonic', '同主音与关系大小调'),
    goal: t('Distinguish a parallel minor key from a relative minor key.', '分辨同主音小调与关系小调。'),
    notice: t('C major and C minor share a tonic. C major and A natural minor share their scale’s note names.', 'C 大调和 C 小调主音相同。C 大调与 A 自然小调的音列相同。'),
    clips: [c('C F G C'), c('Cm Fm Gm Cm'), c('Am Dm Em Am')],
    questions: [q(t('Pick the parallel minor, then the relative minor of G major.', '选出 G 大调的同主音小调和关系小调。'), ['Gm · Em', 'Em · Gm', 'Cm · Em'], 0,
      t('Parallel keeps G. Relative keeps the notes of G major.', '同主音保留 G，关系小调保留 G 大调的音列。'))],
  }, {
    id: 'natural-minor', title: t('Build chords in natural minor', '搭自然小调的调内和弦'),
    goal: t('Use the minor scale as a chord palette.', '用自然小调音阶当作和弦来源。'),
    notice: t('Natural minor uses i, ii°, III, iv, v, VI, VII. Its fifth-degree triad is minor.', '自然小调包含 i、ii°、III、iv、v、VI、VII。第五级是小三和弦。'),
    clips: [c('Am F C G'), c('Am Dm Em Am')],
    questions: [b(t('Build i–iv–v–i in E natural minor.', '在 E 自然小调搭出 i–iv–v–i。'), ['i', 'iv', 'v', 'i'], ['Em', 'Am', 'Bm', 'B', 'C'], ['Em', 'Am', 'Bm', 'Em'], t('Use the minor chord Bm for v.', 'v 用小三和弦 Bm。'), 'chords'),
      q(t('Which chord is VI in E natural minor?', '哪个是 E 自然小调的 VI？'), ['B', 'C', 'D'], 1, t('Count six notes from E, including E.', '从 E 开始数六个音，E 算第一个。'))],
  }, {
    id: 'minor-dominant', title: t('Raise the seventh in minor', '让小调的属和弦引向主和弦'),
    goal: t('Turn v into V and hear the new leading tone.', '把 v 变成 V，听新出现的导音。'),
    notice: t('Raising G to G♯ turns Em into E in A minor. G♯ sits one semitone below A. In an ascending line, F♯ can smooth the approach to G♯.', '在 A 小调，G 升成 G♯ 会把 Em 变成 E。G♯ 到 A 是半音。上行时把 F 升成 F♯，去 G♯ 的距离更小。'),
    clips: [v('A3 C4 E4', 'D4 F4 A4', 'E4 G4 B4', 'E4 A4 C5'), v('A3 C4 E4', 'D4 F4 A4', 'E4 G♯4 B4', 'E4 A4 C5'), n('F4 G♯4 A4 F♯4 G♯4 A4')],
    prediction: { prompt: t('Which version pulls more strongly into the final chord?', '接到最后一个和弦时，哪一版的归属感更强？'), choices: options(['A', 'B']) },
    retry: { example: t('In A minor, change the third of Em from G to G♯. That gives E major, with a note one semitone below A.', '在 A 小调，把 Em 的三音 G 升到 G♯，得到 E 大三和弦。这个 G♯ 在主音 A 下方半音。'),
      question: b(t('Now use a major V in G minor.', '换到 G 小调，写出大三和弦 V。'), ['i', 'iv', 'V', 'i'], ['Gm', 'Cm', 'Dm', 'D'], ['Gm', 'Cm', 'D', 'Gm'], t('Raise F to F♯ inside Dm.', '把 Dm 里的 F 升高到 F♯。'), 'chords') },
    questions: [b(t('In D minor, turn Am into A and lead home to Dm.', '在 D 小调，把 Am 改成 A，再接回 Dm。'), ['i', 'iv', 'V', 'i'], ['Dm', 'Gm', 'Am', 'A'], ['Dm', 'Gm', 'A', 'Dm'],
      t('Raise C to C♯ inside Am.', '把 Am 里的 C 升到 C♯。'), 'chords'),
    q(t('What is the raised third of A?', 'A 和弦升高后的三音是哪一个？'), ['C', 'C♯', 'D'], 1, t('Compare the note one semitone below D.', '找位于 D 下方半音的音。'))],
  }, {
    id: 'minor-endings', title: t('Write two minor endings', '阶段作品：做两个小调结尾'),
    goal: t('Prepare a stop on V and a resolution to i.', '做一个停在 V 的结尾，再做一个回到 i 的结尾。'),
    notice: t('The first phrase can stop on a major V. The second can use that same V to return to the minor tonic.', '第一句可以停在大三和弦 V，第二句再用同一个 V 回到小调主和弦。'),
    clips: [c('Am Dm Am E'), c('Am Dm E Am')],
    questions: [b(t('Write both four-bar endings in E minor.', '在 E 小调写出两个四小节结尾。'), ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4'],
      ['Em', 'Am', 'Bm', 'B', 'C'], ['Em', 'Am', 'Em', 'B', 'Em', 'Am', 'B', 'Em'], t('The major dominant of E minor is B. Use it in both versions.', 'E 小调的大三属和弦是 B，两版都用到它。'), 'chords', true),
      q(t('Which note makes B a major triad?', '哪个音让 B 成为大三和弦？'), ['D', 'D♯', 'F♯'], 1, t('D becomes D♯ when the third rises.', '三音 D 升高后变成 D♯。'))],
  }, {
    id: 'seventh-types', title: t('Build seventh chords', '给三和弦再叠一个三度'),
    goal: t('Compare major, dominant, minor and half-diminished sevenths.', '比较大七、属七、小七和半减七。'),
    notice: t('Cmaj7 uses E and B, C7 uses E and B♭, and Cm7 uses E♭ and B♭. A half-diminished seventh also lowers the fifth.', 'Cmaj7 用 E 和 B，C7 用 E 和 B♭，Cm7 用 E♭ 和 B♭。半减七还把五音降低。'),
    clips: [c('Cmaj7 C7 Cm7 Cm7♭5'), c('Bm7♭5 Bdim7')],
    questions: [b(t('Match the chord types for F–A–C–E, F–A–C–E♭, F–A♭–C–E♭.', '匹配 F–A–C–E、F–A–C–E♭、F–A♭–C–E♭。'),
      ['A', 'B', 'C'], ['Fmaj7', 'F7', 'Fm7'], ['Fmaj7', 'F7', 'Fm7'], t('Compare the third and seventh separately.', '分别检查三音和七音。'), 'chords'),
    k(t('Build E half-diminished seventh.', '搭 E 半减七和弦。'), 'E4 G4 B♭4 D5', 'E4', 'E5', countFromRoot, true)],
  }, {
    id: 'seventh-resolution', title: t('Resolve the third and seventh', '听属七中的两个关键声部'),
    goal: t('Hear two contrary half-step resolutions.', '听出两条反向的半音解决。'),
    notice: t('In G7→C, the third B rises to C and the seventh F falls to E.', 'G7→C 时，三音 B 上行到 C，七音 F 下行到 E。'),
    clips: [v('G2 G3 B3 D4', 'C3 G3 C4 E4'), { ...v('G2 G3 B3 D4 F4', 'C3 G3 C4 E4'),
      voiceLinks: [[['G2', 'C3'], ['G3', 'G3'], ['B3', 'C4'], ['F4', 'E4']].map(([from, to]) => [midi(from), midi(to)])] }], feature: 'voices',
    questions: [b(t('In A7→D, resolve C♯ and G.', '在 A7→D 中解决 C♯ 和 G。'), ['C♯→', 'G→'], ['D', 'E', 'F♯', 'A'], ['D', 'F♯'], t('Move each voice by one semitone to a note of D major.', '让每条声部移动半音，落在 D 大三和弦的组成音上。'))],
  }, {
    id: 'two-five-one', title: t('Build ii–V–I in major and minor', '在大小调搭出 ii–V–I'),
    goal: t('Hear how the predominant changes with the mode.', '听大小调里属前和弦有什么区别。'),
    notice: t('Major uses a minor seventh on ii. Minor often uses a half-diminished ii and a major-based V7.', '大调的 ii 常用小七。小调常用半减七作 ii，并用大三和弦加小七度构成 V7。'),
    clips: [c('Dm7 G7 Cmaj7'), c('Bm7♭5 E7 Am')],
    questions: [b(t('Build the major example in G.', '在 G 大调搭出一组。'), ['ii7', 'V7', 'Imaj7'], ['Am7', 'D7', 'Gmaj7', 'G7'], ['Am7', 'D7', 'Gmaj7'], t('The roots go A, D, G.', '根音依次是 A、D、G。'), 'chords'),
    b(t('Build the minor example in D.', '在 D 小调再搭一组。'), ['iiø7', 'V7', 'i'], ['Em7', 'Em7♭5', 'A7', 'Dm'], ['Em7♭5', 'A7', 'Dm'], t('In minor the ii chord uses a lowered fifth.', '小调的 ii 和弦含有降低的五音。'), 'chords')],
  }, {
    id: 'colour', title: t('Add or suspend a note', '区分挂留音和添加音'),
    goal: t('Hear what changes in sus4 and add9.', '听出 sus4 和 add9 改变了哪个音。'),
    notice: t('Csus4 replaces E with F. Cadd9 keeps E and adds D.', 'Csus4 用 F 代替 E。Cadd9 保留 E，并加入 D。'),
    clips: [c('C Csus4 C'), c('C Cadd9')],
    questions: [b(t('Make a suspension and an added ninth on G.', '在 G 上分别搭挂留四和添加九。'), ['sus4', '+9'], ['G', 'Gsus4', 'Gadd9', 'G7'], ['Gsus4', 'Gadd9'], t('Gsus4 replaces B with C. Gadd9 keeps B.', 'Gsus4 用 C 替换 B，Gadd9 保留 B。'), 'chords')],
  }, {
    id: 'secondary', title: t('Give a chord its own dominant', '给中间的和弦加一个副属'),
    goal: t('Distinguish the temporary target from the tonic.', '区分副属的目标和整段的主和弦。'),
    notice: t('D7 targets G in C major. The phrase can still end on the original tonic C.', 'C 大调里 D7 暂时指向 G，整段仍可落回主和弦 C。'),
    clips: [c('Dm G C'), c('D G C'), c('D7 G C')],
    questions: [b(t('Replace Gm with V7/V in F major.', '在 F 大调把 Gm 换成 V7/V。'), ['V7/V', 'V', 'I'], ['Gm', 'G7', 'C', 'F'], ['G7', 'C', 'F'], t('G7 points to C, which in turn points to F.', 'G7 指向 C，C 再指向 F。'), 'chords'),
    q(t('What changed from Gm to G7?', 'Gm 变成 G7 时，哪些音发生变化？'), ['B♭ → B, +F', 'D → D♯, +A', 'F → F♯, +B♭'], 0, t('Compare the third and the new seventh above G.', '找 G 上方变化的三音和新加的七音。'))],
  }, {
    id: 'borrowed', title: t('Borrow from the parallel minor', '从同主音小调借用和弦'),
    goal: t('Hear one borrowed chord inside a major key.', '在大调里听出一个借来的和弦。'),
    notice: t('Fm borrows A♭ from C minor. Both versions still come back to C.', 'Fm 借用了 C 小调的 A♭。两版最后都回到 C。'),
    clips: [c('C F C'), c('C Fm C'), c('C B♭ F C')],
    questions: [b(t('Borrow the minor iv in G major.', '在 G 大调借用小三和弦 iv。'), ['I', 'iv', 'I'], ['G', 'C', 'Cm', 'F'], ['G', 'Cm', 'G'], t('Lower E to E♭ inside the C chord.', '把 C 和弦里的 E 降成 E♭。'), 'chords'),
    q(t('Which root is ♭VII in G major?', 'G 大调的 ♭VII 根音是哪一个？'), ['F', 'F♯', 'E'], 0, t('Lower the original seventh degree, F♯.', '把原来的第七级 F♯ 降低半音。'))],
  }, {
    id: 'modulation', title: t('Hear a change of key', '听出何时真正转调'),
    goal: t('Follow the phrase far enough to hear where it settles.', '跟到句尾，听清整段最终落在哪个调。'),
    notice: t('Both phrases touch G through D7. Only the second continues to establish G as the new tonic.', '两句都经 D7 到达 G。只有第二句继续确立 G 为主和弦。'),
    clips: [c('C Am D7 G G7 C'), c('C Am D7 G Am D7 G')],
    questions: [q(t('Where does this phrase settle after beginning in G major?', '这段从 G 大调开始，最后落在哪个调？'), [t('G major', 'G 大调'), t('D major', 'D 大调'), t('E minor', 'E 小调')], 1,
      t('Check the last A7→D and the bars that come before it.', '检查最后的 A7→D，也听它前面几个小节。'), c('G Em A7 D Em A7 D')),
    q(t('Which of these chords belongs to both G major and D major?', '哪个和弦同时属于 G 大调和 D 大调？'), ['Em', 'Gm', 'Fm'], 0, t('Em is vi in G and ii in D.', 'Em 在 G 大调是 vi，在 D 大调是 ii。'))],
  }, {
    id: 'chromatic-evidence', title: t('Explain a note outside the key', '说清一个调外音的作用'),
    goal: t('Use the next chord and the phrase ending as evidence.', '用下一个和弦和句尾支持自己的判断。'),
    notice: t('Identify the changed note, its immediate destination, and the chord that feels like home at the end.', '先找变了哪个音，再看它接到哪里，最后听整段回到哪个主和弦。'),
    clips: [c('C Fm C'), c('C D7 G C'), c('C Am D7 G Am D7 G')],
    questions: [q(t('What is happening in this F major phrase?', '这段 F 大调短句发生了什么？'),
      [t('Borrowed iv', '借用了 iv'), t('A secondary dominant', '用了副属'), t('A change of key', '转到了新调')], 0, t('B♭m changes one chord, and F remains the tonic.', 'B♭m 改变了中间的色彩，句尾仍落 F。'), c('F B♭m F')),
    q(t('What does A7 do in this G major phrase?', '这段 G 大调短句里的 A7 做了什么？'),
      [t('Targets D', '指向 D'), t('Borrows iv', '借用了 iv'), t('Makes A the tonic', '确立 A 为主音')], 0, t('Check the chord immediately after A7.', '看 A7 后面紧接着哪个和弦。'), c('G A7 D G'))],
  }, {
    id: 'harmonic-rhythm', title: t('Decide when the chord changes', '决定什么时候换和弦'),
    goal: t('Move change points without changing chord order or total length.', '保留和弦顺序和总长度，移动换和弦的位置。'),
    notice: t('Both clips fill four bars. B moves through its middle two chords faster. Six eighth notes can also be grouped 2+2+2 or 3+3.', '两段都占四小节。B 的中间两个和弦换得更快。六个八分音符可分为 2+2+2 或 3+3。'),
    clips: [c('C Am F G', [4, 4, 4, 4]), c('C Am F G', [4, 2, 2, 8]), m([2, 2, 2]), m([3, 3])],
    questions: [b(t('Make C–Am–F–G last 4, 2, 2, and 8 beats.', '把 C–Am–F–G 的时值设为 4、2、2、8 拍。'), ['C', 'Am', 'F', 'G'], ['2', '4', '6', '8'], ['4', '2', '2', '8'],
      t('The total should still be sixteen beats.', '总长度仍是十六拍。'), 'rhythm'),
    q(t('Which subdivisions start the two main beats of 6/8?', '6/8 的两个主拍分别从第几个八分音符开始？'), ['1 · 3', '1 · 4', '1 · 5'], 1, t('Group the six eighth notes in threes.', '把六个八分音符按三个一组分。'), m([3, 3]))],
  }, {
    id: 'passing-tones', title: t('Hear passing and neighbour tones', '区分和弦音与经过音'),
    goal: t('Decide what a weaker note does between stronger notes.', '辨认弱拍短音怎样连接两边的音。'),
    notice: t('In E–F–G over C, F passes between two chord tones. In E–F–E it steps away and returns.', '在 C 和弦上的 E–F–G 里，F 经过两个和弦音。在 E–F–E 里，它离开后回到 E。'),
    clips: [v('C3 C4 E4 G4 E5', 'C3 C4 E4 G4 F5', 'C3 C4 E4 G4 G5'), v('C3 C4 E4 G4 E5', 'C3 C4 E4 G4 F5', 'C3 C4 E4 G4 E5')],
    questions: [q(t('Over G, what is C doing in B–C–D?', '在 G 和弦上的 B–C–D 中，C 的作用是什么？'),
      [t('Passing tone', '经过音'), t('Neighbour tone', '辅助音'), t('Chord tone', '和弦音')], 0, t('The line continues in the same direction.', '旋律走过 C 后仍然向上。'), n('B4 C5 D5')),
    q(t('And what is E doing in D–E–D?', 'D–E–D 里的 E 又是什么？'),
      [t('Passing tone', '经过音'), t('Neighbour tone', '辅助音'), t('Chord tone', '和弦音')], 1, t('The two outer notes are the same.', '两边的音都是 D。'), n('D5 E5 D5'))],
  }, {
    id: 'melody-chords', title: t('Give one melody two harmonies', '为同一旋律选不同和弦'),
    goal: t('Choose a chord that supports a strong melody note.', '为重拍上的旋律音选一个和弦。'),
    notice: t('E is the third of C and the fifth of Am. Either chord can support the same melody note.', 'E 是 C 的三音，也是 Am 的五音。两种和弦都能支撑同一个旋律音。'),
    clips: [overMelody(c('C C G C', [4, 4, 4, 4]), familiarTune), overMelody(c('C Am G C', [4, 4, 4, 4]), familiarTune)],
    prediction: { prompt: t('On the second bar, can both chords support E?', '听第二小节。这两种和弦都能支撑旋律里的 E 吗？'), choices: options([t('Both can', '两种都可以'), t('Only one can', '只有一种可以')]) },
    questions: [b(t('Match each strong note and end with G→C.', '为标出的重拍音配和弦，最后用 G→C 收尾。'),
      ['C', 'E', 'B', 'C'], ['C', 'Am', 'G', 'Dm'], [['C', 'Am'], ['C', 'Am'], 'G', 'C'],
      t('E is in both C and Am. B belongs to G and C belongs to the final C chord.', 'C 和 Am 都含有 E，B 由 G 支撑，最后的 C 落在 C 和弦上。'), 'chords')],
  }, {
    id: 'accompaniment', title: t('Arrange two accompaniments', '阶段作品：配两种伴奏'),
    goal: t('Keep the melody and compare two ways to accompany it.', '保留旋律，比较两种伴奏处理。'),
    notice: t('First compare the playing patterns. Then move a chord boundary and listen to the new point of arrival.', '先比较伴奏型，再移动一个换和弦的位置，听它怎样改变乐句。'),
    clips: [overMelody(c('G Em Am D', [4, 4, 4, 4]), arrangeTune), { ...overMelody(c('G Em Am D', [4, 2, 6, 4]), arrangeTune), arpeggio: true }], questions: [], studio: 'arrange',
  }, {
    id: 'analyse', title: t('Analyse a new progression', '分析一段第一次听到的进行'),
    goal: t('Find phrase endings, then read the key and the important degrees.', '先定位句尾，再判断调性和关键级数。'),
    notice: t('Listen for the phrase boundary first. Then use the ending and the preceding dominant to support your key choice.', '先听乐句在哪里分开，再用结尾和前面的属和弦说明你的调性判断。'),
    clips: [c('C Am F G C F G C')],
    questions: [q(t('In this eight-bar phrase, where are the half and authentic cadences?', '这段八小节进行的半终止和正格终止分别在哪一小节？'),
      [t('Bars 4 and 8', '第 4 和第 8 小节'), t('Bars 2 and 6', '第 2 和第 6 小节'), t('Bars 3 and 7', '第 3 和第 7 小节')], 0, t('Listen for the stops on D and on G.', '听哪里停在 D，哪里最后落在 G。'), c('G Em C D G Am D G')),
    q(t('What is the last progression’s tonic?', '刚才的进行以哪个和弦为主？'), ['G', 'D', 'Am'], 0, selectChord)],
  }, {
    id: 'reharmonise', title: t('Change the harmony, keep the melody', '保留旋律，换和声写法'),
    goal: t('Replace part of a loop with a prepared cadence.', '给一条循环进行换上有准备的结尾。'),
    notice: t('A loop can use one chord per bar. Making room for ii–V gives the same melody a stronger final arrival.', '循环可以每小节换一次和弦。在句尾腾出 ii–V，旋律会多一个明确的落点。'),
    clips: [overMelody(c('C Am F C', [4, 4, 4, 4]), reworkedTune), overMelody(c('C Am Dm7 G7 C', [4, 4, 2, 2, 4]), reworkedTune)],
    questions: [b(t('For a phrase ending on F, insert ii7 and V7 before it.', '在去往 F 的句尾前插入 ii7 和 V7。'), ['ii7', 'V7', 'I'], ['Gm7', 'B♭', 'C7', 'F'], ['Gm7', 'C7', 'F'], t('The bass roots go G, C, F.', '根音依次是 G、C、F。'), 'chords')],
  }, {
    id: 'first-draft', title: t('Draft your eight-bar piece', '起草最终作品'),
    goal: t('Place a melody and draft a first pass of the harmony.', '放入旋律，为八小节搭出第一版和声。'),
    notice: t('Start with the end of each phrase. Then listen through and fill the bars between them.', '先把两句的结尾搭好，再回头补中间的小节。'),
    clips: [], questions: [], studio: 'draft',
  }, {
    id: 'final-project', title: t('Write two versions of a piece', '结课：给一条旋律写两个版本'),
    goal: t('Make two playable versions and explain the change.', '完成可以重听的两个版本，解释你改了什么。'),
    notice: t('Keep the tune. Change the ending and listen back with the melody and bass isolated.', '保留旋律，改变句尾。分开听旋律和低音，再合在一起听。'),
    clips: [], studio: 'final',
    questions: [b(t('Transfer the ending to E♭ major by making ii–V–I.', '把结尾迁移到 E♭ 大调，搭出 ii–V–I。'), ['ii', 'V', 'I'], ['Fm', 'A♭', 'B♭', 'E♭'], ['Fm', 'B♭', 'E♭'],
      t('The roots move from F to B♭ to E♭.', '根音从 F 到 B♭，再到 E♭。'), 'chords'),
    q(t('Name this ending in A major.', '辨认这段 A 大调短句的结尾。'), [t('Authentic', '正格终止'), t('Deceptive', '阻碍终止'), t('Half', '半终止')], 1,
      t('E7 leads to F♯m. The final chord is vi.', 'E7 接到 F♯m，最后一格是 vi。'), c('A Bm E7 F♯m')),
    q(t('In D major, what does E7 do in D–E7–A–D?', '在 D 大调的 D–E7–A–D 里，E7 有什么作用？'),
      [t('It targets A', '暂时指向 A'), t('It moves the key to E', '转到 E 大调'), t('It is borrowed iv', '借用了 iv')], 0, t('Follow the next chord and check where the phrase ends.', '看下一格，再检查这句最后停在哪里。'), c('D E7 A D'))],
  },
];
