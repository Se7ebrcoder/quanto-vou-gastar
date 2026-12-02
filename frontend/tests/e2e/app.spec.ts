import { expect, test, type Page } from '@playwright/test';
import { mockBackend } from './fixtures';

test.beforeEach(async ({ page }) => {
  await mockBackend(page);
});

/** Escolhe um endereço num campo do cartão de busca (origem, parada ou destino). */
async function pick(page: Page, field: string, text: string) {
  await page.getByRole('combobox', { name: field }).click();
  await page.getByRole('combobox', { name: field }).fill(text);
  await page.getByRole('option', { name: new RegExp(text) }).click();
}

/** Painel deslizante do Início (fluxo em 4 passos). */
const sheet = (page: Page) => page.getByRole('region', { name: 'Cálculo da viagem' });

test('navega entre as seções principais', async ({ page }) => {
  await page.goto('/');
  await expect(sheet(page).getByRole('heading', { name: 'Rota' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Navegação principal' }).filter({ visible: true });
  for (const [link, heading] of [
    ['Veículos', 'Meus Veículos'],
    ['Viagens', 'Minhas Viagens'],
    ['Combustíveis', 'Combustíveis'],
    ['Postos', 'Postos no caminho'],
  ] as const) {
    await nav.getByRole('link', { name: new RegExp(link) }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('cadastra um veículo flex com consumos diferentes por combustível', async ({ page }) => {
  await page.goto('/veiculos');
  await page.getByRole('button', { name: 'Adicionar veículo' }).click();
  await page.getByLabel('Nome ou identificação').fill('Carro Flex');
  const gasolina = page.locator('div').filter({ has: page.getByRole('checkbox', { name: 'Gasolina comum' }) }).last();
  await gasolina.getByLabel('Estrada').fill('13,2');
  await page.getByRole('checkbox', { name: 'Etanol' }).check();
  const etanol = page.locator('div').filter({ has: page.getByRole('checkbox', { name: 'Etanol' }) }).last();
  await etanol.getByLabel('Estrada').fill('9,1');
  await page.getByRole('button', { name: 'Adicionar veículo' }).click();

  await expect(page.getByRole('heading', { name: 'Carro Flex' })).toBeVisible();
  await expect(page.getByText('Padrão')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Gasolina comum' }).getByLabel('Estrada: 13,2 km/l')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Etanol' }).getByLabel('Estrada: 9,1 km/l')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Carro Flex' })).toBeVisible();
});

test('valida origem e destino antes de continuar', async ({ page }) => {
  await page.goto('/');
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Defina a origem.')).toBeVisible();
  await expect(page.getByText('Defina o destino.')).toBeVisible();
});

test('calcula ida e volta em 4 passos, divide e salva no histórico', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await pick(page, 'Destino', 'Campinas');

  // Passo 1 — Rota: ida e volta calculadas separadamente
  await expect(page.getByText('96 km', { exact: true })).toBeVisible();
  await expect(page.getByText('99 km', { exact: true })).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();

  // Passo 2 — Veículo e preço (sem preço, não avança)
  await expect(sheet(page).getByRole('heading', { name: 'Veículo e preço' })).toBeVisible();
  await page.getByLabel('Consumo personalizado').fill('13,0');
  await page.getByLabel(/Preço do litro/).fill('6,50');
  await page.getByLabel(/Preço do litro/).blur();
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();

  // Passo 3 — Passageiros
  await page.getByRole('button', { name: 'Aumentar passageiros (além do motorista)' }).click();
  await sheet(page).getByRole('button', { name: 'Calcular viagem' }).click();

  // Passo 4 — Resultado: 195 km ÷ 13 km/l = 15 L × R$ 6,50 = R$ 97,50 ÷ 2 pessoas = R$ 48,75
  await expect(page.getByTestId('trip-total')).toHaveText(/97,50/);
  await expect(page.getByText(/48,75 por pessoa/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salva em Minhas Viagens' })).toBeVisible();
  await expect(page.getByText('Viagem salva em Minhas Viagens')).toBeVisible();

  const nav = page.getByRole('navigation', { name: 'Navegação principal' }).filter({ visible: true });
  await nav.getByRole('link', { name: /Viagens/ }).click();
  await expect(page.getByText('São Paulo, SP, Brasil')).toBeVisible();
  await expect(page.getByText('R$ 97,50').first()).toBeVisible();
});

test('compara combustíveis pelo consumo real', async ({ page }) => {
  await page.goto('/combustiveis');
  await page.getByRole('radio', { name: 'Informar distância' }).click();
  await page.getByLabel('Distância da viagem').fill('240');
  const fuels = page.getByRole('region', { name: 'Combustíveis na comparação' });
  const gasolina = fuels.locator('> div').filter({ has: page.getByRole('checkbox', { name: 'Gasolina comum' }) });
  await gasolina.getByLabel('Consumo').fill('12');
  await gasolina.getByLabel('Preço').fill('6');
  const etanol = fuels.locator('> div').filter({ has: page.getByRole('checkbox', { name: 'Etanol' }) });
  await etanol.getByLabel('Consumo').fill('8');
  await etanol.getByLabel('Preço').fill('4,20');

  await expect(page.getByText('Gasolina comum compensa mais')).toBeVisible();
  await expect(page.getByText(/Economia de R\$\s6,00/)).toBeVisible();
});

test('funciona offline para consultar viagens salvas', async ({ page, context }) => {
  await page.goto('/viagens');
  await expect(page.getByRole('heading', { level: 1, name: 'Minhas Viagens' })).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await expect(page.getByText(/Você está offline/)).toBeVisible();
  await context.setOffline(false);
});

test('calcula viagem com parada no caminho e detalha cada trecho', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await page.getByRole('button', { name: 'Adicionar parada' }).click();
  await pick(page, 'Parada 1', 'Campinas');
  await pick(page, 'Destino', 'Limeira');
  await page.getByRole('radio', { name: 'Só ida' }).click();

  await expect(page.getByText('150 km').first()).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Consumo personalizado').fill('15');
  await page.getByLabel(/Preço do litro/).fill('6');
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();
  await sheet(page).getByRole('button', { name: 'Calcular viagem' }).click();

  // 150 km ÷ 15 km/l × R$ 6 = R$ 60 · trechos: 93 km = R$ 37,20 e 57 km = R$ 22,80
  await expect(page.getByTestId('trip-total')).toHaveText(/60,00/);
  await expect(page.getByText('São Paulo, SP, Brasil → Campinas, SP, Brasil')).toBeVisible();
  await expect(page.getByText('R$ 37,20')).toBeVisible();
  await expect(page.getByText('R$ 22,80')).toBeVisible();
});

test('o botão Voltar do aparelho volta os passos', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await pick(page, 'Destino', 'Campinas');
  await expect(page.getByText('96 km', { exact: true })).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Continuar' }).click();
  await expect(sheet(page).getByRole('heading', { name: 'Veículo e preço' })).toBeVisible();

  await page.goBack();
  await expect(sheet(page).getByRole('heading', { name: 'Rota' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Origem' })).toHaveValue(/São Paulo/);
});

test('alterna o tema claro/escuro e lembra a escolha', async ({ page }) => {
  await page.goto('/veiculos');
  const html = page.locator('html');
  const toggle = page.getByRole('button', { name: /^Tema/ }).filter({ visible: true }).first();
  await toggle.click(); // automático → claro
  await expect(html).toHaveAttribute('data-theme', 'light');
  await toggle.click(); // claro → escuro
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
});
