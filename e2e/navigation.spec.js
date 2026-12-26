// Source: issue #1, "para que recarregar e voltar funcionem", with the routes `#/revisar`,
// `#/perfil` and `#/guia/<id>`; and README, "Lições ... liberadas em sequência".
import { expect, test } from '@playwright/test';
import { answerLesson } from './lesson-steps.js';

const heading = (page, name) => page.getByRole('heading', { level: 1, name });

test('reloading keeps the open screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Perfil' }).click();
  await expect(page).toHaveURL(/#\/perfil$/);
  await page.reload();
  await expect(heading(page, 'Seu progresso')).toBeVisible();

  await page.goto('/#/guia/rag');
  await page.reload();
  await expect(heading(page, 'RAG e retrieval')).toBeVisible();

  await page.goto('/#/estudar/rag/3');
  await page.reload();
  await expect(page.getByText(/^3\/\d+$/)).toBeVisible();
});

test('back returns to the screen that opened the guide, at the same scroll position', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Revisar', exact: true }).click();
  const row = page.getByRole('button', { name: /Evals/ });
  await row.scrollIntoViewIfNeeded();
  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(0);
  await row.click();
  await expect(page).toHaveURL(/#\/guia\/evals$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/revisar$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test('back inside a lesson asks before leaving', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Lição 1, disponível' }).first().click();
  const prompt = await page.getByTestId('prompt').innerText();

  await page.goBack();
  await page.getByRole('button', { name: 'Continuar lição' }).click();
  await expect(page.getByTestId('prompt')).toHaveText(prompt);

  await page.goBack();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fundamentos de LLM' })).toBeVisible();
});

test('finished lessons leave nothing behind for the back button', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/');
  for (const lesson of ['Lição 1, disponível', 'Lição 2, disponível']) {
    await page.getByRole('button', { name: lesson }).first().click();
    await answerLesson(page);
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  await expect(page.getByRole('button', { name: 'Lição 2, concluída' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('the URL of a locked lesson opens the path', async ({ page }) => {
  await page.goto('/#/licao/rag-3');
  await expect(page.getByRole('heading', { name: 'Fundamentos de LLM' })).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
});
