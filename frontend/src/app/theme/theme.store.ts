import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

/** Mesma chave lida pelo script inline do index.html (evita "piscar" o tema errado ao abrir). */
export const THEME_STORAGE_KEY = 'qvg-theme';

const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#F5F7F6', dark: '#0A1211' };
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function systemTheme(): ResolvedTheme {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function resolve(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? systemTheme() : preference;
}

/** Aplica o tema no <html> e na cor da barra do navegador/sistema. */
function apply(theme: ResolvedTheme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}

interface ThemeState {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>()((set) => {
  const preference = readPreference();
  return {
    preference,
    resolved: resolve(preference),
    setPreference: (next) => {
      try {
        if (next === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
        else localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Armazenamento indisponível: o tema vale só nesta sessão.
      }
      const resolved = resolve(next);
      apply(resolved);
      set({ preference: next, resolved });
    },
  };
});

/** Liga o tema ao sistema operacional enquanto a preferência for "automático". */
export function initTheme() {
  apply(useThemeStore.getState().resolved);
  if (typeof window.matchMedia !== 'function') return;
  window.matchMedia(DARK_QUERY).addEventListener('change', () => {
    const { preference } = useThemeStore.getState();
    if (preference !== 'system') return;
    const resolved = systemTheme();
    apply(resolved);
    useThemeStore.setState({ resolved });
  });
}
