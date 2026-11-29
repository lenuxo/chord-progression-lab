import { useRef, useState } from 'react';
import type { ChordInstance } from '../theory';
import type { Pattern } from '../audio';
import { lessons } from './catalog';
import type { Lesson, LessonId, StepId, UnitId } from './catalog';

export interface Draft {
  tonic: number;
  chords: ChordInstance[];
  voicing?: 'smooth' | 'block';
  meter?: string;
  tempo?: number;
  pattern?: Pattern;
}

export interface StepProgress {
  passed?: boolean;
  listened?: string[];
  visual?: boolean;
  guide?: boolean;
  choice?: string;
  selected?: string[];
  attempts?: number;
  wrong?: boolean;
  variant?: number;
  draft?: Draft;
  closing?: string;
  looping?: string;
  reason?: string;
  reasonNote?: string;
}

export interface LessonProgress {
  current: number;
  reviewed?: boolean;
  steps: Partial<Record<StepId, StepProgress>>;
}

export interface CourseProgress {
  recent?: LessonId;
  recentByUnit?: Partial<Record<UnitId, LessonId>>;
  lessons: Partial<Record<LessonId, LessonProgress>>;
}

const STORE = 'chord-progression-lab-course-v1';
export const emptyLesson: LessonProgress = { current: 0, steps: {} };

function readProgress(): CourseProgress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORE) ?? 'null');
    if (saved && typeof saved === 'object' && 'lessons' in saved && saved.lessons && typeof saved.lessons === 'object') {
      const course = saved as CourseProgress;
      return Object.keys(course.lessons).every((id) => {
        const item = course.lessons[id as LessonId];
        return item && Number.isInteger(item.current) && item.steps && typeof item.steps === 'object';
      }) ? course : { lessons: {} };
    }
  } catch {
    /* Learning still works in the current tab when storage is unavailable. */
  }
  return { lessons: {} };
}

export function lessonStatus(lesson: Lesson, progress?: LessonProgress) {
  if (!progress) return 'new';
  if (lesson.steps.every(({ id }) => progress.steps[id]?.passed)) return 'complete';
  return progress.reviewed ? 'reviewed' : 'started';
}

export function nextLesson(progress: CourseProgress, unit?: UnitId) {
  const available = unit ? lessons.filter((lesson) => lesson.unit === unit) : lessons;
  const recentId = (unit && progress.recentByUnit?.[unit]) || progress.recent;
  const recent = available.find((lesson) => lesson.id === recentId);
  if (recent && lessonStatus(recent, progress.lessons[recent.id]) === 'started') return recent;
  return available.find((lesson) => lessonStatus(lesson, progress.lessons[lesson.id]) !== 'complete');
}

export function useCourseProgress() {
  const [progress, setProgress] = useState(readProgress);
  const current = useRef(progress);

  function updateLesson(id: LessonId, update: (lesson: LessonProgress) => LessonProgress) {
    const previous = current.current;
    const unit = lessons.find((lesson) => lesson.id === id)?.unit;
    const next: CourseProgress = {
      ...previous,
      recent: id,
      recentByUnit: unit ? { ...previous.recentByUnit, [unit]: id } : previous.recentByUnit,
      lessons: { ...previous.lessons, [id]: update(previous.lessons[id] ?? emptyLesson) },
    };
    current.current = next;
    setProgress(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* Keep the in-memory copy for navigation within this tab. */
    }
  }
  return { progress, updateLesson };
}

export type CourseStore = ReturnType<typeof useCourseProgress>;
