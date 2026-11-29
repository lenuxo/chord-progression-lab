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
  const locationKey = route.learning ? `learn:${route.lesson ?? ''}` : `lab:${route.labPanel ?? ''}`;
  const previousLocation = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (previousLocation.current === locationKey) return;
    const entering = previousLocation.current !== null;
    previousLocation.current = locationKey;
    if (!entering && !route.labPanel) return;
    lab.stop();
    Sound.silence();
    if (!route.learning) lab.applyAudioSettings();
    const panel = route.labPanel && document.getElementById(route.labPanel);
    if (panel) {
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start' });
    } else {
      window.scrollTo(0, 0);
      document.getElementById('main')?.focus({ preventScroll: true });
    }
  }, [locationKey, route.learning, route.labPanel]);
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
          ? '用和弦实验室探索和弦进行，或通过 36 节互动课程，从认识音高一步步学会为旋律配和声。'
          : 'Explore chord progressions or take 36 interactive lessons from your first notes to harmonising a melody.',
      );
  }, [route.language, route.learning]);
  return (
    <LanguageContext.Provider value={route.language}>
      <SiteHeader route={route} chrome={chrome} />
      {route.learning ? <Course route={route} course={course} /> : <Page present={chrome.present} route={route} />}
      <SiteFooter />
    </LanguageContext.Provider>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');
createRoot(root).render(<App />);
