# Instalação e configuração

## Requisitos
Node.js 20+ (testado no 24) e npm 10+.

## 1. Dependências
```bash
npm install
```

## 2. Chaves do Google Maps Platform
No [Google Cloud Console](https://console.cloud.google.com/google/maps-apis), em um projeto com faturamento ativo:

**Chave de navegador** → `frontend/.env`
- APIs: **Maps JavaScript API** e **Places API (New)**.
- Restrição: *Referenciadores HTTP* (`http://localhost:5173/*` e o domínio de produção).
- Crie um **Map ID** (Map Management, tipo JavaScript, vetorial) para os marcadores avançados. Em desenvolvimento, `DEMO_MAP_ID` funciona.

**Chave de servidor** → `backend/.env`
- APIs: **Routes API**, **Places API (New)** e **Geocoding API**.
- Restrição: *Endereços IP* do servidor.

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

| Variável | Onde | Descrição |
|---|---|---|
| `VITE_GOOGLE_MAPS_BROWSER_KEY` | frontend | Chave de navegador (mapa e sugestões de endereço) |
| `VITE_GOOGLE_MAPS_MAP_ID` | frontend | Map ID (padrão `DEMO_MAP_ID`) |
| `VITE_API_BASE_URL` | frontend | URL do backend; vazio = mesma origem (`/api`, proxy do Vite no dev) |
| `GOOGLE_MAPS_SERVER_KEY` | backend | Chave de servidor (nunca vai para o frontend) |
| `PORT`, `HOST` | backend | Padrão `3333`, `0.0.0.0` |
| `CORS_ORIGINS` | backend | Origens permitidas, separadas por vírgula |
| `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW` | backend | Padrão 60 por `1 minute` por IP |
| `EXTERNAL_TIMEOUT_MS` | backend | Timeout das chamadas ao Google (padrão 10000) |

Funcionamento parcial:
- Sem chave de navegador: o mapa mostra um aviso e a pesquisa de endereços usa a Geocoding API pelo backend.
- Sem chave de servidor: rotas, geocodificação e postos respondem `503` com mensagem clara. As funções locais continuam funcionando.

## 3. Executar
```bash
npm run dev            # backend em :3333 e frontend em :5173 (proxy /api → :3333)
```
O GPS exige HTTPS fora de `localhost`. Para testar no celular, use `vite --host` com um túnel HTTPS, ou faça o deploy.

## 4. Testes
```bash
npm test               # Vitest: cálculos, validações, IndexedDB (fake-indexeddb), API (fastify.inject com fetch simulado)
npx playwright install chromium   # uma vez
npm run test:e2e       # Playwright: fluxos principais em Pixel 7 e Desktop Chrome
```
Os testes não chamam o Google: o backend recebe um `fetch` falso e os testes E2E interceptam `/api/v1/*` com respostas fixas.

Para validar a integração real, com as chaves configuradas: `npm run dev` e calcule uma rota (ex.: São Paulo → Campinas). Os postos aparecem em **Postos → No trajeto**.

## 5. Build
```bash
npm run build          # backend/dist/server.js + frontend/dist (PWA com sw.js e manifest)
npm run preview -w frontend
```

## 6. Ícones do PWA
A fonte é `frontend/public/icons/icon.svg`. Para regenerar os PNGs (192, 512, maskable, apple-touch) e o favicon:
```bash
npm run generate-pwa-assets -w frontend
mv frontend/public/icons/favicon.ico frontend/public/favicon.ico
```
