import { escapeHtml, renderRichText } from '../rich-text.js';
import { renderDiagram } from './diagram.js';
import { verticalSpec } from './diagram-vertical.js';
import { ICONS, progressBar } from './ui.js';

// Phones get the top-to-bottom version when the diagram has one; CSS shows one or the other.
function diagramFigure({ diagram, id }) {
  if (!diagram) return '';
  const vertical = verticalSpec(diagram);
  if (!vertical) return `<figure class="diagram-frame">${renderDiagram(diagram, id)}</figure>`;
  return `<figure class="diagram-frame has-vertical">${renderDiagram(diagram, id)}${renderDiagram(vertical, `${id}-vertical`)}</figure>`;
}

export function studyView({ unit, cardIndex }) {
  const cards = unit.topic.study;
  const card = cards[cardIndex];
  const isLast = cardIndex === cards.length - 1;
  const takeaway = card.takeaway ? `<p class="takeaway"><span aria-hidden="true">💡</span>${escapeHtml(card.takeaway)}</p>` : '';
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
        <p class="lesson-kicker"><span class="kicker-icon" aria-hidden="true">${unit.topic.icon}</span>${escapeHtml(unit.topic.title)} · Aprender</p>
        <h1 class="study-title" data-testid="study-title">${escapeHtml(card.title)}</h1>
        ${diagramFigure(card)}
        <div class="rich study-text">${renderRichText(card.body)}</div>
        ${takeaway}
      </main>
      <footer class="lesson-footer">
        <div class="footer-inner study-footer">${back}${forward}</div>
      </footer>
    </div>`;
}
