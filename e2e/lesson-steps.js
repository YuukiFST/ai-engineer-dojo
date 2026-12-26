import { ALL_QUESTIONS } from '../js/questions/index.js';

// Answers every question of the open lesson correctly, up to the result screen.
export async function answerLesson(page) {
  const finished = page.getByRole('heading', { name: 'Lição concluída!' });
  while (!(await finished.isVisible())) {
    const prompt = await page.getByTestId('prompt').innerText();
    const question = ALL_QUESTIONS.find((candidate) => candidate.prompt === prompt);
    if (question.type === 'choice') {
      await page.locator('.option').filter({ has: page.getByText(question.options[question.correct], { exact: true }) }).click();
    } else {
      await page.getByRole('button', { name: 'Ver resposta' }).click();
      for (const point of await page.getByRole('checkbox').all()) await point.click();
    }
    await page.getByRole('button', { name: /^Verificar/ }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await finished.or(page.getByRole('button', { name: /^(Ver resposta|Verificar)$/ })).first().waitFor();
  }
}
