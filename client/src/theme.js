const STORAGE_KEY = 'gcoeara-theme';

const THEME_COLORS = {
  dark: '#1E1C21',
  light: '#F8F4F8',
};

export function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[next]);

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage blocked — the theme still applies for this visit */
  }

  return next;
}
