// Source: README, "Funciona no computador e no celular (instalável como app), offline".
import { expect, test } from '@playwright/test';

test('the app opens offline after a single visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Lição 1, disponível' }).first().click();
  await expect(page.getByTestId('prompt')).toBeVisible();
  expect(await page.evaluate(() => document.fonts.load('800 16px Nunito').then((fonts) => fonts.length))).toBeGreaterThan(0);
});
