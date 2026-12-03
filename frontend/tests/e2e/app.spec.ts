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

/** Painel do Início, com tudo o que a viagem precisa. */
const sheet = (page: Page) => page.getByRole('region', { name: 'Cálculo da viagem' });

async function fillValues(page: Page, kmPerLiter: string, price: string) {
  await sheet(page).getByLabel('Seu carro faz').fill(kmPerLiter);
  await sheet(page).getByLabel('Preço do litro').fill(price);
}

test('o app tem só o Início e as viagens salvas', async ({ page }) => {
  await page.goto('/');
  await expect(sheet(page).getByRole('heading', { name: 'Sua viagem' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Navegação principal' }).filter({ visible: true });
  await expect(nav.getByRole('link')).toHaveText([/Início/, /Viagens/]);
  await nav.getByRole('link', { name: /Viagens/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Minhas Viagens' })).toBeVisible();
});

test('mostra o que falta para calcular', async ({ page }) => {
  await page.goto('/');
  for (const issue of ['Defina a origem.', 'Defina o destino.', 'Informe quantos km seu carro faz por litro.', 'Informe o preço do litro.']) {
    await expect(sheet(page).getByText(issue)).toBeVisible();
  }
});

test('calcula ida e volta numa tela só e salva no histórico', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await pick(page, 'Destino', 'Campinas');
  await fillValues(page, '13', '6,50');

  // 96 km + 99 km = 195 km ÷ 13 km/l = 15 L × R$ 6,50 = R$ 97,50
  await expect(page.getByTestId('trip-total')).toHaveText(/97,50/);
  // Só o total: sem detalhar quanto custa a ida e a volta.
  await expect(sheet(page).getByText('R$ 48,00')).toHaveCount(0);
  await expect(sheet(page).getByText('R$ 49,50')).toHaveCount(0);
  // Sem rotas alternativas para escolher.
  await expect(sheet(page).getByText(/Recomendada/)).toHaveCount(0);

  await sheet(page).getByRole('button', { name: 'Salvar viagem' }).click();
  await expect(page.getByText('Viagem salva em Minhas Viagens')).toBeVisible();
  await expect(sheet(page).getByRole('button', { name: 'Salva em Minhas Viagens' })).toBeDisabled();

  const nav = page.getByRole('navigation', { name: 'Navegação principal' }).filter({ visible: true });
  await nav.getByRole('link', { name: /Viagens/ }).click();
  await expect(page.getByText('São Paulo, SP, Brasil')).toBeVisible();
  await expect(page.getByText('R$ 97,50').first()).toBeVisible();
});

test('só volta usa apenas o trecho de volta', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await pick(page, 'Destino', 'Campinas');
  await fillValues(page, '13', '6,50');
  await sheet(page).getByRole('radio', { name: 'Só volta' }).click();
  await expect(page.getByTestId('trip-total')).toHaveText(/49,50/); // 99 km ÷ 13 × 6,50
});

test('calcula viagem com parada no caminho', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await page.getByRole('button', { name: 'Adicionar parada' }).click();
  await pick(page, 'Parada 1', 'Campinas');
  await pick(page, 'Destino', 'Limeira');
  await sheet(page).getByRole('radio', { name: 'Só ida' }).click();
  await fillValues(page, '15', '6');

  // 150 km ÷ 15 km/l × R$ 6 = R$ 60 (trechos de 93 km + 57 km)
  await expect(page.getByTestId('trip-total')).toHaveText(/60,00/);
  await expect(page.getByText('R$ 37,20')).toHaveCount(0);
});

test('o painel mostra tudo sem rolagem e pode ser recolhido para ver o mapa', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop', 'No computador o painel é fixo ao lado do mapa.');
  await page.goto('/');
  await pick(page, 'Origem', 'São Paulo');
  await pick(page, 'Destino', 'Campinas');
  await fillValues(page, '13', '6,50');
  await expect(page.getByTestId('trip-total')).toHaveText(/97,50/);
  await page.waitForTimeout(500);

  const scrollArea = sheet(page).locator('.overflow-y-auto');
  const { scrollHeight, clientHeight } = await scrollArea.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
  expect(scrollHeight).toBeLessThanOrEqual(clientHeight + 1);
  await expect(sheet(page).getByRole('button', { name: 'Salvar viagem' })).toBeInViewport();

  await page.getByRole('button', { name: 'Recolher o painel para ver o mapa' }).click();
  await expect(sheet(page)).toHaveAttribute('data-snap', 'peek');
  await expect(sheet(page).getByText('R$ 97,50').first()).toBeInViewport(); // total no cabeçalho
  await expect(page.getByTestId('trip-total')).not.toBeInViewport();
  await expect(sheet(page).getByLabel('Seu carro faz')).not.toBeInViewport();

  await page.getByRole('button', { name: 'Abrir o painel' }).click();
  await expect(sheet(page).getByLabel('Seu carro faz')).toBeInViewport();
});

test('avisa quando o consumo ou o preço não faz sentido', async ({ page }) => {
  await page.goto('/');
  await fillValues(page, '0', '80');
  await expect(sheet(page).getByText('O consumo deve ser maior que zero.').first()).toBeVisible();
  await expect(sheet(page).getByText('Preço acima de R$ 50 por litro parece incorreto.').first()).toBeVisible();
});

test('lembra o consumo e o preço para a próxima viagem', async ({ page }) => {
  await page.goto('/');
  await fillValues(page, '12,5', '6,29');
  await page.reload();
  await expect(sheet(page).getByLabel('Seu carro faz')).toHaveValue('12,5');
  await expect(sheet(page).getByLabel('Preço do litro')).toHaveValue('6,29');
});

test('funciona offline para consultar viagens salvas', async ({ page, context }) => {
  await page.goto('/viagens');
  await expect(page.getByRole('heading', { level: 1, name: 'Minhas Viagens' })).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await expect(page.getByText(/Você está offline/)).toBeVisible();
  await context.setOffline(false);
});

test('alterna o tema claro/escuro e lembra a escolha', async ({ page }) => {
  await page.goto('/viagens');
  const html = page.locator('html');
  const toggle = page.getByRole('button', { name: /^Tema/ }).filter({ visible: true }).first();
  await toggle.click(); // automático → claro
  await expect(html).toHaveAttribute('data-theme', 'light');
  await toggle.click(); // claro → escuro
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
});
