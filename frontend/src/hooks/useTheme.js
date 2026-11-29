
import { useEffect, useState } from 'react';

const key = 'neurosti_theme';

function readTheme() {
  try {
    return localStorage.getItem(key) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(key, theme);
    } catch {
      // The theme can still change when storage is unavailable.
    }
  }, [theme]);

  return [theme, () => setTheme((current) => current === 'light' ? 'dark' : 'light')];
}
