import { defineConfig, devices } from '@playwright/test';

const PORT = 4176;

/**
 * Os testes E2E usam um build próprio (dist-e2e), SEM chaves do Google, numa porta separada:
 * - são determinísticos (o backend é simulado com page.route);
 * - não consomem a cota do Google;
 * - não interferem no build/preview normal do projeto.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    // Service workers bloqueados: garantem que as respostas simuladas (page.route) interceptem as chamadas.
    serviceWorkers: 'block',
  },
  webServer: {
    command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 180_000,
    // Variáveis do ambiente têm prioridade sobre o .env: o app é construído sem chaves.
    env: { VITE_GOOGLE_MAPS_BROWSER_KEY: '', VITE_API_BASE_URL: '' },
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
});
