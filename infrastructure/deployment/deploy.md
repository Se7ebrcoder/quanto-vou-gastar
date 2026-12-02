# Deploy

## Opção 1 — Docker Compose (um servidor)
1. `cp backend/.env.example backend/.env` e preencha `GOOGLE_MAPS_SERVER_KEY`.
2. Exporte `VITE_GOOGLE_MAPS_BROWSER_KEY` (e `VITE_GOOGLE_MAPS_MAP_ID`).
3. `docker compose up -d --build` → app em `http://localhost:8080`.
4. Coloque um proxy com HTTPS na frente (obrigatório para PWA instalável e GPS fora de localhost).

## Opção 2 — Frontend estático + backend separado
- Frontend: `npm run build --workspace frontend` → publique `frontend/dist` em qualquer CDN
  (Vercel, Netlify, Cloudflare Pages) com fallback de SPA para `index.html` e
  `Cache-Control: no-cache` em `sw.js`.
- Defina `VITE_API_BASE_URL` com a URL pública do backend e inclua o domínio do frontend em `CORS_ORIGINS`.
- Backend: `npm run build --workspace backend` → `node backend/dist/server.js` (Render, Railway, Fly.io, VM).

## Checklist
- [ ] HTTPS ativo.
- [ ] Chave de navegador restrita por referenciador (domínio do app) e às APIs Maps JavaScript + Places (New).
- [ ] Chave de servidor restrita por IP e às APIs Routes, Places (New) e Geocoding.
- [ ] Cotas e alertas de faturamento configurados no Google Cloud.
