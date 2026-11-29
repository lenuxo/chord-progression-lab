import { useSyncExternalStore } from 'react';
import type { Language } from './i18n';

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

const readHash = () => window.location.hash;
const labPanels = { progression: 'h-prog', keyboard: 'h-keys', circle: 'h-circle', voices: 'h-vl' } as const;
type LabPanel = keyof typeof labPanels;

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
  const panel = params.get('panel');
  const labPanel = !learning && panel && Object.hasOwn(labPanels, panel) ? labPanels[panel as LabPanel] : null;
  const translated = new URLSearchParams(params);
  if (target === 'zh-CN') translated.set('lang', 'zh');
  else translated.delete('lang');

  function page(view: 'lab' | 'learn', lessonId?: string) {
    const next = view === 'learn' ? lessonId ? `/learn/${lessonId}` : '/learn' : '/';
    const query = new URLSearchParams(params);
    query.delete('panel');
    return hashHref(next, query);
  }

  function labSection(section: LabPanel) {
    const query = new URLSearchParams(params);
    query.set('panel', section);
    return hashHref('/', query);
  }

  function setPresent(on: boolean) {
    const next = new URLSearchParams(params);
    if (on) next.set('present', '1');
    else next.delete('present');
    // Presentation is a setting on the current page, so it does not add a Back step.
    window.location.replace(hashHref(currentPath, next));
  }

  return { language, target, languageHref: hashHref(currentPath, translated), learning, lesson, page, labPanel, labSection, present, setPresent };
}

export type AppRoute = ReturnType<typeof useAppRoute>;
