import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight,
  CircleCheck, Clock3, FlaskConical, ListMusic, RotateCcw,
} from 'lucide-react';
import { Sound } from '../audio';
import { useText } from '../i18n';
import * as Theory from '../theory';
import { PaletteChord, PlaybackButton, TabStrip } from '../ui';
import type { AppRoute } from '../routes';
import { lessons, units } from './catalog';
import type { Lesson } from './catalog';
import { Exercise, matches, phraseClips } from './Exercise';
import { Examples, CourseKeyboard, useScore } from './Instruments';
import type { CourseStore } from './progress';
import { chords, scoreFor } from './score';
import { Studio } from './Studio';
import { freshProject, harmonyScore } from './studioModel';

const number = (i: number) => String(i + 1).padStart(2, '0');
const studyLength = [11, 19, 31, 35];
const coverKey = Theory.makeKey(0, 'major');
const coverChords = ['d0', 'd4', 'd5', 'd3'].map((id) => Theory.resolve({ id }, coverKey));
const coverClip = chords(coverChords.map(({ name }) => name).join(' '));

export function Course({ route, course }: { route: AppRoute; course: CourseStore }) {
  const index = lessons.findIndex(({ id }) => id === route.lesson);
  return <main id="main" tabIndex={-1} className="hc-shell">
    {index >= 0 ? <LessonRoom key={route.lesson} lesson={lessons[index]} index={index} route={route} course={course} />
      : route.lesson === 'placement' ? <Placement route={route} />
      : route.lesson === 'works' ? <Works route={route} course={course} />
      : <CourseHome route={route} course={course} missing={Boolean(route.lesson)} />}
  </main>;
}

function CourseHome({ route, course, missing }: { route: AppRoute; course: CourseStore; missing: boolean }) {
  const { tx: say } = useText();
  const complete = lessons.filter(({ id }) => course.activities[id]?.complete).length;
  const recent = lessons.findIndex(({ id }) => id === course.recent);
  const resume = recent >= 0 && !course.activities[lessons[recent].id]?.complete
    ? lessons[recent] : lessons.find(({ id }) => !course.activities[id]?.complete);
  const [open, setOpen] = useState<number | null>(recent < 0 ? 0 : Math.floor(recent / 4));
  return <>
    <section className="card controls hc-overview" aria-labelledby="hc-title">
      <div className="grid-2 hc-intro-grid">
        <div className="hc-intro">
          <h1 id="hc-title">{say('Learn harmony by ear', '从零开始学和声')}</h1>
          <p className="lede">{say('Play your first notes, hear how chords fit together, and write two harmonies for one melody.', '从弹第一个音开始，听懂和弦为什么这样接，最后为同一条旋律写出两种和声。')}</p>
          <div className="actions">
            <a className="btn primary" href={route.page('learn', resume?.id ?? 'works')}>
              {resume ? recent >= 0 ? say('Continue learning', '继续学习') : say('Start learning', '开始学习') : say('View projects', '查看作品')}
              <ArrowRight size="1em" aria-hidden="true" />
            </a>
            <a className="btn" href={route.page('learn', 'placement')}>{say('Find my starting point', '测一测从哪里开始')}</a>
          </div>
          <div className="stat-row">
            <span>{say('9 units · 36 lessons', '9 个单元 · 36 课')}</span>
            <span className="hc-time"><Clock3 size="1em" aria-hidden="true" /> {say('8–12 hours', '约 8–12 小时')}</span>
          </div>
        </div>
        <CoverPlayer href={route.labSection('progression')} />
      </div>
    </section>
    {missing && <p role="status" className="hc-feedback">{say('That lesson is unavailable. Choose a lesson below.', '找不到该课，可以从下方选择一课。')}</p>}
    <div className="hc-curriculum">
      <section className="card controls hc-syllabus" aria-labelledby="hc-syllabus-title">
        <div className="panel-head">
          <div className="panel-title">
            <h2 id="hc-syllabus-title">{say('Course outline', '课程目录')}</h2>
            <span className="card-sub">{say('36 lessons', '共 36 课')}</span>
          </div>
        </div>
        <div className="hc-units">
          {units.map((unit, i) => {
            const items = lessons.slice(i * 4, i * 4 + 4);
            const done = items.filter(({ id }) => course.activities[id]?.complete).length;
            const expanded = open === i;
            return <section key={unit.id} className="hc-unit" data-open={expanded}>
              <h3><button type="button" aria-expanded={expanded} aria-controls={`unit-${unit.id}`} onClick={() => setOpen(expanded ? null : i)}>
                <span className="hc-unit-number">{number(i)}</span>
                <span className="hc-unit-title">{say(...unit.title)}<small>{say(...unit.goal)}</small></span>
                <span className="hc-unit-count">{done}/4</span>
                <ChevronDown size={18} className="hc-unit-chevron" />
              </button></h3>
              <ol id={`unit-${unit.id}`} hidden={!expanded}>
                {items.map((lesson, j) => <li key={lesson.id}>
                  <a href={route.page('learn', lesson.id)}>
                    <span className="hc-lesson-number">{number(i * 4 + j)}</span>
                    <span>{say(...lesson.title)}</span>
                    {course.activities[lesson.id]?.complete
                      ? <CircleCheck size={17} className="hc-done" aria-label={say('Completed', '已完成')} />
                      : course.activities[lesson.id]?.visited
                        ? <small className="card-sub">{course.activities[lesson.id]?.stage === 'practice' ? say('In progress', '学习中') : say('Viewed', '已浏览')}</small>
                        : <ChevronRight size={17} />}
                  </a>
                </li>)}
              </ol>
            </section>;
          })}
        </div>
      </section>
      <aside className="hc-overview-aside">
        <section className="card controls hc-progress">
          <h2>{say('Your progress', '学习进度')}</h2>
          <p>{say(`${complete} of 36 completed`, `已完成 ${complete} / 36 课`)}</p>
          <progress aria-label={say('Course progress', '课程进度')} value={complete} max={36} />
          {resume && <a href={route.page('learn', resume.id)}>{say(...resume.title)} <ArrowRight size={15} /></a>}
        </section>
        <a className="btn hc-works-link" href={route.page('learn', 'works')}>
          <ListMusic size={20} /> <span>{say('My projects', '我的作品')}</span><ChevronRight size={16} />
        </a>
      </aside>
    </div>
  </>;
}

function CoverPlayer({ href }: { href: string }) {
  const { tx: say } = useText();
  const player = useScore();
  const [selected, setSelected] = useState(0);
  const active = player.playing === 'progression' && player.cursor >= 0 ? player.cursor : selected;
  const { pitches, bass } = coverClip.frames[active];
  return <section className="hc-cover" aria-labelledby="hc-cover-title">
    <div className="panel-head">
      <h2 id="hc-cover-title">{say('Hear a four-chord loop', '听一条四和弦循环')}</h2>
      <PlaybackButton playing={player.playing === 'progression'} onClick={() => player.play('progression', { ...scoreFor(coverClip), loop: true })}>
        {player.playing === 'progression' ? say('Stop', '停止') : say('Play', '播放')}
      </PlaybackButton>
    </div>
    <div className="pal">
      {coverChords.map((chord, i) => <PaletteChord key={chord.name} chord={chord} aria-pressed={active === i}
        onClick={() => { setSelected(i); player.play(chord.name, scoreFor({ frames: [coverClip.frames[i]] })); }} />)}
    </div>
    <CourseKeyboard from={48} to={76} active={bass === undefined ? pitches : [bass, ...pitches]} bass={bass}
      color={coverChords[active].color} names={false} />
    <a className="hc-context-link" href={href}><FlaskConical size="1em" aria-hidden="true" /> {say('Build a progression in the lab', '去和弦实验搭建进行')}</a>
  </section>;
}

function LessonRoom({ route, course, lesson, index }: { route: AppRoute; course: CourseStore; lesson: Lesson; index: number }) {
  const { tx: say } = useText();
  const progress = course.activities[lesson.id] ?? {};
  const stage = progress.stage ?? 'listen';
  const unit = units[Math.floor(index / 4)];
  const position = Math.floor(index / 4) * 4;
  const questionIndex = progress.question ?? 0;
  const question = questionIndex === 0 && progress.retry && lesson.retry ? lesson.retry.question : lesson.questions[questionIndex];
  const facingStudio = Boolean(lesson.studio && !progress.studioPassed);
  const [reset, setReset] = useState(false);
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    course.patch(lesson.id, { visited: true });
  }, [lesson.id]);
  useEffect(() => {
    if (!hasMoved.current) return;
    hasMoved.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [stage, questionIndex, facingStudio]);

  const answer = progress.answers?.[questionIndex] ?? [];
  const project = lesson.studio
    ? course.projects[lesson.id] ?? freshProject(lesson.studio, lesson.studio === 'final' ? course.projects['first-draft'] : undefined) : undefined;

  function go(next: typeof stage, focus = true) {
    hasMoved.current = focus;
    Sound.silence();
    setNotice('');
    course.patch(lesson.id, { stage: next });
  }

  function finish() {
    hasMoved.current = true;
    Sound.silence();
    course.patch(lesson.id, { stage: 'complete', complete: true });
  }

  function check() {
    if (!question) return;
    if (!matches(question, answer)) {
      course.patch(lesson.id, { attempts: { ...progress.attempts, [questionIndex]: (progress.attempts?.[questionIndex] ?? 0) + 1 } });
      return;
    }
    const passed = [...new Set([...(progress.passed ?? []), questionIndex])];
    if (questionIndex + 1 === lesson.questions.length) {
      course.patch(lesson.id, { passed });
      finish();
    } else {
      hasMoved.current = true;
      Sound.silence();
      setNotice(say('Correct. Try the next part.', '答对了，继续下一题。'));
      course.patch(lesson.id, { passed, question: questionIndex + 1 });
    }
  }

  return <>
    <div className="hc-breadcrumb">
      <a href={route.page('learn')}><ArrowLeft size={16} /> {say('All lessons', '全部课程')}</a>
      <ChevronRight size={15} /><span>{say(...unit.short)}</span>
    </div>
    <div className="hc-room">
      <aside className="card controls hc-room-aside">
        <div className="hc-room-unit"><span className="hc-unit-number">{number(Math.floor(index / 4))}</span>
          <h2>{say(...unit.title)}</h2></div>
        <nav aria-label={say('Lessons in this unit', '本单元课程')}>
          {lessons.slice(position, position + 4).map((item, i) => <a key={item.id} href={route.page('learn', item.id)} aria-current={item.id === lesson.id ? 'page' : undefined}>
            <span className="hc-lesson-number">{number(position + i)}</span><span>{say(...item.title)}</span>
            {course.activities[item.id]?.complete && <Check className="hc-done" size={16} />}
          </a>)}
        </nav>
      </aside>
      <article className="hc-lesson">
        <header className="hc-lesson-header">
          <div className="hc-lesson-meta"><span>{say(`Lesson ${number(index)}`, `第 ${number(index)} 课`)}</span><span><Clock3 size={14} /> {index === 35 ? '35–45' : studyLength.includes(index) ? '20–25' : '12–18'} {say('min', '分钟')}</span></div>
          <h1>{say(...lesson.title)}</h1>
          <p>{say(...lesson.goal)}</p>
        </header>
        <TabStrip active={stage} label={say('Lesson steps', '课程步骤')} onChange={(next) => go(next, false)} tabs={[
          { value: 'listen', text: say('Listen & observe', '听与观察'), id: 'hc-listen-tab', controls: 'hc-listen-panel' },
          { value: 'practice', text: say('Try it', '动手练习'), id: 'hc-practice-tab', controls: 'hc-practice-panel' },
          { value: 'complete', text: say('Review', '回顾'), id: 'hc-review-tab', controls: 'hc-review-panel', disabled: !progress.complete },
        ]} />
        <h2 ref={heading} tabIndex={-1} className="visually-hidden">
          {stage === 'listen' ? say('Listen and observe', '听与观察') : stage === 'practice' ? say('Practice', '动手练习') : say('Lesson complete', '本课完成')}
        </h2>
        <div className="tabpanel hc-lesson-body" id="hc-listen-panel" role="tabpanel" aria-labelledby="hc-listen-tab"
          hidden={stage !== 'listen'} tabIndex={0}>
          {stage === 'listen' && <>
            {lesson.clips.length > 0 && <Examples clips={lesson.clips} feature={lesson.feature} present={route.present} />}
            {lesson.prediction && <fieldset className="hc-prediction">
              <legend>{say(...lesson.prediction.prompt)}</legend>
              {[...lesson.prediction.choices, ['I’m not sure yet', '暂时听不出来'] as const].map((choice, i) =>
                <button className="chip" key={choice[0]} type="button" aria-pressed={progress.prediction === i}
                  onClick={() => course.patch(lesson.id, { prediction: i })}>{say(...choice)}</button>)}
            </fieldset>}
            <div className="hc-observation">
              {lesson.clips.length > 0
                ? <details><summary>{say('What changed?', '听完看看哪里变了')}</summary><p>{say(...lesson.notice)}</p></details>
                : <><strong>{say('Before you start', '动手之前')}</strong><p>{say(...lesson.notice)}</p></>}
            </div>
            <div className="actions">
              <button type="button" className="btn primary" onClick={() => go('practice')}>{say('Try it', '动手练习')} <ArrowRight size={16} /></button>
            </div>
          </>}
        </div>
        <div className="tabpanel hc-lesson-body" id="hc-practice-panel" role="tabpanel" aria-labelledby="hc-practice-tab"
          hidden={stage !== 'practice'} tabIndex={0}>
          {stage === 'practice' && <>
            {facingStudio && lesson.studio && project
              ? <Studio kind={lesson.studio} project={project} save={(value) => course.saveProject(lesson.id, value)} onPass={() => {
                  course.saveProject(lesson.id, project);
                  course.patch(lesson.id, { studioPassed: true });
                  if (lesson.questions.length === 0) finish();
                  else setNotice(say('Project saved. Now try the transfer questions.', '作品已保存。接着做迁移题。'));
                }} />
              : question
                ? <>
                    {lesson.questions.length > 1 && <p className="hc-question-count">{say(`Exercise ${questionIndex + 1} of ${lesson.questions.length}`, `练习 ${questionIndex + 1} / ${lesson.questions.length}`)}</p>}
                    {notice && <p className="hc-inline-success" role="status"><Check size={16} /> {notice}</p>}
                    <Exercise key={`${questionIndex}-${Boolean(progress.retry)}`} question={question} answer={answer} attempts={progress.attempts?.[questionIndex] ?? 0}
                      onAnswer={(next) => course.patch(lesson.id, { answers: { ...progress.answers, [questionIndex]: next } })} onCheck={check} />
                    {lesson.retry && questionIndex === 0 && !progress.retry && (progress.attempts?.[0] ?? 0) > 1 && <div className="hc-observation">
                      <details><summary>{say('See a worked example', '看一个分步示例')}</summary><p>{say(...lesson.retry.example)}</p>
                        <button className="btn" type="button" onClick={() => {
                          Sound.silence();
                          course.patch(lesson.id, { retry: true, answers: { ...progress.answers, 0: [] }, attempts: { ...progress.attempts, 0: 0 } });
                        }}>{say('Try a fresh example', '换一个新例子试试')}</button>
                      </details>
                    </div>}
                  </>
                : <div className="actions"><button className="btn primary" type="button" onClick={finish}>{say('Back to review', '返回回顾')} <ArrowRight size={16} /></button></div>}
          </>}
        </div>
        <div className="tabpanel hc-lesson-body hc-complete card controls" id="hc-review-panel" role="tabpanel" aria-labelledby="hc-review-tab"
          hidden={stage !== 'complete'} tabIndex={0}>
          {stage === 'complete' && <>
            <span className="hc-complete-icon"><Check size={25} /></span>
            <h2>{say('Lesson complete', '本课已完成')}</h2>
            <p>{say(...lesson.notice)}</p>
            <div className="actions">
              <a className="btn primary" href={route.page('learn', lessons[index + 1]?.id ?? 'works')}>
                {lessons[index + 1] ? say('Next lesson', '下一课') : say('View my projects', '查看我的作品')} <ArrowRight size={16} />
              </a>
              <button type="button" className="btn" onClick={() => setReset(!reset)} aria-expanded={reset}><RotateCcw size={15} /> {say('Practise again', '再练一遍')}</button>
              {lesson.studio && <button type="button" className="btn" onClick={() => {
                hasMoved.current = true;
                course.patch(lesson.id, { stage: 'practice', studioPassed: false, complete: false, question: 0, passed: [] });
              }}>{say('Edit saved project', '编辑已保存的作品')}</button>}
            </div>
            {reset && <div className="actions">
              <button type="button" className="btn" onClick={() => { course.reset(lesson.id); setReset(false); go('listen'); }}>{say('Start this lesson again', '重新开始本课')}</button>
              <button type="button" className="btn ghost" onClick={() => setReset(false)}>{say('Cancel', '取消')}</button>
            </div>}
          </>}
        </div>
      </article>
    </div>
  </>;
}

function Placement({ route }: { route: AppRoute }) {
  const { tx: say } = useText();
  const checks = [lessons[0].questions[1], lessons[2].questions[0], lessons[4].questions[0]];
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<number[]>([]);
  const [correct, setCorrect] = useState<boolean[]>([]);
  const question = checks[step];
  const start = correct[0] && correct[1] ? correct[2] ? 5 : 4 : 0;
  return <section className="hc-standalone">
    <a className="hc-back" href={route.page('learn')}><ArrowLeft size={16} /> {say('Course outline', '课程目录')}</a>
    <h1>{say('Find your starting point', '测一测从哪里开始')}</h1>
    {question
      ? <>
          <p className="card-sub">{say(`Question ${step + 1} of 3`, `第 ${step + 1} / 3 题`)}</p>
          <Exercise key={step} question={question} answer={answer} attempts={0} onAnswer={setAnswer} onCheck={() => {
            Sound.silence();
            setCorrect([...correct, matches(question, answer)]); setAnswer([]); setStep(step + 1);
          }} />
        </>
      : <div className="hc-lesson-body">
          <p>{say(`Recommended first lesson · ${say(...lessons[start].title)}`, `建议从这课开始 · ${say(...lessons[start].title)}`)}</p>
          <a className="btn primary" href={route.page('learn', lessons[start].id)}>{say('Open lesson', '打开课程')} <ArrowRight size={16} /></a>
        </div>}
  </section>;
}

function Works({ route, course }: { route: AppRoute; course: CourseStore }) {
  const { tx: say } = useText();
  const player = useScore();
  const works = Object.entries(course.projects).filter(([id]) => lessons.some((lesson) => lesson.id === id && lesson.studio));
  const phrases = lessons.flatMap((lesson) => {
    const activity = course.activities[lesson.id];
    const firstQuestion = lesson.questions[0];
    if (!activity?.passed?.includes(0) || !firstQuestion || !activity.answers?.[0]) return [];
    const clips = phraseClips(firstQuestion, activity.answers[0]);
    return clips.length > 0 ? [{ lesson, clips }] : [];
  });
  return <section className="hc-standalone hc-works">
    <a className="hc-back" href={route.page('learn')}><ArrowLeft size={16} /> {say('Course outline', '课程目录')}</a>
    <h1>{say('My projects', '我的作品')}</h1>
    {works.length === 0 && phrases.length === 0
      ? <div className="hc-lesson-body">
          <p>{say('Your arrangement drafts appear here after you edit or save them.', '编辑或保存编配草稿后，可以在这里重新打开和试听。')}</p>
          <a className="btn" href={route.page('learn', 'accompaniment')}>{say('Open the arrangement lesson', '打开编配练习')} <ArrowRight size={16} /></a>
        </div>
      : works.map(([id, project]) => {
          const lesson = lessons.find((item) => item.id === id)!;
          return <div className="card controls hc-project-saved" key={id}>
            <h2>{say(...lesson.title)}</h2>
            <p>{say(`${project.melody.length} bars · G major`, `${project.melody.length} 小节 · G 大调`)}</p>
            <div className="actions">
              {(['a', 'b'] as const).slice(0, lesson.studio === 'draft' ? 1 : 2).map((side) => {
                const key = `${id}-${side}`;
                return <PlaybackButton key={key} playing={player.playing === key} onClick={() => player.play(key, harmonyScore(project, side, 'all', false))}>
                  {player.playing === key ? say('Stop', '停止') : say(`Play ${side.toUpperCase()}`, `试听 ${side.toUpperCase()}`)}
                </PlaybackButton>;
              })}
              <a className="btn ghost" href={route.page('learn', id)}>{say('Open lesson', '打开课程')} <ArrowRight size={16} /></a>
            </div>
            {project.explanation && <p>{project.explanation}</p>}
          </div>;
        })}
    {phrases.map(({ lesson, clips }) => <div className="card controls hc-project-saved" key={lesson.id}>
      <h2>{say(...lesson.title)}</h2>
      <div className="actions">
        {clips.map((clip, index) => {
          if (!clip) return null;
          const version = index === 0 ? 'A' : 'B';
          const key = `${lesson.id}-${version}`;
          return <PlaybackButton key={key} playing={player.playing === key} onClick={() => player.play(key, scoreFor(clip))}>
            {player.playing === key ? say(`Stop ${version}`, `停止 ${version}`) : say(`Play ${version}`, `试听 ${version}`)}
          </PlaybackButton>;
        })}
        <a className="btn ghost" href={route.page('learn', lesson.id)}>{say('Open lesson', '打开课程')} <ArrowRight size={16} /></a>
      </div>
    </div>)}
    <a className="hc-back" href={route.page('learn', 'final-project')}><ArrowRight size={16} /> {say('Go to the final project', '前往结课作品')}</a>
  </section>;
}
