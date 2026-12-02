# Quanto Vou Gastar?

PWA para descobrir, antes de sair, quanto uma viagem vai custar em combustível — usando a **distância real pelas vias** (Google Routes API), o consumo do seu veículo para cada combustível e o preço que você informar.

## Funcionalidades

| Seção | O que faz |
|---|---|
| **Início** | Origem por GPS, pesquisa (com sugestões) ou toque no mapa; até 8 paradas no caminho (reordenáveis, com custo por trecho); destino; rota real com alternativas e marcadores arrastáveis; ida, volta ou ida e volta (trechos calculados separadamente); veículo, combustível, consumo (cidade/estrada/média/personalizado) e preço; passageiros e despesas (pedágio com estimativa do Google, estacionamento, alimentação, outras); **Resumo da Viagem**. |
| **Meus Veículos** | Cadastro, edição, exclusão e veículo padrão; consumo por combustível (um flex rende diferente com gasolina e etanol). |
| **Minhas Viagens** | Histórico em IndexedDB, detalhes, exclusão, **refazer simulação offline** (as rotas ficam salvas), comparação lado a lado e custos acumulados. |
| **Combustíveis** | "Qual compensa mais?" com o consumo real de cada combustível (sem aplicar a regra dos 70%) e configuração de preços com histórico. |
| **Postos** | Postos no trajeto, na origem, no destino ou perto de você (Google Places API New), filtros por combustível, preços publicados pelo Google **com a data de atualização**, e preços informados por você. Nenhum preço é inventado. |

Funciona offline para veículos, histórico, configurações e cálculos com rotas já salvas. Instalável no Android, iOS e desktop.

## Início rápido

```bash
npm install
cp backend/.env.example backend/.env       # preencha GOOGLE_MAPS_SERVER_KEY
cp frontend/.env.example frontend/.env     # preencha VITE_GOOGLE_MAPS_BROWSER_KEY
npm run dev                                 # API :3333 + app :5173
```

Sem chaves, o app abre e todas as funções locais funcionam; mapa, rotas e postos mostram uma mensagem clara de que a integração não está configurada. Detalhes em [docs/setup.md](docs/setup.md).

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Backend e frontend em modo desenvolvimento |
| `npm test` | Testes unitários e de integração (Vitest) |
| `npm run test:e2e` | Testes ponta a ponta (Playwright, mobile + desktop) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict |
| `npm run build` | Build de produção (backend + PWA) |

## Documentação

- [Arquitetura e módulos](docs/architecture.md)
- [API REST](docs/api-documentation.md)
- [Dados locais e banco](docs/database.md)
- [Instalação, chaves do Google e testes](docs/setup.md)
- [Deploy](infrastructure/deployment/deploy.md)

> Todos os valores são **estimativas**. O consumo real varia com trânsito, carga, relevo, velocidade e manutenção.
