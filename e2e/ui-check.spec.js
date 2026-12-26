// Source: issue #5, "rodar as checagens do ui-playbook (page-check em 390 e 1440px), a medição de
// sobreposição/vazamento dos 79 diagramas em 360/390/1440 e o contraste dos tokens de botão".
import { expect, test } from '@playwright/test';
import { TOPICS } from '../js/questions/index.js';

const PAGE_CHECK = new URL('./ui-playbook/page-check.js', import.meta.url);
const MIN_CONTRAST = 4.5;

async function catalogStates(page) {
  await page.goto('/catalogo.html');
  return page.locator('.catalog-state a').evaluateAll((links) => links.map((link) => new URL(link.href).searchParams.get('estado')));
}

for (const width of [390, 1440]) {
  test(`every state passes the ui-playbook page check at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const states = await catalogStates(page);
    expect(states.length).toBeGreaterThan(0);
    for (const state of states) {
      await page.goto(`/catalogo.html?estado=${state}`);
      await page.locator('#app > *').first().waitFor();
      await page.addScriptTag({ path: PAGE_CHECK.pathname.replace(/^\/([A-Z]:)/, '$1') });
      expect.soft(await page.evaluate(() => globalThis.uiPlaybookCheck()), state).toEqual([]);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${state}: rolagem lateral`).toBeLessThanOrEqual(0);
    }
  });
}

// Diagram texts that leave their box or the canvas or touch another text, and figures wider than their frame.
function figureProblems() {
  const TOLERANCE = 1;
  const rectOf = (element) => element.getBoundingClientRect();
  const leaves = (inner, outer) => inner.left < outer.left - TOLERANCE || inner.right > outer.right + TOLERANCE || inner.top < outer.top - TOLERANCE || inner.bottom > outer.bottom + TOLERANCE;
  const touch = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > TOLERANCE && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > TOLERANCE;
  const problems = [];
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) problems.push('rolagem lateral na página');
  for (const element of document.querySelectorAll('.visual *:not(.sr-only)')) {
    if (element instanceof HTMLElement && element.clientWidth > 0 && element.scrollWidth > element.clientWidth + TOLERANCE) problems.push(`"${element.textContent.trim().slice(0, 40)}" mais largo que o espaço`);
  }
  for (const svg of document.querySelectorAll('svg.diagram')) {
    const texts = [...svg.querySelectorAll('text')].filter((text) => text.textContent);
    for (const text of texts) {
      const owner = text.closest('.d-box')?.querySelector('rect') ?? svg;
      if (leaves(rectOf(text), rectOf(owner))) problems.push(`"${text.textContent}" vaza`);
    }
    texts.forEach((text, i) => texts.slice(i + 1).forEach((other) => {
      if (touch(rectOf(text), rectOf(other))) problems.push(`"${text.textContent}" sobre "${other.textContent}"`);
    }));
  }
  return problems;
}

for (const width of [360, 390, 1440]) {
  test(`the figure of every study card fits at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const topic of TOPICS) {
      for (const [index, card] of topic.study.entries()) {
        await page.goto(`/#/estudar/${topic.id}/${index + 1}`);
        await expect(page.getByTestId('study-title')).toHaveText(card.title);
        expect.soft(await page.evaluate(figureProblems), card.id).toEqual([]);
      }
    }
  });
}

test('button text keeps its contrast', async ({ page }) => {
  await page.goto('/');
  const ratios = await page.evaluate(() => {
    const luminance = (color) => {
      const [r, g, b] = color.match(/[\d.]+/g).map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return Object.fromEntries(['btn-primary', 'btn-good', 'btn-partial', 'btn-bad', 'btn-secondary'].map((name) => {
      const button = document.createElement('button');
      button.className = `btn ${name}`;
      document.body.append(button);
      const { color, backgroundColor } = getComputedStyle(button);
      const [light, dark] = [luminance(color), luminance(backgroundColor)].sort((a, b) => b - a);
      return [name, (light + 0.05) / (dark + 0.05)];
    }));
  });
  for (const [name, ratio] of Object.entries(ratios)) expect.soft(ratio, name).toBeGreaterThanOrEqual(MIN_CONTRAST);
});
