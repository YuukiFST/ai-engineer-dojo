import { escapeHtml, renderInline, renderRichText } from '../rich-text.js';
import { leaveThenRemove } from './dialog.js';
import { ICONS, progressBar } from './ui.js';
import { mountVisuals, renderVisual } from './visuals.js';

const CHECK_VERDICT = { right: 'Isso mesmo.', wrong: 'Ainda não.' };

function quickCheck({ prompt, options, correct, why }) {
  return `
    <section class="quick-check" data-correct="${correct}">
      <h2>Teste rápido</h2>
      <p>${renderInline(prompt)}</p>
      <div class="check-options">${options.map((option, i) => `<button class="check-option" data-check="${i}"><span>${renderInline(option)}</span></button>`).join('')}</div>
      <p class="check-result" role="status" data-why="${escapeHtml(why)}"></p>
    </section>`;
}

// The teaching part of a card, shared by the study screen and the explanation opened from a lesson.
export function studyCardContent(card) {
  return `
    <div class="study-intro">${renderRichText(card.intro)}</div>
    ${renderVisual(card.visual, card.id)}
    <div class="rich study-text">${renderRichText(card.body)}</div>
    <p class="takeaway"><b>Em uma frase</b>${renderInline(card.takeaway)}</p>
    ${card.check ? quickCheck(card.check) : ''}
    ${card.deeper ? `<details class="panel deeper"><summary>Para a entrevista: indo mais fundo</summary><div class="rich">${renderRichText(card.deeper)}</div></details>` : ''}`;
}

export function mountStudyCard(root) {
  mountVisuals(root);
  const check = root.querySelector('.quick-check');
  if (!check) return;
  const result = check.querySelector('.check-result');
  const marks = { right: ICONS.check, wrong: ICONS.cross };
  check.addEventListener('click', (event) => {
    const option = event.target.closest('[data-check]');
    if (!option) return;
    const right = option.dataset.check === check.dataset.correct;
    for (const other of check.querySelectorAll('[data-check]')) {
      other.classList.remove('right', 'wrong');
      other.querySelector('svg')?.remove();
    }
    option.classList.add(right ? 'right' : 'wrong');
    option.insertAdjacentHTML('beforeend', marks[right ? 'right' : 'wrong']);
    result.innerHTML = right ? `<b>${CHECK_VERDICT.right}</b> ${renderInline(result.dataset.why)}` : `<b>${CHECK_VERDICT.wrong}</b> Olhe a figura de novo e tente outra opção.`;
  });
}

export function studyView({ unit, cardIndex }) {
  const cards = unit.topic.study;
  const card = cards[cardIndex];
  const isLast = cardIndex === cards.length - 1;
  const back = cardIndex > 0
    ? '<button class="btn btn-ghost" data-action="study-prev">Voltar</button>'
    : '';
  const forward = isLast
    ? '<button class="btn btn-primary" data-action="study-finish">Praticar</button>'
    : '<button class="btn btn-primary" data-action="study-next">Continuar</button>';

  return `
    <div class="lesson study" style="--accent:${unit.accent}">
      <header class="lesson-top">
        <button class="btn-icon" data-action="study-close" aria-label="Fechar estudo">${ICONS.cross}</button>
        ${progressBar(cardIndex + 1, cards.length, 'Progresso do estudo', 'lesson-bar study-bar')}
        <span class="study-count">${cardIndex + 1}/${cards.length}</span>
      </header>
      <main class="lesson-body">
        <p class="lesson-kicker"><span class="kicker-icon" aria-hidden="true">${unit.topic.icon}</span>${escapeHtml(unit.topic.title)}</p>
        <h1 class="study-title" data-testid="study-title">${escapeHtml(card.title)}</h1>
        ${studyCardContent(card)}
      </main>
      <footer class="lesson-footer">
        <div class="footer-inner study-footer">${back}${forward}</div>
      </footer>
    </div>`;
}

// The card that teaches a question, opened over the lesson so the learner does not lose their place.
export function openExplanation(card, accent) {
  const dialog = document.createElement('dialog');
  dialog.className = 'explanation-dialog';
  dialog.style.setProperty('--accent', accent);
  dialog.setAttribute('aria-labelledby', 'explanation-title');
  dialog.innerHTML = `
    <header class="explanation-head"><h2 id="explanation-title" tabindex="-1">${escapeHtml(card.title)}</h2>
      <button class="btn-icon" data-close aria-label="Fechar explicação">${ICONS.cross}</button></header>
    <div class="explanation-body">${studyCardContent(card)}</div>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => leaveThenRemove(dialog));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.showModal();
  dialog.querySelector('h2').focus();
  mountStudyCard(dialog);
}
