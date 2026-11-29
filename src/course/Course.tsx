import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Sound } from '../audio';
import { useText } from '../i18n';
import { createPracticeLab, LabContext } from '../lab';
import { Quiz } from '../Practice';
import type { AppRoute } from '../routes';
import { courseUnits, lessons, localized } from './catalog';
import type { Lesson, StepId, UnitId } from './catalog';
import { EditEnding, FindTonic, ListenEndings, RevealEndings } from './Endings';
import { AnswerFeedback, ClipPlayer } from './Examine';
import type { StepProps } from './Examine';
import { BuildSeventh, FillPredominant, FindDominant, HearPreparation, HearSeventh, ResolveSeventh } from './Harmony';
import { ChooseVersion, MakeA, MakeB, workClips } from './Make';
import { CheckRest, CompareMeters, PlaceRest } from './Rhythm';
import { FindTones, FirstSounds, SharedTones } from './Tones';
import { BuildInKey, ChangeKey, ComparePresets } from './Transpose';
import { ChangeBass, CompareBass, CompareVoices } from './Voicing';
import { lessonStatus, nextLesson } from './progress';
import type { CourseStore, LessonProgress, StepProgress } from './progress';

const activities: Record<StepId, ComponentType<StepProps>> = {
  'first-sounds': FirstSounds,
  'shared-tones': SharedTones,
  'find-tones': FindTones,
  'listen-endings': ListenEndings,
  'reveal-endings': RevealEndings,
  'edit-ending': EditEnding,
  'find-tonic': FindTonic,
  'compare-presets': ComparePresets,
  'change-key': ChangeKey,
  'build-in-g': BuildInKey,
  'compare-voices': CompareVoices,
  'compare-bass': CompareBass,
  'change-bass': ChangeBass,
  'make-a': MakeA,
  'make-b': MakeB,
  'choose-version': ChooseVersion,
  'hear-preparation': HearPreparation,
  'find-dominant': FindDominant,
  'fill-predominant': FillPredominant,
  'hear-seventh': HearSeventh,
  'resolve-seventh': ResolveSeventh,
  'build-seventh': BuildSeventh,
  'compare-meters': CompareMeters,
  'place-rest': PlaceRest,
  'check-rest': CheckRest,
};

function unitProgress(unit: UnitId, progress: CourseStore['progress']) {
  const items = lessons.filter((lesson) => lesson.unit === unit);
  const count = items.filter((lesson) => lessonStatus(lesson, progress.lessons[lesson.id]) === 'complete').length;
  return { items, count, started: items.some((lesson) => progress.lessons[lesson.id]) };
}

export function Course({ route, course, present }: { route: AppRoute; course: CourseStore; present: boolean }) {
  const lesson = lessons.find((item) => item.id === route.lesson);
  const summary = (Object.keys(courseUnits) as UnitId[]).find((unit) => courseUnits[unit].summary === route.lesson);
  return <main className="learn-shell" id="main" tabIndex={-1}>
    {lesson ? <LessonPage key={lesson.id} lesson={lesson} route={route} course={course} present={present} /> :
      summary ? <CourseSummary key={summary} unit={summary} route={route} course={course} /> :
        <CourseIndex route={route} course={course} missing={Boolean(route.lesson)} />}
  </main>;
}

function CourseIndex({ route, course, missing }: { route: AppRoute; course: CourseStore; missing: boolean }) {
  const { tx } = useText();
  const resume = nextLesson(course.progress);
  return <>
    <div className="learn-intro">
      <div>
        <h1>{tx('Learn chord progressions', '从零开始学和弦进行')}</h1>
        <p>{tx('Hear how chords fit together, build your own progression, and experiment with endings and meter. No sheet music or instrument needed.', '从听和弦怎么接开始，搭出自己的进行，再试着改变结尾和拍感。无需识谱或准备乐器。')}</p>
        {missing && <p role="status">{tx('That lesson link is unavailable. Choose a lesson below.', '找不到该课，请从下方选一课。')}</p>}
      </div>
      <div className="learn-start">
        <p>{tx('10–15 minutes per lesson', '每课 10–15 分钟')}</p>
        <a className="btn primary" href={route.page('learn', resume?.id ?? courseUnits.advanced.summary)}>
          {resume ? course.progress.recent ? tx('Continue learning', '继续学习') : tx('Start learning', '开始学和弦') : tx('View your course summary', '查看课程总结')}
        </a>
      </div>
    </div>
    {(Object.keys(courseUnits) as UnitId[]).map((unit) => {
      const { items, count, started } = unitProgress(unit, course.progress);
      const title = localized(courseUnits[unit].title, route.language);
      const resumeUnit = started && nextLesson(course.progress, unit);
      return <section className="learn-unit" key={unit} aria-labelledby={`learn-unit-${unit}`}>
        <div className="learn-unit-head">
          <h2 id={`learn-unit-${unit}`}>{title}</h2>
          <p>{tx(`${count} of ${items.length} complete`, `已完成 ${count} / ${items.length} 课`)}</p>
          {count === items.length ? <a href={route.page('learn', courseUnits[unit].summary)}>{tx('View summary', '查看总结')}</a> :
            resumeUnit ? <a href={route.page('learn', resumeUnit.id)}>{tx('Continue unit', '继续本单元')}</a> :
              <span className="learn-status">{tx('Not started', '未开始')}</span>}
        </div>
        <ol className="learn-syllabus" aria-label={title}>
          {items.map((item) => {
            const status = lessonStatus(item, course.progress.lessons[item.id]);
            const index = lessons.findIndex((lesson) => lesson.id === item.id);
            return <li key={item.id}>
              <a href={route.page('learn', item.id)}>
                <span className="learn-ordinal" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="learn-lesson-name"><strong>{localized(item.title, route.language)}</strong><span>{localized(item.goal, route.language)}</span></span>
                <span className={`learn-status ${status}`}>{status === 'complete' ? tx('Complete', '已完成') : status === 'reviewed' ? tx('Viewed', '已浏览') : status === 'started' ? tx('In progress', '学习中') : tx('Start', '开始')}</span>
              </a>
            </li>;
          })}
        </ol>
      </section>;
    })}
  </>;
}

function LessonPage({ lesson, route, course, present }: { lesson: Lesson; route: AppRoute; course: CourseStore; present: boolean }) {
  const { tx } = useText();
  const progress: LessonProgress = course.progress.lessons[lesson.id] ?? { current: 0, steps: {} };
  const index = Math.min(lesson.steps.length, Math.max(0, progress.current));
  const current = lesson.steps[index];
  const currentProgress = current ? progress.steps[current.id] ?? {} : {};
  const number = lessons.findIndex((item) => item.id === lesson.id) + 1;
  const unit = courseUnits[lesson.unit];
  const next = lessons[number]?.unit === lesson.unit ? lessons[number] : undefined;
  const [revision, reset] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const focusStep = useRef(false);
  const Activity = current && activities[current.id];

  useLayoutEffect(() => {
    course.updateLesson(lesson.id, (old) => old);
  }, [lesson.id]);

  useLayoutEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    stepHeading.current?.focus();
  }, [index, revision]);

  function go(to: number) {
    Sound.silence();
    focusStep.current = true;
    course.updateLesson(lesson.id, (old) => ({ ...old, current: to, reviewed: old.reviewed || to === lesson.steps.length }));
  }
  function restart() {
    Sound.silence();
    focusStep.current = true;
    setConfirmReset(false);
    reset((n) => n + 1);
    course.updateLesson(lesson.id, () => ({ current: 0, steps: {} }));
  }
  function saveStep(id: StepId, patch: Partial<StepProgress>, replace = false) {
    course.updateLesson(lesson.id, (old) => {
      const steps = { ...old.steps, [id]: replace ? patch : { ...old.steps[id], ...patch } };
      if (replace || patch.passed === false && Object.hasOwn(patch, 'draft')) {
        if (id === 'make-a') delete steps['make-b'];
        if (id === 'make-a' || id === 'make-b') delete steps['choose-version'];
        if (id === 'place-rest') delete steps['check-rest'];
      }
      return { ...old, steps };
    });
  }
  return <>
    <div className="learn-breadcrumb"><a href={route.page('learn')}>{tx('All lessons', '全部课程')}</a><span aria-hidden="true">/</span><span>{localized(unit.title, route.language)} · {tx(`Lesson ${number}`, `第 ${number} 课`)}</span></div>
    <div className="learn-lesson-head">
      <h1>{localized(lesson.title, route.language)}</h1>
      <p>{localized(lesson.goal, route.language)}</p>
    </div>
    <div className="learn-layout">
      <aside aria-label={tx('Lesson steps', '本课步骤')}>
        <ol className="learn-steps">
          {lesson.steps.map((step, stepIndex) => <li key={step.id}>
            <button className="learn-step-link" type="button" aria-current={stepIndex === index ? 'step' : undefined} onClick={() => go(stepIndex)}>
              <span aria-hidden="true">{progress.steps[step.id]?.passed ? '✓' : stepIndex + 1}</span>
              <span>{localized(step.title, route.language)}{progress.steps[step.id]?.passed && <span className="visually-hidden">{tx(' · complete', ' · 已完成')}</span>}</span>
            </button>
          </li>)}
        </ol>
        <button className="btn ghost learn-restart" type="button" aria-expanded={confirmReset} onClick={() => setConfirmReset(!confirmReset)}>{tx('Restart lesson', '重做本课')}</button>
        {confirmReset && <div className="learn-reset-confirm">
          <p>{tx('Start this lesson again with a fresh draft?', '用新的草稿重新开始本课？')}</p>
          <div className="learn-actions"><button className="btn" type="button" onClick={restart}>{tx('Restart', '重新开始')}</button><button className="btn ghost" type="button" onClick={() => setConfirmReset(false)}>{tx('Cancel', '取消')}</button></div>
        </div>}
      </aside>
      <section className="learn-work" aria-labelledby="learn-step-title">
        {current && Activity ? <>
          <h2 id="learn-step-title" tabIndex={-1} ref={stepHeading}>{localized(current.title, route.language)}</h2>
          <div className="learn-activity">
            <Activity key={`${current.id}:${currentProgress.variant ?? 0}:${revision}`} progress={currentProgress} present={present}
              previous={(id) => progress.steps[id]}
              patch={(patch) => saveStep(current.id, patch)} />
          </div>
          <div className="learn-step-footer">
            <button className="btn ghost" type="button" disabled={index === 0} onClick={() => go(index - 1)}>{tx('Back', '上一步')}</button>
            <div className="learn-actions">
              <button className="btn ghost" type="button" onClick={() => {
                Sound.silence();
                focusStep.current = true;
                reset((n) => n + 1);
                saveStep(current.id, {}, true);
              }}>{tx('Reset this step', '恢复本步')}</button>
              <button className={currentProgress.passed ? 'btn primary' : 'btn ghost'} type="button" onClick={() => go(index + 1)}>
                {currentProgress.passed ? index + 1 === lesson.steps.length ? tx('Finish lesson', '结束本课') : tx('Next step', '下一步') : tx('Skip this step', '跳过本步')}
              </button>
            </div>
          </div>
        </> : <>
          <h2 id="learn-step-title" tabIndex={-1} ref={stepHeading}>{lessonStatus(lesson, progress) === 'complete' ? tx('Lesson complete', '本课已完成') : tx('Lesson viewed', '本课已浏览')}</h2>
          <p>{lessonStatus(lesson, progress) === 'complete' ? localized(lesson.goal, route.language) : tx('You can revisit any unchecked step to complete this lesson.', '可以回到还未完成的步骤，继续做完练习。')}</p>
          <div className="learn-actions">
            <button className="btn" type="button" onClick={() => go(Math.max(0, lesson.steps.findIndex(({ id }) => !progress.steps[id]?.passed)))}>{tx('Review the steps', '回看步骤')}</button>
            <a className="btn primary" href={route.page('learn', next?.id ?? unit.summary)}>
              {next ? tx('Next lesson', '下一课') : lesson.unit === 'intro' ? tx('Beginner summary', '入门总结') : tx('Advanced summary', '进阶总结')}
            </a>
          </div>
          {lesson.id === 'transpose' && <ReviewQuiz />}
        </>}
      </section>
    </div>
  </>;
}

export function ReviewQuiz() {
  const { tx } = useText();
  const [practice] = useState(createPracticeLab);
  return <details className="learn-review" onToggle={(event) => { if (!event.currentTarget.open) Sound.silence(); }}><summary>{tx('Review with ear training', '打开听力训练复习')}</summary>
    <LabContext.Provider value={practice}>
      <Quiz allowLoad={false} renderFeedback={(outcome, detail) => <AnswerFeedback outcome={outcome} detail={detail} />} />
    </LabContext.Provider>
  </details>;
}

function CourseSummary({ unit, route, course }: { unit: UnitId; route: AppRoute; course: CourseStore }) {
  const { tx } = useText();
  const { items, count } = unitProgress(unit, course.progress);
  const advanced = nextLesson(course.progress, 'advanced');
  const advancedStarted = unitProgress('advanced', course.progress).started;
  const [playback, setPlayback] = useState<StepProgress>({});
  const work = course.progress.lessons.make?.steps;
  const clips = workClips(work?.['make-a'], work?.['make-b']);
  return <section className="learn-work learn-summary">
    <h1>{unit === 'intro' ? tx('Beginner summary', '入门总结') : tx('Advanced summary', '进阶总结')}</h1>
    <p>{tx(`${count} of ${items.length} lessons complete`, `已完成 ${count} / ${items.length} 课`)}</p>
    {count === items.length && <p className="learn-status complete">{unit === 'intro' ? tx('Beginner complete', '入门已完成') : tx('Advanced complete', '进阶已完成')}</p>}
    <ul className="learn-results">{items.map((lesson) => <li key={lesson.id}>
      <a href={route.page('learn', lesson.id)}>{localized(lesson.title, route.language)}</a>
      <span>{lessonStatus(lesson, course.progress.lessons[lesson.id]) === 'complete' ? tx('Complete', '已完成') : tx('Open lesson', '打开课程')}</span>
    </li>)}</ul>
    {unit === 'intro' && clips.length > 0 && <>
      <h2>{tx('Your two endings', '你的两个结尾')}</h2>
      <ClipPlayer clips={clips} progress={playback} patch={(patch) => setPlayback((old) => ({ ...old, ...patch }))} showNumerals loopable />
    </>}
    {unit === 'intro' && <ReviewQuiz />}
    <div className="learn-actions">
      <a className="btn" href={route.page('learn')}>{tx('All lessons', '全部课程')}</a>
      {unit === 'intro' && <a className="btn primary" href={route.page('learn', advanced?.id ?? courseUnits.advanced.summary)}>
        {advanced ? advancedStarted ? tx('Continue advanced lessons', '继续进阶') : tx('Start advanced lessons', '开始进阶') : tx('Advanced summary', '进阶总结')}
      </a>}
    </div>
  </section>;
}
