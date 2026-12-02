/** Configuração pública do frontend (somente chaves de NAVEGADOR, restritas por domínio). */
export const env = {
  googleMapsBrowserKey: import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY ?? '',
  googleMapsMapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, ''),
} as const;

export const isGoogleMapsConfigured = env.googleMapsBrowserKey.length > 0;
