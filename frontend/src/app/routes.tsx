import { createBrowserRouter } from 'react-router';
import { HomePage } from '@/modules/trip-calculator/pages/HomePage';
import { AppLayout } from './layouts/AppLayout';
import { NotFoundPage } from './layouts/NotFoundPage';
import { RouteLoading } from './layouts/RouteLoading';

/**
 * A tela inicial é carregada imediatamente; as demais sob demanda (code splitting).
 * Todas são pré-cacheadas pelo Service Worker, então continuam disponíveis offline.
 */
export const router = createBrowserRouter(
  [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <RouteLoading />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'veiculos',
        lazy: async () => ({ Component: (await import('@/modules/vehicles/pages/VehiclesPage')).VehiclesPage }),
      },
      {
        path: 'viagens',
        lazy: async () => ({ Component: (await import('@/modules/trip-history/pages/TripHistoryPage')).TripHistoryPage }),
      },
      {
        path: 'viagens/:id',
        lazy: async () => ({ Component: (await import('@/modules/trip-history/pages/TripDetailsPage')).TripDetailsPage }),
      },
      {
        path: 'combustiveis',
        lazy: async () => ({ Component: (await import('@/modules/fuel-comparison/pages/FuelsPage')).FuelsPage }),
      },
      {
        path: 'postos',
        lazy: async () => ({ Component: (await import('@/modules/gas-stations/pages/GasStationsPage')).GasStationsPage }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  ],
  // No GitHub Pages o app fica numa subpasta (ex.: /quanto-vou-gastar/).
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
