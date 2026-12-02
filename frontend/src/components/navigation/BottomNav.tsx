import { clsx } from 'clsx';
import { NavLink } from 'react-router';
import { NAV_ITEMS } from './nav-items';

/** Altura da barra de abas sem a área segura (o total no iPhone fica ~84px). */
export const TAB_BAR_HEIGHT = 62;

/** Barra de abas inferior (celular): ícone numa pílula 54×30 + rótulo. */
export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid h-[62px] max-w-lg grid-cols-5">
        {NAV_ITEMS.map(({ to, shortLabel, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                clsx('flex h-full flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors', isActive ? 'text-accent-text' : 'text-ink-3')
              }
            >
              {({ isActive }) => (
                <>
                  <span className={clsx('grid h-[30px] w-[54px] place-items-center rounded-[15px] transition-colors duration-200', isActive && 'bg-accent-soft')}>
                    <Icon size={22} aria-hidden />
                  </span>
                  {shortLabel}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
