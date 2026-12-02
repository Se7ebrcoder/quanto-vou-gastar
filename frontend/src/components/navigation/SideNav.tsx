import { clsx } from 'clsx';
import { NavLink } from 'react-router';
import { APP_NAME } from '@/constants/app.constants';
import { NAV_ITEMS } from './nav-items';
import { ThemeToggle } from './ThemeToggle';

/** Navegação lateral (tablet/desktop), com a mesma linguagem visual da barra de abas. */
export function SideNav() {
  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface p-4 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2">
        <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="size-9 rounded-xl" />
        <span className="leading-tight font-extrabold text-ink">{APP_NAME}</span>
      </div>
      <nav aria-label="Navegação principal">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  clsx('flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-bold transition-colors', isActive ? 'bg-accent-soft text-accent-text' : 'text-ink-2 hover:bg-surface-2')
                }
              >
                <Icon size={20} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto flex items-center gap-3 px-2">
        <ThemeToggle />
        <p className="text-xs text-ink-3">Seus dados ficam salvos apenas neste dispositivo.</p>
      </div>
    </aside>
  );
}
