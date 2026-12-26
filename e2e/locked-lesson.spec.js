// Source: issue #3, "Deveria dizer o que falta para liberar (ex.: concluir a lição anterior)".
import { expect, test } from '@playwright/test';

test('a locked lesson says which lesson unlocks it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Lição 3, bloqueada' }).first().click();
  await expect(page.getByRole('status')).toHaveText('Conclua a lição 1 de Fundamentos de LLM para liberar esta.');
});
