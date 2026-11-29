import { BookOpen, FlaskConical, Volume2 } from 'lucide-react';
import { useText } from './i18n';
import type { useChrome } from './chrome';
import type { AppRoute } from './routes';

export function SiteHeader({ route, chrome }: { route: AppRoute; chrome: ReturnType<typeof useChrome> }) {
  const { tx, tr } = useText();
  const Title = route.learning ? 'p' : 'h1';
  return (
    <>
      <button className="skip-link" type="button" onClick={() => {
        const main = document.getElementById('main');
        main?.focus({ preventScroll: true });
        main?.scrollIntoView();
      }}>{tx('Skip to content', '跳转到主要内容')}</button>
      <header className="site-header">
        <div className="title-row">
          <div>
            <p className="eyebrow">{tx('Interactive music theory', '交互式乐理')}</p>
            <Title className="site-title">{tx('Progression Lab', '和弦进行实验室')}</Title>
            <div className="title-rule" aria-hidden="true"><span /><span /><span /></div>
            <p className="lede">
              {tx('Build and hear chord progressions in the lab, or follow the lessons to learn how harmony works.',
                '在和弦实验里搭建和试听进行，也可以跟着课程一步步听懂和声。')}
            </p>
            <p className="hint sound-note">
              <Volume2 size={14} aria-hidden="true" focusable="false" />
              <span>{tx('Turn on your device’s sound to hear the examples.', '试听前，请打开设备声音。')}</span>
            </p>
            <p className="present-hint">{tx('Alt + Shift + P toggles · Esc exits', 'Alt + Shift + P 切换 · Esc 退出')}</p>
          </div>
          <div className="header-actions">
            <a className="btn ghost language-link" href={route.languageHref} hrefLang={route.target} lang={route.target}>
              {tx('简体中文', 'English')}
            </a>
            <button id="theme" className="btn ghost" type="button" title={tx('Switch between automatic, light and dark colors', '在自动、浅色和深色主题之间切换')} onClick={chrome.changeTheme}>
              {tr('Theme: {theme}', { theme: tr(chrome.theme) })}
            </button>
            <button id="present" className="btn ghost" type="button" aria-pressed={chrome.present} title={tx('Larger text and controls for projecting. Escape exits.', '放大文字和控件，便于投影。按 Esc 退出。')} onClick={chrome.togglePresent}>
              {tx('Present', '演示')}
            </button>
          </div>
        </div>
        <nav className="site-nav" aria-label={tx('Primary navigation', '主导航')}>
          <a href={route.page('lab')} aria-current={!route.learning ? 'page' : undefined}>
            <FlaskConical size={16} aria-hidden="true" focusable="false" />
            <span>{tx('Chord Lab', '和弦实验')}</span>
          </a>
          <a href={route.page('learn')} aria-current={route.learning ? 'page' : undefined}>
            <BookOpen size={16} aria-hidden="true" focusable="false" />
            <span>{tx('Learn', '课程')}</span>
          </a>
        </nav>
      </header>
      <p id="present-status" className="visually-hidden" role="status">
        {chrome.announced ? tr(chrome.present ? 'Presentation mode on. Press Escape to exit.' : 'Presentation mode off.') : ''}
      </p>
    </>
  );
}

export function SiteFooter() {
  const { tx } = useText();
  return (
    <footer className="site-footer">
      <p>
        {tx('This version is a fork of ', '本版本 Fork 自 ')}
        <a href="https://github.com/analyticalchem/chord-progression-lab">analyticalchem/chord-progression-lab</a>
        {tx('. It was rebuilt with React and TypeScript. ', '。本版用 React 和 TypeScript 重构。')}
        <a href="https://github.com/lenuxo/chord-progression-lab">{tx('Fork source on GitHub', '查看 Fork 源码')}</a>
      </p>
    </footer>
  );
}
