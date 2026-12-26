import { escapeHtml } from '../rich-text.js';
import { lessonStates } from '../lessons.js';
import { masteredCount } from '../srs.js';
import { ICONS } from './ui.js';

// Horizontal offsets (px) that make the nodes snake down the screen.
const PATH_OFFSETS = [0, 52, 78, 52, 0, -52, -78, -52];
const NODE_ICON = { done: ICONS.check, current: ICONS.star, locked: ICONS.lock };
const NODE_LABEL = { done: 'concluída', current: 'disponível', locked: 'bloqueada' };

function lessonNode(lesson, state, position, isNext) {
  const offset = PATH_OFFSETS[position % PATH_OFFSETS.length];
  const bubble = isNext ? '<span class="start-bubble">Começar</span>' : '';
  return `
    <li class="node-slot ${isNext ? 'has-bubble' : ''}" style="--offset:${offset}px">
      ${bubble}
      <button class="node ${state} ${isNext ? 'next' : ''}" data-action="${state === 'locked' ? 'explain-lock' : 'start-lesson'}" data-lesson="${lesson.id}"
        aria-label="Lição ${lesson.index + 1}, ${NODE_LABEL[state]}">${NODE_ICON[state]}</button>
    </li>`;
}

// The study node opens the unit; it carries the start bubble while the unit
// is untouched, so a newcomer reads before answering.
function studyNode(unit, studied, isNext) {
  const bubble = isNext ? '<span class="start-bubble">Estudar</span>' : '';
  return `
    <li class="node-slot ${isNext ? 'has-bubble' : ''}" style="--offset:0px">
      ${bubble}
      <button class="node study-node ${studied ? 'studied' : ''} ${isNext ? 'next' : ''}" data-action="open-study" data-topic="${unit.topic.id}"
        aria-label="Estudar ${escapeHtml(unit.topic.title)}${studied ? ', concluído' : ''}">${ICONS.book}</button>
    </li>`;
}

function unitSection(unit, unitNumber, completedLessons, nextId, progress) {
  const states = lessonStates(unit, completedLessons);
  const done = states.filter((state) => state === 'done').length;
  const mastered = masteredCount(unit.topic.questions, progress.cards);
  const hasStudy = (unit.topic.study ?? []).length > 0;
  const studied = Boolean(progress.study[unit.topic.id]);
  const studyIsNext = hasStudy && !studied && done === 0 && unit.lessons[0]?.id === nextId;
  const lessonNodes = unit.lessons.map((lesson, i) => lessonNode(lesson, states[i], i + (hasStudy ? 1 : 0), lesson.id === nextId && !studyIsNext));
  const nodes = (hasStudy ? studyNode(unit, studied, studyIsNext) : '') + lessonNodes.join('');
  return `
    <section class="unit" style="--accent:${unit.accent}" aria-labelledby="unit-${unit.topic.id}">
      <header class="unit-banner">
        <div>
          <p class="unit-kicker">Unidade ${unitNumber} · ${done}/${unit.lessons.length} lições · ${mastered} dominadas</p>
          <h2 id="unit-${unit.topic.id}">${escapeHtml(unit.topic.title)}</h2>
          <p class="unit-desc">${escapeHtml(unit.topic.description)}</p>
        </div>
        <button class="btn-icon unit-guide" data-action="open-library" data-topic="${unit.topic.id}" aria-label="Guia de respostas: ${escapeHtml(unit.topic.title)}">${ICONS.book}</button>
      </header>
      <ol class="path">${nodes}</ol>
    </section>`;
}

export function pathView({ units, progress, nextId }) {
  return units.map((unit, i) => unitSection(unit, i + 1, progress.lessons, nextId, progress)).join('');
}
