import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { UpdatePrompt } from '@/components/feedback/UpdatePrompt';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SideNav } from '@/components/navigation/SideNav';

/**
 * Estrutura: barra de abas no celular, menu lateral no computador.
 * O Início ocupa a tela inteira (mapa + painel deslizante); as demais telas rolam com margens de 18px.
 */
export function AppLayout() {
  const { pathname } = useLocation();
  const fullScreen = pathname === '/';
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        {fullScreen ? (
          <main className="relative flex-1">
            <Outlet />
          </main>
        ) : (
          <main className="mx-auto w-full max-w-3xl flex-1 px-[18px] pt-[calc(15px+env(safe-area-inset-top))] pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12">
            <div key={pathname} className="animate-fade-in">
              <Outlet />
            </div>
          </main>
        )}
      </div>
      <BottomNav />
      <UpdatePrompt />
      <ScrollRestoration />
    </div>
  );
}
