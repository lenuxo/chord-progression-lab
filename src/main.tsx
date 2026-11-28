import { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageContext } from './i18n';
import { Page } from './Page';
import { useAppRoute } from './routes';
import { SiteFooter, SiteHeader } from './SiteHeader';
import { useChrome } from './chrome';
import { Sound } from './audio';
import { lab } from './lab';
import { Course } from './course/Course';
import { useCourseProgress } from './course/progress';
import './styles.css';
import './views.css';
import './course/course.css';

function App() {
  const route = useAppRoute();
  const chrome = useChrome(route.present, route.setPresent);
  const course = useCourseProgress();
  const locationKey = route.learning ? `learn:${route.lesson ?? ''}` : 'lab';
  const previousLocation = useRef(locationKey);
  useLayoutEffect(() => {
    if (previousLocation.current === locationKey) return;
    previousLocation.current = locationKey;
    lab.stop();
    Sound.silence();
    if (!route.learning) lab.applyAudioSettings();
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [locationKey, route.learning]);
  useLayoutEffect(() => {
    const chinese = route.language === 'zh-CN';
    document.documentElement.lang = route.language;
    document.title = route.learning
      ? chinese ? '和弦课程 · 和弦进行实验室' : 'Learn · Progression Lab'
      : chinese ? '和弦进行实验室' : 'Progression Lab';
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        chinese
          ? '和弦进行实验室的 Fork 版。用 React 和 TypeScript 重构的和弦工作台，配有五节零基础互动课程。'
          : 'A fork of Progression Lab with a rebuilt React and TypeScript chord workbench and five interactive lessons for beginners.',
      );
  }, [route.language, route.learning]);
  return (
    <LanguageContext.Provider value={route.language}>
      <SiteHeader route={route} chrome={chrome} />
      {route.learning ? <Course route={route} course={course} present={chrome.present} /> : <Page present={chrome.present} />}
      <SiteFooter />
    </LanguageContext.Provider>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');
createRoot(root).render(<App />);
