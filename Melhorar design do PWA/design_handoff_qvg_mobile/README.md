# Handoff: Quanto Vou Gastar? — redesign mobile (opção 1b, passo a passo)

## Visão geral
Redesign do PWA "Quanto Vou Gastar?" para celular. Mudanças principais em relação à versão atual:
- Menu lateral substituído por **barra inferior com 5 abas** (Início, Veículos, Viagens, Combustíveis, Postos).
- Na aba Início, o **mapa ocupa a tela inteira** e o formulário vive num **painel deslizante (bottom sheet)** por cima.
- O cálculo virou um **fluxo em 4 passos**: Rota → Veículo e preço → Passageiros → Resultado.
- Tema **claro e escuro**.

## Sobre os arquivos de design
Os arquivos `.dc.html` deste pacote são **referências de design feitas em HTML** (protótipos com aparência e comportamento), não código de produção. A tarefa é **recriar essas telas no codebase existente** (React 19 + TypeScript + Vite 8, Tailwind 4, lucide-react, Zustand 5, React Router 8, TanStack Query, React Hook Form + Zod 4, idb, @vis.gl/react-google-maps, vite-plugin-pwa), seguindo os padrões do projeto.

Para abrir os protótipos: sirva a pasta com um servidor estático (ex.: `npx serve .`) e abra `Quanto Vou Gastar - Mobile.dc.html`. Toda a UI e a lógica estão em `QVGApp.dc.html` (template + classe `Component` no final do arquivo).

## Fidelidade
**Alta fidelidade.** Cores, tipografia, espaçamentos, raios e interações são finais. O mapa desenhado é só um esboço e deve ser substituído pelo Google Maps (`@vis.gl/react-google-maps`).

---

## Tokens de design

Sugestão para Tailwind 4 (`@theme` + variante escura por `[data-theme="dark"]` ou `.dark`):

```css
@theme {
  --font-sans: "Manrope", system-ui, sans-serif;
  --color-bg: #F5F7F6;       --color-surface: #FFFFFF;  --color-surface-2: #EEF3F1;
  --color-line: #E1E8E6;     --color-ink: #0E1B1A;      --color-ink-2: #4E5F5C;  --color-ink-3: #7F8D8A;
  --color-accent: #0F766E;   --color-accent-ink: #FFFFFF;
  --color-accent-soft: #E2F3EF; --color-accent-text: #0B5F58;
  --color-orange: #E8900C;   --color-orange-soft: #FCEFD9;
  --color-danger: #C2382F;   --color-danger-soft: #FBEAE8;
  --color-hero: #0E5A54;
}
[data-theme="dark"] {
  --color-bg: #0A1211;  --color-surface: #121C1B;  --color-surface-2: #1B2726;
  --color-line: #24322F; --color-ink: #E6EFEC;     --color-ink-2: #A2B2AE;  --color-ink-3: #6F807C;
  --color-accent: #2BB3A3; --color-accent-ink: #03201C;
  --color-accent-soft: #12352F; --color-accent-text: #62D3C4;
  --color-orange: #F2A33A; --color-orange-soft: #38290F;
  --color-danger: #F07167; --color-danger-soft: #3A1A18;
  --color-hero: #0E4A44;
}
```
Sombra: `rgba(12,34,31,.14)` no claro, `rgba(0,0,0,.5)` no escuro.
Use `accent-text` para texto/ícone verde sobre superfícies claras (contraste), e `accent` para preenchimentos.
Cores dos combustíveis: Gasolina comum `#E8900C`, Aditivada `#E4572E`, Etanol `#17A673`, Diesel `#5B6472`.

**Tipografia:** Manrope 400–800 (Google Fonts), com `font-feature-settings: 'tnum'` (algarismos tabulares) no app inteiro.
- Título de tela: 30/800, letter-spacing −0.02em
- Valor principal (hero): 44/800, −0.03em, line-height 1.1
- Título de passo: 20/800
- Título de seção: 17/800
- Corpo/forte: 15/700 · Corpo: 14/400 · Secundário: 13/600 · Legenda: 12/400
- Rótulo de grupo ("IDA", "VOLTA · 2 ROTAS"): 11/800, letter-spacing 0.08em, maiúsculas, cor ink-3

**Raios:** 8 (badges) · 10 (item segmentado) · 12 (ícones, inputs pequenos) · 14 (segmentado, inputs) · 16 (cards, botões grandes) · 20–22 (cards de destaque) · 26 (topo do bottom sheet).
**Espaçamento:** margem lateral das telas 18px; no sheet, 16px; gap entre seções do sheet 20px; gap padrão em listas 8px.
**Alvos de toque:** mínimo 44px (botões de 44–54px de altura).

## Ícones (lucide-react)
Home, Car, ListOrdered/ListChecks (Viagens; no protótipo é lista + relógio), Scale (Combustíveis), Fuel (Postos), ArrowUpDown (inverter), LocateFixed (minha localização), Minus, Plus, ChevronDown, ArrowRight, Gauge, Receipt/BadgeDollarSign (despesas), Save, Pencil, Trash2, Check. Traço 2px, tamanho 18–22px.

---

## Estrutura geral (shell)
- `<Outlet>` das rotas + **TabBar** fixa no rodapé: altura 84px (inclui 22px de safe-area; use `env(safe-area-inset-bottom)`), fundo surface, borda superior 1px line, grid de 5 colunas.
- Item da aba: ícone 22px dentro de uma pílula de 54×30 (raio 15) + rótulo 11/700. Ativo: pílula `accent-soft`, cor `accent-text`. Inativo: pílula transparente, cor ink-3.
- Rotas sugeridas: `/` (Início), `/veiculos`, `/viagens`, `/combustiveis`, `/postos`.
- Telas que não são o Início: container rolável, padding `safe-top + 15px` 18px 24px, `flex-col gap-4/5`, cabeçalho com título 30/800 e subtítulo 14 ink-2.

## Telas

### 1. Início (mapa + bottom sheet, fluxo em 4 passos)
**Camadas (de baixo para cima):**
1. **Mapa** em tela cheia (`<Map>` do vis.gl, sem controles padrão: `disableDefaultUI`). Polilinha da rota escolhida: contorno branco de 11px + linha `accent` de 5px. Marcador A (origem) em `accent`, B (destino) em `orange`, pino com letra branca 12/800. Use estilo de mapa escuro no tema dark (mapId com estilo próprio).
2. **Card de busca** (top: safe-top + 8px, laterais 12px): surface, raio 20, sombra `0 6px 24px`. À esquerda, coluna com círculo vazado (accent, 10px), linha pontilhada e quadrado laranja (10px). Duas linhas de 48px: rótulo 11/600 ink-3 ("Origem"/"Destino") + valor 15/600 com reticências. Divisória de 1px. À direita, botão de inverter 44×44 raio 14 surface-2.
3. **Chips "Marcar origem" / "Marcar destino"** empilhados abaixo do card (top 170, left 12, gap 6): altura 32, raio 16, surface + sombra, 13/600, com marcador colorido (círculo accent / quadrado laranja).
4. **Botão "Minha localização"**: 48×48 redondo, surface, cor accent, à direita (14px), 12px acima do topo do sheet; acompanha a altura do sheet; **fica oculto quando o sheet está em tela cheia**.
5. **Bottom sheet**: fixado acima da TabBar, raio 26 no topo, sombra `0 -8px 30px`. Alça 40×5 (line) clicável/arrastável. Três alturas: **peek 170px**, **meio 360px**, **cheio 690px** (em tela de 844px; prefira calcular por viewport). Transição `height .35s cubic-bezier(.2,.8,.2,1)`. Sugestão: implementar o arraste com pointer events ou usar `vaul`/`react-modal-sheet` com snap points.

**Cabeçalho do sheet (todos os passos):** nome do passo 20/800 à esquerda, "Passo N de 4" 13/600 ink-3 à direita (sem quebra de linha); abaixo, 4 barras de 4px (raio 2, gap 6) — preenchidas em `accent` até o passo atual, demais em `line`.

**Rodapé fixo do sheet (passos 1–3):** borda superior 1px line, padding 10 16 12. Botão "Voltar" (96×54, contorno) a partir do passo 2 + botão principal (flex 1, 54px, raio 16, accent, 16/800): "Continuar" nos passos 1–2, "Calcular viagem" no passo 3.

**Passo 1 — Rota**
- Segmentado "Só ida / Só volta / Ida e volta" (fundo surface-2, padding 4, raio 14; item ativo surface + sombra leve + cor accent-text; 13/700).
- Grupo "IDA": lista horizontal rolável (sangra até a borda) de cards de rota, min-width 156, padding 12×14, raio 16, borda 1.5px. Conteúdo: km 18/800, tempo 13/600 ink-2, "via BR-101" 12 ink-3, badge "Recomendada" (11/800, borda accent, raio 8). Selecionado: borda accent + fundo accent-soft.
- Grupo "VOLTA · N ROTAS": idem. Esconda IDA quando "Só volta" e VOLTA quando "Só ida".

**Passo 2 — Veículo e preço**
- Linha do veículo (botão, raio 16, borda line): ícone carro em quadrado 44 accent-soft, "Meu carro" 15/700, "Onix 1.4 · Gasolina comum" 13 ink-2, ação "Trocar" 13/700 accent-text → abre seletor de veículo (bottom sheet/lista).
- "Consumo usado no cálculo": segmentado Cidade / Estrada / Média / Outro.
- Faixa informativa (accent-soft, raio 12): ícone Gauge + "Usando **9 km/l** (estrada)".
- "Preço do litro · Gasolina comum": input de 54px, raio 14, borda 1.5 line, prefixo "R$", valor 20/800, sufixo "/litro", `inputMode="decimal"`. Legenda: "Informado por você em 02/12/2026. Fica salvo para as próximas simulações."

**Passo 3 — Passageiros**
- "Passageiros" / "Além do motorista" + stepper (fundo surface-2 raio 14; botões 44×44; "+" com fundo surface e sombra). Faixa 0–8.
- Linha de alternância (a linha inteira é clicável): "Incluir motorista na divisão" / "Dividir entre N pessoa(s)" + switch 52×32 (on: accent; off: line), bolinha de 26px que desliza 20px.
- Acordeão "Despesas adicionais" (borda line, raio 16): mostra o total à direita ("Nenhuma" ou R$), seta que gira 180°. Aberto: input "Pedágios, estacionamento e outros" em R$.

**Passo 4 — Resultado** (o sheet vai para tela cheia ao calcular)
- **Card principal** (`hero`, texto branco, raio 22, padding 20): "Sua viagem vai custar aproximadamente" 13.5/600 85%; valor 44/800; "Ida e volta · 315,7 km · 35,08 L"; divisória branca 18%; linha "Por pessoa · 1 pessoa" (sem quebra) + valor 17/800.
- **Grid 2×3** de estatísticas (surface-2, raio 16, padding 12×14): rótulo 12/600 ink-3, valor 17/800, sublegenda 11.5 ink-3. Itens: Distância total, Combustível (L + R$), Tempo estimado, Valor por pessoa, Consumo médio, Preço por litro.
- **Custo por trecho** (borda line, raio 16): linhas Ida/Volta (+ "Despesas adicionais" se > 0) com "km · L" e custo; linha Total com valor em accent-text.
- Aviso 12 ink-3: "Valores estimados. O consumo real varia com trânsito, carga, relevo, velocidade e manutenção do veículo."
- Ações: "Salvar viagem" (largura total, 52px, accent) · "Editar viagem" e "Comparar combustíveis" (2 colunas, 48px, contorno) · "Postos no caminho" (largura total, contorno). Editar volta ao passo 1 com o sheet em "meio".
- Salvar mostra toast no topo: "Viagem salva em Minhas Viagens" (fundo ink, texto bg, raio 14, some em ~2,2s).

### 2. Meus Veículos
Cabeçalho com botão "+" (48×48, raio 16, accent). Card do veículo (surface, borda line, raio 22, padding 16): ícone 52×52 accent-soft; "Meu carro" 17/800 + badge "PADRÃO"; "Carro · Chevrolet · Onix 1.4"; rótulo "GASOLINA COMUM"; 3 mini cards (Cidade / Estrada / Média, valor 16/800); ações "Editar" (contorno) e "Excluir" (danger-soft / danger), 46px. Abaixo, botão tracejado "Adicionar outro veículo" (64px, raio 22).

### 3. Minhas Viagens
Card de resumo (hero, raio 22): "Total estimado · N viagens", valor 34/800; divisória; "Média por viagem" e "Combustível por km" em 2 colunas. Lista de viagens: card com trilha A→B (círculo accent, linha, quadrado laranja), origem e destino 14.5/700 com reticências, meta "02/12/2026, 09:24 · Ida e volta" 12 ink-3; à direita custo 16/800 e km. Tocar abre a viagem no Início.

### 4. Combustíveis
Segmentado "Qual compensa mais? / Preços por litro".
- **Qual compensa mais?** Card de contexto da viagem atual (tipo, km, veículo, origem → destino). Ranking (com ≥ 2 selecionados): cards com barra vertical da cor do combustível, nome, "km/l · R$/L", custo total e etiqueta — o 1º recebe "Compensa mais" (fundo accent-soft, borda accent), os demais "+ R$ diferença". Com < 2: aviso "Selecione ao menos dois combustíveis para comparar." Abaixo, "COMBUSTÍVEIS NA COMPARAÇÃO": card por combustível com checkbox 24px (raio 7), ponto de cor, nome; quando marcado, mostra Consumo e Preço. Combustível sem consumo cadastrado aparece com 55% de opacidade, desabilitado, com a nota "Sem consumo cadastrado".
- **Preços por litro:** lista com ponto de cor, nome, "Atualizado em …" e preço editável.

### 5. Postos no caminho
Chips roláveis "No trajeto / Na origem / No destino / Perto de mim" (36px, raio 18; ativo accent). Mapa compacto (200px, raio 20) com rota e marcadores de posto (círculo ink com ícone) + selo "8 postos no trajeto". Filtro segmentado "Todos / Gasolina / Etanol / Diesel" (ativo: fundo ink, texto bg). Cards de posto (raio 20): ícone Fuel 40×40, nome 15/800, endereço 12.5, distância "0,03 km / da rota"; badges "Aberto agora" (accent-soft) e "★ 4,4 (351)"; "Preço não informado"; botões "Informar preço" (contorno) e "Abrir no Maps" (accent-soft), 44px.

---

## Estado (Zustand) — sugestão
```ts
type TripType = 'ida' | 'volta' | 'idaVolta';
type Consumo = 'cidade' | 'estrada' | 'media' | 'custom';
interface SimulacaoState {
  origem: Place | null; destino: Place | null;
  tipo: TripType; rotaIda: number; rotaVolta: number;
  veiculoId: string; combustivel: FuelKey; consumo: Consumo; consumoCustom?: number;
  precoLitro: number; passageiros: number; incluiMotorista: boolean; despesas: number;
  passo: 0 | 1 | 2 | 3; sheet: 'peek' | 'half' | 'full';
}
```
UI efêmera (sheet, passo) pode ficar num store separado do que é persistido.

**Cálculo:**
```
kmIda   = tipo !== 'volta' ? rotasIda[rotaIda].km : 0
kmVolta = tipo !== 'ida'   ? rotasVolta[rotaVolta].km : 0
litros  = (kmIda + kmVolta) / kmPorLitro
total   = litros * precoLitro + despesas
pessoas = max(1, passageiros + (incluiMotorista ? 1 : 0))
porPessoa = total / pessoas
tempo   = soma das durações das rotas escolhidas
```
Formatação: `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`; km com 1 casa, litros com 2.

**Dados:** rotas e postos via TanStack Query (Routes API com `computeAlternativeRoutes`; Places para postos). Veículos, preços e viagens salvas no IndexedDB (idb), hidratando os stores. Validação com Zod: preço > 0, passageiros 0–8, despesas ≥ 0; no passo 2 o "Continuar" fica desabilitado enquanto o preço for inválido.

## Interações e comportamento
- Inverter origem/destino recalcula as rotas.
- Trocar o tipo de viagem esconde/mostra os grupos de rota e recalcula.
- Avançar do passo 3 calcula e abre o sheet em tela cheia.
- Alça do sheet: toque cicla peek → meio → cheio; arraste com snap.
- Transições: 0,2s para estados de botões/segmentados/switch; 0,35s `cubic-bezier(.2,.8,.2,1)` para o sheet e o botão de localização.
- Tema: seguir `prefers-color-scheme`, com opção manual salva no aparelho. Atualize `<meta name="theme-color">` (claro `#F5F7F6`, escuro `#0A1211`) no manifest/vite-plugin-pwa.
- Área segura: respeitar `env(safe-area-inset-*)` no topo (card de busca) e no rodapé (TabBar). `viewport-fit=cover` no meta viewport.

## Arquivos
- `Quanto Vou Gastar - Mobile.dc.html` — canvas com todas as opções; a escolhida é a seção 2 (2a claro, 2b escuro). 1a e 1c ficam como referência.
- `Resultado.dc.html` — passo 4 em tela cheia, claro e escuro.
- `QVGApp.dc.html` — protótipo completo (todas as telas, lógica no fim do arquivo). Props: `variant` (`b` = escolhida), `theme`, `initialTab`, `initialStep`, `initialSheet`.
- `support.js` — runtime necessário para abrir os `.dc.html`.

## Assets
Nenhuma imagem. Fonte Manrope (Google Fonts). Ícones: lucide-react. Mapa: Google Maps.
