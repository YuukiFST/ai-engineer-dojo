import { escapeHtml, renderInline } from '../../rich-text.js';
import { atencao } from './atencao.js';
import { capacidade } from './capacidade.js';
import { cicloFerramenta } from './ciclo-ferramenta.js';
import { contaDoCache } from './conta-do-cache.js';
import { cortarTexto } from './cortar-texto.js';
import { janelaCheia } from './janela-cheia.js';
import { limiar } from './limiar.js';
import { loopDoAgente } from './loop-do-agente.js';
import { lora } from './lora.js';
import { memoriaModelo } from './memoria-modelo.js';
import { montarPrompt } from './montar-prompt.js';
import { novasTentativas } from './novas-tentativas.js';
import { ondeGuardar } from './onde-guardar.js';
import { primeiraResposta } from './primeira-resposta.js';
import { tamanhoDoTeste } from './tamanho-do-teste.js';
import { temperatura } from './temperatura.js';
import { umOuVarios } from './um-ou-varios.js';

// A lab is a small simulator: { title, controls, draw }. draw(values) returns { html, reading };
// the reading is one sentence that says what the numbers mean, announced to screen readers.
// A walk that stops before its last step returns `ended: true`, so its button offers the restart.
// Controls: { id, kind: 'slider', label, min, max, step, value, format? }
//           { id, kind: 'choice', label, value, options: [{ value, label }] }
//           { id, kind: 'steps', max, next, restart } (a button that walks from 0 to max)
export const LABS = {
  atencao,
  capacidade,
  'ciclo-ferramenta': cicloFerramenta,
  'conta-do-cache': contaDoCache,
  'cortar-texto': cortarTexto,
  'janela-cheia': janelaCheia,
  limiar,
  'loop-do-agente': loopDoAgente,
  lora,
  'memoria-modelo': memoriaModelo,
  'montar-prompt': montarPrompt,
  'novas-tentativas': novasTentativas,
  'onde-guardar': ondeGuardar,
  'primeira-resposta': primeiraResposta,
  'tamanho-do-teste': tamanhoDoTeste,
  temperatura,
  'um-ou-varios': umOuVarios,
};

// How much of the track is filled. The thumb is 28px wide, so its center does not reach the ends.
const sliderFill = ({ min, max }, value) => {
  const share = (value - min) / (max - min);
  return `calc(${share * 100}% + ${14 - share * 28}px)`;
};

const formatOf = (control) => control.format ?? String;

function controlHtml(control, name) {
  const { id, kind, label } = control;
  if (kind === 'slider') {
    return `<label class="lab-slider"><span>${escapeHtml(label)}</span><output data-output="${id}">${escapeHtml(formatOf(control)(control.value))}</output>
      <input type="range" data-control="${id}" min="${control.min}" max="${control.max}" step="${control.step}" value="${control.value}" style="--fill:${sliderFill(control, control.value)}" aria-valuetext="${escapeHtml(formatOf(control)(control.value))}"></label>`;
  }
  if (kind === 'choice') {
    return `<fieldset class="lab-choice"><legend>${escapeHtml(label)}</legend><div>${control.options.map((option) => `
      <label><input type="radio" class="sr-only" name="${name}-${id}" data-control="${id}" value="${escapeHtml(option.value)}" ${option.value === control.value ? 'checked' : ''}><span>${escapeHtml(option.label)}</span></label>`).join('')}</div></fieldset>`;
  }
  return `<button class="btn-step btn-step-next" data-control="${id}">${escapeHtml(control.next)}</button>`;
}

export function labHtml({ lab }, id) {
  const { title, controls } = LABS[lab];
  return `<div class="lab" data-lab="${lab}">
      <p class="lab-title"><span class="lab-tag">Experimente</span>${escapeHtml(title)}</p>
      <div class="lab-controls">${controls.map((control) => controlHtml(control, id)).join('')}</div>
      <div class="lab-output"></div>
      <p class="lab-reading" role="status"></p>
    </div>`;
}

// Bars keep their old width for one frame, so a new choice slides instead of jumping. Under a
// dragged slider they follow the finger directly.
function replaceKeepingMotion(output, html) {
  const before = [...output.querySelectorAll('[data-morph]')].map((element) => element.style.width);
  output.innerHTML = html;
  const after = [...output.querySelectorAll('[data-morph]')];
  if (before.length !== after.length) return;
  after.forEach((element, i) => {
    const target = element.style.width;
    element.style.width = before[i];
    requestAnimationFrame(() => requestAnimationFrame(() => { element.style.width = target; }));
  });
}

export function mountLab(element) {
  const { controls, draw } = LABS[element.dataset.lab];
  const values = Object.fromEntries(controls.map((control) => [control.id, control.kind === 'steps' ? 0 : control.value]));
  const walks = controls.filter((control) => control.kind === 'steps');
  let hasEnded = false;
  const output = element.querySelector('.lab-output');
  let tallest = 0;
  let width = element.clientWidth;
  const refresh = ({ slide = true } = {}) => {
    const { html, reading, ended } = draw(values);
    for (const { id, max, next, restart } of walks) {
      hasEnded = ended || values[id] === max;
      element.querySelector(`[data-control="${id}"]`).textContent = hasEnded ? restart : next;
    }
    if (slide) replaceKeepingMotion(output, html);
    else output.innerHTML = html;
    // The tallest state so far keeps its room, so the text below does not jump under the finger.
    tallest = Math.max(tallest, output.offsetHeight);
    output.style.minHeight = `${tallest}px`;
    element.querySelector('.lab-reading').innerHTML = renderInline(reading);
  };
  for (const control of controls) {
    for (const input of element.querySelectorAll(`[data-control="${control.id}"]`)) {
      if (control.kind === 'steps') {
        input.addEventListener('click', () => {
          values[control.id] = hasEnded ? 0 : values[control.id] + 1;
          refresh();
        });
        continue;
      }
      input.addEventListener('input', () => {
        values[control.id] = control.kind === 'slider' ? Number(input.value) : input.value;
        const shown = element.querySelector(`[data-output="${control.id}"]`);
        if (control.kind === 'slider') {
          input.style.setProperty('--fill', sliderFill(control, input.value));
          input.setAttribute('aria-valuetext', formatOf(control)(values[control.id]));
        }
        if (shown) shown.textContent = formatOf(control)(values[control.id]);
        refresh({ slide: control.kind !== 'slider' });
      });
    }
  }
  // Another width wraps the text differently, so the reserved height starts over.
  new ResizeObserver(() => {
    if (element.clientWidth === width) return;
    width = element.clientWidth;
    tallest = 0;
    output.style.minHeight = '';
  }).observe(element);
  refresh();
}
