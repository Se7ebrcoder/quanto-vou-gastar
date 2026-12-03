# Quanto Vou Gastar?

PWA para descobrir, antes de sair, quanto uma viagem vai custar em combustível — usando a **distância real pelas vias** (Google Routes API), quantos km seu carro faz por litro e o preço do litro que você informar.

## Funcionalidades

| Seção | O que faz |
|---|---|
| **Início** | Tudo numa tela só: origem (GPS, pesquisa ou toque no mapa), até 8 paradas no caminho (com custo por trecho) e destino; ida, volta ou ida e volta (cada sentido calculado separadamente, sempre pelo **caminho mais rápido**); **km por litro** e **preço do litro**. O total aparece na hora, sem botão de calcular. |
| **Minhas Viagens** | Histórico em IndexedDB, detalhes, exclusão, **refazer viagem offline** (as rotas ficam salvas), comparação lado a lado e custos acumulados. |

O app é de **cálculo**, não de navegação: não oferece rotas alternativas, postos nem cadastro de veículos. Consumo e preço ficam lembrados para a próxima viagem.

Funciona offline para o histórico e para recalcular viagens com rotas já salvas. Instalável no Android, iOS e desktop.

## Início rápido

```bash
npm install
cp backend/.env.example backend/.env       # preencha GOOGLE_MAPS_SERVER_KEY
cp frontend/.env.example frontend/.env     # preencha VITE_GOOGLE_MAPS_BROWSER_KEY
npm run dev                                 # API :3333 + app :5173
```

Sem chaves, o app abre e todas as funções locais funcionam; mapa e rotas mostram uma mensagem clara de que a integração não está configurada. Detalhes em [docs/setup.md](docs/setup.md).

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
