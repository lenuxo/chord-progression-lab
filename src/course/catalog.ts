import type { Language } from '../i18n';

export type LocalText = readonly [english: string, chinese: string];
export const localized = (text: LocalText, language: Language) => text[language === 'zh-CN' ? 1 : 0];

export const lessons = [
  {
    id: 'tones',
    title: ['From one note to a chord', '从一个音到一个和弦'],
    goal: ['Find the notes that make up a chord.', '在键盘上找出组成和弦的音。'],
    steps: [
      { id: 'first-sounds', title: ['Hear a note and a chord', '听一个音和一个和弦'] },
      { id: 'shared-tones', title: ['Find the notes they share', '找出共同的音'] },
      { id: 'find-tones', title: ['Find the notes of a new chord', '找出新和弦里的音'] },
    ],
  },
  {
    id: 'endings',
    title: ['Change how a phrase ends', '换一个和弦改变结尾'],
    goal: ['Hear what changes when the last chord changes.', '比较两个结尾，听换掉最后一个和弦带来的变化。'],
    steps: [
      { id: 'listen-endings', title: ['Which sounds more like coming home?', '哪一段更像回到家？'] },
      { id: 'reveal-endings', title: ['Listen to just the last two chords', '只听最后两个和弦'] },
      { id: 'edit-ending', title: ['Make the phrase land on C', '让这段进行落在 C 上'] },
      { id: 'find-tonic', title: ['Find home in a different phrase', '在另一条进行里找主和弦'] },
    ],
  },
  {
    id: 'transpose',
    title: ['Reorder chords and change key', '换顺序和换调'],
    goal: ['Use Roman numerals to build the same progression in a new key.', '用罗马数字在另一个调里搭出同样的进行。'],
    steps: [
      { id: 'compare-presets', title: ['Same four chords, different order', '同样的四个和弦，换个顺序'] },
      { id: 'change-key', title: ['Move the progression to D major', '把进行移到 D 大调'] },
      { id: 'build-in-g', title: ['Build the progression in a new key', '在另一个调里搭建进行'] },
    ],
  },
  {
    id: 'voicing',
    title: ['Play the same chord another way', '同一个和弦的不同弹法'],
    goal: ['See which notes stay in place and change the lowest note.', '找出保持原位的音，再试着改变最低音。'],
    steps: [
      { id: 'compare-voices', title: ['Follow the notes that stay put', '跟着留在原位的音走'] },
      { id: 'compare-bass', title: ['Change the lowest note of C', '改变 C 和弦的最低音'] },
      { id: 'change-bass', title: ['Put a different note in the bass', '换一个音做低音'] },
    ],
  },
  {
    id: 'make',
    title: ['Make two endings of your own', '做出两个自己的结尾'],
    goal: ['Write four bars, make a second ending, and choose how to use each version.', '搭四小节，做第二个结尾，再给两个版本选用途。'],
    steps: [
      { id: 'make-a', title: ['Build four bars for version A', '搭四小节，保存版本 A'] },
      { id: 'make-b', title: ['Change the ending for version B', '改一个和弦，保存版本 B'] },
      { id: 'choose-version', title: ['Compare your two versions', '比较你的两个版本'] },
    ],
  },
] as const satisfies ReadonlyArray<{
  id: string;
  title: LocalText;
  goal: LocalText;
  steps: ReadonlyArray<{ id: string; title: LocalText }>;
}>;

export type Lesson = (typeof lessons)[number];
export type LessonId = Lesson['id'];
export type StepId = Lesson['steps'][number]['id'];
