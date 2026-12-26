import { escapeHtml, renderInline } from '../rich-text.js';
import { renderDiagram } from './diagram.js';
import { bars, chat, compare, grid, stack, timeline, tokens } from './figures.js';
import { labHtml, mountLab } from './labs/index.js';
import { ICONS } from './ui.js';

// The figures of a study card. Each kind draws one spec from js/study/<unit>.js; the shapes are
// documented in docs/estudos.md and checked by scripts/validate-study.mjs.

function diagram(spec, id) {
  const drawn = renderDiagram(spec, id);
  if (!spec.steps) return drawn;
  const dots = spec.steps.map(() => '<span></span>').join('');
  return `${drawn}
    <div class="stepper" data-steps="${escapeHtml(JSON.stringify(spec.steps.map(({ show, arrows }) => ({ show, arrows }))))}">
      <div class="step-texts">${spec.steps.map((step, i) => `<p class="step-text" ${i ? 'hidden' : ''}><b>${i + 1}.</b> ${renderInline(step.text)}</p>`).join('')}</div>
      <div class="step-controls">
        <button class="btn-step" data-step="-1" aria-label="Passo anterior">${ICONS.back}</button>
        <span class="step-dots" aria-hidden="true">${dots}</span>
        <button class="btn-step btn-step-next" data-step="1">Próximo passo</button>
      </div>
    </div>`;
}

const KINDS = { diagram, chat, tokens, bars, compare, stack, grid, timeline, lab: labHtml };

export function renderVisual(visual, id) {
  const caption = visual.caption ? `<figcaption>${renderInline(visual.caption)}</figcaption>` : '';
  return `<figure class="visual visual-${visual.kind}" data-visual="${visual.kind}">${KINDS[visual.kind](visual, id)}${caption}</figure>`;
}

function mountStepper(figure, stepper) {
  const steps = JSON.parse(stepper.dataset.steps);
  const texts = [...stepper.querySelectorAll('.step-text')];
  const dots = [...stepper.querySelectorAll('.step-dots span')];
  const [back, next] = stepper.querySelectorAll('[data-step]');
  let current = 0;
  const draw = () => {
    const { show, arrows } = steps[current];
    const isLit = (key) => (arrows ? arrows.includes(key) : key.split('>').every((id) => show.includes(id)));
    for (const box of figure.querySelectorAll('.d-box')) box.classList.toggle('dimmed', !show.includes(box.dataset.box));
    for (const arrow of figure.querySelectorAll('[data-arrow]')) arrow.classList.toggle('dimmed', !isLit(arrow.dataset.arrow));
    texts.forEach((text, i) => { text.hidden = i !== current; });
    dots.forEach((dot, i) => dot.classList.toggle('on', i === current));
    back.disabled = current === 0;
    next.textContent = current === steps.length - 1 ? 'Ver de novo' : 'Próximo passo';
  };
  back.addEventListener('click', () => { current -= 1; draw(); });
  next.addEventListener('click', () => { current = (current + 1) % steps.length; draw(); });
  stepper.querySelector('.step-texts').setAttribute('aria-live', 'polite');
  draw();
}

// Turns on the steppers and labs inside freshly drawn HTML.
export function mountVisuals(root) {
  for (const stepper of root.querySelectorAll('.stepper')) mountStepper(stepper.closest('.visual'), stepper);
  for (const lab of root.querySelectorAll('.lab')) mountLab(lab);
}
