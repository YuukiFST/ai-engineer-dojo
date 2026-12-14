// Checks the question bank and study cards: unique ids, required fields per
// type, valid answer index, and diagrams that reference real boxes and fit
// their canvas. Run: npm run check
import { ALL_QUESTIONS, TOPICS } from '../js/questions/index.js';

const errors = [];
const seenIds = new Set();
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every((line) => typeof line === 'string');

for (const question of ALL_QUESTIONS) {
  const where = `${question.topicId}/${question.id}`;
  if (seenIds.has(question.id)) errors.push(`${where}: id duplicado`);
  seenIds.add(question.id);
  if (!question.prompt) errors.push(`${where}: sem prompt`);
  if (question.type === 'open') {
    if (!isTextList(question.keyPoints) || question.keyPoints.length < 3) errors.push(`${where}: precisa de 3+ keyPoints`);
    if (!isTextList(question.answer)) errors.push(`${where}: sem answer`);
  } else if (question.type === 'choice') {
    if (!isTextList(question.options) || question.options.length < 2) errors.push(`${where}: precisa de 2+ options`);
    if (!Number.isInteger(question.correct) || !question.options?.[question.correct]) errors.push(`${where}: correct fora do intervalo`);
    if (!isTextList(question.explanation)) errors.push(`${where}: sem explanation`);
  } else {
    errors.push(`${where}: type desconhecido "${question.type}"`);
  }
}

const TONES = new Set(['accent', 'primary', 'good', 'bad', 'warn', 'neutral']);
const isNum = (value) => typeof value === 'number' && Number.isFinite(value);
const fits = (item, spec) => isNum(item.x) && isNum(item.y) && item.x >= 0 && item.y >= 0
  && (item.w === undefined || (isNum(item.w) && item.x + item.w <= spec.width))
  && (item.h === undefined || (isNum(item.h) && item.y + item.h <= spec.height));

function checkDiagram(spec, where) {
  if (!spec.alt) errors.push(`${where}: diagrama sem alt`);
  if (!isNum(spec.width) || !isNum(spec.height)) errors.push(`${where}: diagrama sem width/height`);
  if (!Array.isArray(spec.boxes) || spec.boxes.length === 0) {
    errors.push(`${where}: diagrama sem boxes`);
    return;
  }
  const ids = new Set();
  for (const box of spec.boxes) {
    if (ids.has(box.id)) errors.push(`${where}: box id duplicado "${box.id}"`);
    ids.add(box.id);
    if (!box.label) errors.push(`${where}: box "${box.id}" sem label`);
    if (!isNum(box.w) || !isNum(box.h) || !fits(box, spec)) errors.push(`${where}: box "${box.id}" fora do canvas`);
    if (box.tone && !TONES.has(box.tone)) errors.push(`${where}: box "${box.id}" tone inválido`);
  }
  for (const group of spec.groups ?? []) {
    if (!fits(group, spec)) errors.push(`${where}: group "${group.label}" fora do canvas`);
  }
  for (const arrow of spec.arrows ?? []) {
    if (!ids.has(arrow.from) || !ids.has(arrow.to)) errors.push(`${where}: seta ${arrow.from}->${arrow.to} aponta para box inexistente`);
  }
  for (const note of spec.notes ?? []) {
    if (!note.text || !fits(note, spec) || note.x > spec.width || note.y > spec.height) errors.push(`${where}: note fora do canvas`);
    if (note.tone && !TONES.has(note.tone)) errors.push(`${where}: note tone inválido`);
  }
}

let studyCards = 0;
for (const topic of TOPICS) {
  for (const card of topic.study ?? []) {
    const where = `${topic.id}/study/${card.id}`;
    studyCards += 1;
    if (seenIds.has(card.id)) errors.push(`${where}: id duplicado`);
    seenIds.add(card.id);
    if (!card.title) errors.push(`${where}: sem title`);
    if (!isTextList(card.body)) errors.push(`${where}: sem body`);
    if (card.takeaway !== undefined && typeof card.takeaway !== 'string') errors.push(`${where}: takeaway deve ser string`);
    if (card.diagram) checkDiagram(card.diagram, where);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const open = ALL_QUESTIONS.filter((q) => q.type === 'open').length;
console.log(`OK: ${ALL_QUESTIONS.length} perguntas (${open} abertas, ${ALL_QUESTIONS.length - open} múltipla escolha) em ${TOPICS.length} trilhas, ${studyCards} cards de estudo`);
