# Deploy

## Opção usada — GitHub Pages (site) + Render (servidor)

O site fica em `https://se7ebrcoder.github.io/quanto-vou-gastar/` e é publicado automaticamente a cada `git push` na `main` (`.github/workflows/deploy-pages.yml`).

**Servidor no Render (uma vez):**
1. Render → **New → Blueprint** → escolha este repositório. O Render lê o `render.yaml`.
2. Quando o Render pedir `GOOGLE_MAPS_SERVER_KEY`, cole a chave de **servidor**.
3. Ao terminar, anote o endereço do serviço (ex.: `https://qvg-api.onrender.com`) e teste `…/api/v1/health`.
4. No plano grátis, o servidor dorme depois de 15 minutos sem uso. A primeira consulta depois disso leva de 30 a 50 segundos.

**GitHub (uma vez):**
1. **Settings → Pages → Source: GitHub Actions.**
2. **Settings → Secrets and variables → Actions**:
   - em *Secrets*, crie `VITE_GOOGLE_MAPS_BROWSER_KEY` com a chave de **navegador**;
   - em *Variables*, crie `VITE_API_BASE_URL` com o endereço do Render, sem barra no final.
3. **Actions → Publicar site no GitHub Pages → Run workflow.**

**Google Cloud:**
- Adicione o referenciador `https://se7ebrcoder.github.io/*` à chave de navegador.
- A chave de servidor fica restrita só por API, porque o Render grátis não tem IP fixo.

O `VITE_BASE` (subpasta do site) é definido pelo próprio workflow. O `404.html` é uma cópia do `index.html` e faz os links diretos (`/quanto-vou-gastar/viagens`) abrirem o app.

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
- [ ] Chave de servidor restrita às APIs Routes e Geocoding (e por IP, quando o servidor tiver IP fixo).
- [ ] Cotas e alertas de faturamento configurados no Google Cloud.
