import { Moon, Sun, SunMoon } from 'lucide-react';
import { useThemeStore, type ThemePreference } from '@/app/theme/theme.store';

const NEXT: Record<ThemePreference, ThemePreference> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<ThemePreference, string> = {
  system: 'Tema automático (segue o aparelho)',
  light: 'Tema claro',
  dark: 'Tema escuro',
};

/** Alterna o tema: automático → claro → escuro. A escolha fica salva no aparelho. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const Icon = preference === 'system' ? SunMoon : preference === 'light' ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={() => setPreference(NEXT[preference])}
      aria-label={`${LABEL[preference]}. Tocar para trocar.`}
      title={LABEL[preference]}
      className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-ink-2 transition-colors hover:text-accent-text ${className}`}
    >
      <Icon size={20} aria-hidden />
    </button>
  );
}
