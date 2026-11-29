import { useState } from 'react';
import type { Project } from './studioModel';

export type Answer = number[];
export interface Activity {
  stage?: 'listen' | 'practice' | 'complete';
  question?: number;
  answers?: Record<number, Answer>;
  attempts?: Record<number, number>;
  passed?: number[];
  complete?: boolean;
  visited?: boolean;
  studioPassed?: boolean;
  prediction?: number;
  retry?: boolean;
}

interface CourseState {
  activities: Record<string, Activity>;
  recent?: string;
  projects: Record<string, Project>;
}

const STORE = 'progression-lab-harmony-course';
const empty: CourseState = { activities: {}, projects: {} };

function load(): CourseState {
  try {
    const data = JSON.parse(localStorage.getItem(STORE) ?? 'null') as CourseState | null;
    if (data?.activities && data.projects) return data;
  } catch { /* Learning is available without browser storage. */ }
  return empty;
}

export function useCourseProgress() {
  const [state, setState] = useState(load);

  function update(change: (previous: CourseState) => CourseState) {
    setState((previous) => {
      const next = change(previous);
      try { localStorage.setItem(STORE, JSON.stringify(next)); }
      catch { /* The current session still keeps its work. */ }
      return next;
    });
  }

  return {
    ...state,
    patch(id: string, changes: Partial<Activity>) {
      update((previous) => ({
        ...previous, recent: id,
        activities: { ...previous.activities, [id]: { ...previous.activities[id], ...changes } },
      }));
    },
    reset(id: string) {
      update((previous) => ({
        ...previous, recent: id,
        activities: { ...previous.activities, [id]: { visited: true } },
      }));
    },
    saveProject(id: string, project: Project) {
      update((previous) => ({
        ...previous, recent: id,
        projects: { ...previous.projects, [id]: project },
      }));
    },
  };
}

export type CourseStore = ReturnType<typeof useCourseProgress>;
