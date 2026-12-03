# Arquitetura

## Visão geral

```
┌──────────────── Navegador (PWA) ────────────────┐        ┌──────── Backend (Fastify) ────────┐
│ React + Zustand + TanStack Query                │  HTTP  │ /api/v1                           │
│  ├─ cálculos (funções puras, locais)            │ ─────▶ │  controller → validator (Zod)     │
│  ├─ IndexedDB (veículos, preços, histórico)     │        │    → service → integration        │
│  ├─ Service Worker (Workbox, precache)          │        │  integrations/ google-routes      │
│  └─ Maps JS API + Places Autocomplete           │        │                google-places      │
│     (chave de NAVEGADOR, restrita por domínio)  │        │                google-maps (geo)  │
└─────────────────────────────────────────────────┘        │  (chave de SERVIDOR, protegida)   │
                                                            └───────────────────────────────────┘
```

**Princípios**
- Cálculos (combustível, custo, divisão, comparação) rodam **no dispositivo**: funcionam offline e não dependem do backend.
- O backend existe apenas para o que precisa de proteção: chamadas ao Google com a chave de servidor (Routes e Geocoding), com validação, rate limiting e erros padronizados.
- Sem login: todos os dados do usuário ficam no IndexedDB do dispositivo.
- **A distância usada no consumo vem sempre de uma rota real** (`RouteOption.distanceMeters`).

## Estrutura

```
quanto-vou-gastar/
├── shared/            Contratos TypeScript e schemas Zod usados pelos dois lados
├── frontend/
│   └── src/
│       ├── app/            App, rotas (lazy), layouts, providers (Query, Maps, bootstrap de dados)
│       ├── components/     UI reutilizável: ui/, forms/, cards/, navigation/, feedback/
│       ├── hooks/          useOnlineStatus, useGeolocation
│       ├── services/       api-client (envelope {data}/{error}), database (IndexedDB + migrações)
│       ├── constants/ utils/ styles/
│       └── modules/        um diretório por domínio (abaixo)
├── backend/
│   └── src/
│       ├── config/         environment (Zod), security (CORS, rate limit)
│       ├── integrations/   google-routes, google-maps (geocoding)
│       ├── modules/        maps, routes, gas-stations (controller, service, routes)
│       ├── shared/         errors, middleware (error handler), validators, utils (http client)
│       ├── database/       migrations SQL (preparação para sincronização futura)
│       ├── routes/         registro das rotas versionadas
│       ├── app.ts / server.ts
├── docs/  infrastructure/  docker-compose.yml
```

## Módulos do frontend

Cada módulo segue o mesmo padrão interno (só os diretórios necessários existem):
`types/ constants/ calculations/ validators/ services/ store/ hooks/ components/ pages/ tests/ index.ts`.

| Módulo | Responsabilidade | Peças principais |
|---|---|---|
| `maps` | Mapa, marcadores, seleção no mapa, pesquisa de endereços, geocodificação | `TripMap`, `PlaceSearchInput`, `usePlaceSuggestions` (Places Autocomplete; sem chave de navegador usa Geocoding via backend), `pointFromCoordinates` |
| `routes` | Rota mais rápida, ida/volta, paradas | `pointsForDirection` (sequência de pontos de cada sentido), `fetchLegRoutes`, `useTripRoutes` (recalcula ao mudar pontos/modalidade; reaproveita rotas salvas), `decodePolyline` |
| `trip-calculator` | Motor de cálculo e tela inicial | `litersNeeded`, `calculateTripCost` (por trecho, precisão interna), `buildTripEstimate` (orquestração pura), `useTripDraftStore` (viagem em preparação, com km/l e preço, persistida), `validateKmPerLiter`/`validatePrice`, `TripSummary`, `HomePage` |
| `trip-history` | Histórico, detalhes, reuso, comparação | `createTripRecord`, `tripRecordToDraft`, `computeHistoryStats`, `tripsRepository` |

### Fluxo de cálculo

```
origem/paradas/destino ─▶ useTripRoutes ─▶ POST /routes/calculate (um por sentido, com intermediates) ─▶ draft.routes
draft (rota mais rápida + km/l + R$/L) ─▶ buildTripEstimate
      └─ calculateTripCost (cada sentido e cada trecho entre paradas: km ÷ km/l × R$/L)
─▶ TripSummary (arredondamento a 2 casas só na exibição/armazenamento)
```

O resultado é recalculado automaticamente (`useMemo`) a cada mudança e aparece assim que os dados estão completos. O botão **Salvar viagem** grava no histórico.

## Experiência no celular

A tela inicial segue o layout "mapa em tela cheia" (handoff em `Melhorar design do PWA/design_handoff_qvg_mobile`):

- **Mapa ocupando a tela** com o cartão de busca por cima (`TripSearchCard`): origem, paradas opcionais, destino e o botão de inverter.
- **Painel deslizante** (`MapSheet`) com três alturas (peek, meio e cheio). Arrastar a alça encaixa na altura mais próxima, e tocar nela alterna as alturas. No computador (≥ 768 px), o painel fica fixo à direita do mapa.
- **Tela única**: tipo de viagem, km por litro e preço do litro no painel; o total aparece na hora e também no cabeçalho do painel (legível mesmo recolhido).
- Ao calcular, a viagem é salva automaticamente em Minhas Viagens, com um aviso na tela e uma vibração curta (quando o aparelho suporta).
- **Tema claro e escuro**: as cores são tokens CSS (`styles/index.css`), e o escuro é aplicado por `data-theme` no `<html>`. A escolha (automático, claro ou escuro) fica salva em `localStorage` (`qvg-theme`), e um script em `index.html` aplica o tema antes de desenhar a página, para a tela não piscar. O mapa do Google também troca o esquema de cores.
- Fonte Manrope (`@fontsource-variable/manrope`), com números tabulares nos valores.

## PWA e offline
- `vite-plugin-pwa` (Workbox, `generateSW`): precache de todo o app (inclusive rotas lazy), fallback de navegação para `index.html`.
- APIs e Google Maps: `NetworkOnly` — dados externos **nunca** são servidos de cache como se fossem atuais.
- Atualização com `registerType: 'prompt'`: o usuário escolhe quando atualizar; IndexedDB usa migrações versionadas, então os dados são preservados. O app também pede `navigator.storage.persist()`.
- Indicador de conexão (`OfflineBanner`) e mensagens específicas em cada função que precisa de rede.

## Segurança
- Duas chaves: navegador (Maps JS + Places Autocomplete, restrita por referenciador) e servidor (Routes e Geocoding, nunca enviada ao cliente).
- Backend: Helmet, CORS restrito, rate limiting (`@fastify/rate-limit`), limite de corpo (512 KB), validação Zod, timeouts nas integrações e erros sem detalhes internos.

## Convenções
Componentes em PascalCase, hooks com `use`, arquivos `*.service.ts`, `*.types.ts`, `*.validator.ts`, `*.constants.ts`, pastas em kebab-case, TypeScript strict com `noUncheckedIndexedAccess`, sem `any` (regra de lint).
