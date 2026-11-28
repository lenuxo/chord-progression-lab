import { useSyncExternalStore } from 'react';
import type { Language } from './i18n';

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

const readHash = () => window.location.hash;

function hashHref(path: string, params: URLSearchParams) {
  const query = params.toString();
  return `#${path}${query ? `?${query}` : ''}`;
}

export function useAppRoute() {
  const fragment = useSyncExternalStore(subscribe, readHash).slice(1);
  const separator = fragment.indexOf('?');
  const path = separator < 0 ? fragment : fragment.slice(0, separator);
  const params = new URLSearchParams(separator < 0 ? '' : fragment.slice(separator + 1));
  const learnPath = /^\/learn(?:\/([^/]+))?\/?$/.exec(path);
  const learning = learnPath !== null;
  const lesson = learnPath?.[1] ?? null;
  const currentPath = learning ? lesson ? `/learn/${lesson}` : '/learn' : '/';
  const language: Language = params.get('lang') === 'zh' ? 'zh-CN' : 'en';
  const target = language === 'en' ? 'zh-CN' : 'en';
  const present = params.get('present') === '1';
  const translated = new URLSearchParams(params);
  if (target === 'zh-CN') translated.set('lang', 'zh');
  else translated.delete('lang');

  function page(view: 'lab' | 'learn', lessonId?: string) {
    const next = view === 'learn' ? lessonId ? `/learn/${lessonId}` : '/learn' : '/';
    return hashHref(next, params);
  }

  function setPresent(on: boolean) {
    const next = new URLSearchParams(params);
    if (on) next.set('present', '1');
    else next.delete('present');
    // Presentation is a setting on the current page, so it does not add a Back step.
    window.location.replace(hashHref(currentPath, next));
  }

  return { language, target, languageHref: hashHref(currentPath, translated), learning, lesson, page, present, setPresent };
}

export type AppRoute = ReturnType<typeof useAppRoute>;
