import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { APIProvider } from '@vis.gl/react-google-maps';
import { env, isGoogleMapsConfigured } from '@/constants/env';
import { DataBootstrap } from './DataBootstrap';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

export function AppProviders({ children }: { children: ReactNode }) {
  const content = (
    <QueryClientProvider client={queryClient}>
      <DataBootstrap>{children}</DataBootstrap>
    </QueryClientProvider>
  );
  // A Maps JavaScript API só é carregada quando há chave de navegador configurada.
  return isGoogleMapsConfigured ? (
    <APIProvider apiKey={env.googleMapsBrowserKey} language="pt-BR" region="BR" libraries={['places', 'marker']}>
      {content}
    </APIProvider>
  ) : (
    content
  );
}
