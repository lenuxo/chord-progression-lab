import { useEffect, useLayoutEffect, useState } from 'react';

const root = document.documentElement;
const themes = ['auto', 'light', 'dark'] as const;
type Theme = (typeof themes)[number];
const THEME_KEY = 'chord-progression-lab-theme';

export function useChrome(present: boolean, setPresent: (on: boolean) => void) {
  const [theme, setTheme] = useState<Theme>(() => {
    const value = root.dataset.theme;
    return value === 'light' || value === 'dark' ? value : 'auto';
  });
  const [announced, setAnnounced] = useState(present);

  function changeTheme() {
    const next = themes[(themes.indexOf(theme) + 1) % themes.length];
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* Storage can be disabled. */
    }
  }
  useLayoutEffect(() => {
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);
  useLayoutEffect(() => {
    root.toggleAttribute('data-present', present);
    if (!present && document.fullscreenElement === root) void document.exitFullscreen().catch(() => {});
  }, [present]);

  function changePresent(on: boolean) {
    root.toggleAttribute('data-present', on);
    setPresent(on);
    setAnnounced(true);
    if (on && document.fullscreenEnabled && !document.fullscreenElement)
      void root.requestFullscreen().catch(() => {});
    else if (!on && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey && event.shiftKey && event.code === 'KeyP') {
        event.preventDefault();
        changePresent(!present);
      } else if (event.key === 'Escape' && present) changePresent(false);
    };
    const handleFullscreen = () => {
      if (!document.fullscreenElement && present) changePresent(false);
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, [present, setPresent]);

  return { theme, present, announced, changeTheme, togglePresent: () => changePresent(!present) };
}
