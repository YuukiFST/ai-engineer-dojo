// Checks the study cards: every question is taught by exactly one card, every linked term is in
// the glossary, texts stay short, and each figure has the data its kind needs.
// Run: npm run check
import { GLOSSARY_CORE } from '../js/glossary-core.js';
import { GLOSSARY } from '../js/glossary.js';
import { QUESTIONS_PER_LESSON } from '../js/lessons.js';
import { TOPICS } from '../js/questions/index.js';
import { LABS } from '../js/views/labs/index.js';
import { checkDiagram, TONES } from './check-diagram.mjs';

const MAX_WORDS = { intro: 60, body: 110, deeper: 150, takeaway: 20, step: 30 };
const MAX_TITLE_CHARS = 52;
const MAX_TERM_WORDS = 32;
const MIN_CHECKS_PER_UNIT = 3;
const MIN_LABS_PER_UNIT = 1;

const errors = [];
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every((line) => typeof line === 'string');
const isList = (value) => Array.isArray(value) && value.length > 0;
const wordsIn = (value) => [value].flat().join(' ').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1').split(/\s+/).filter(Boolean).length;
const badTone = (item) => item.tone !== undefined && !TONES.has(item.tone);

const VISUAL_RULES = {
  diagram: (visual, fail) => {
    checkDiagram(visual, fail);
    const ids = new Set((visual.boxes ?? []).map((box) => box.id));
    for (const step of visual.steps ?? []) {
      if (!isText(step.text) || wordsIn(step.text) > MAX_WORDS.step) fail(`passo sem texto ou com mais de ${MAX_WORDS.step} palavras`);
      if (!isList(step.show) || step.show.some((id) => !ids.has(id))) fail('passo mostra box inexistente');
      const drawn = new Set((visual.arrows ?? []).map((arrow) => `${arrow.from}>${arrow.to}`));
      if (step.arrows?.some((key) => !drawn.has(key))) fail('passo acende seta inexistente');
    }
  },
  chat: ({ messages }, fail) => {
    if (!isList(messages)) return fail('chat sem messages');
    for (const message of messages) {
      if (!['system', 'user', 'model', 'tool'].includes(message.role) || !(isText(message.text) || isTextList(message.text))) fail('mensagem precisa de role válido e text');
      if (badTone(message)) fail('mensagem com tone inválido');
    }
  },
  tokens: ({ rows }, fail) => {
    if (!isList(rows) || rows.some((row) => !isList(row.items) || row.items.some((item) => typeof item.text !== 'string'))) fail('tokens precisa de rows com items de text');
  },
  bars: ({ items }, fail) => {
    if (!isList(items) || items.some((item) => !isText(item.label) || !(item.value >= 0) || badTone(item))) fail('bars precisa de items com label e value >= 0');
  },
  compare: ({ columns }, fail) => {
    if (!isList(columns) || columns.length < 2 || columns.length > 3 || columns.some((column) => !isText(column.title) || !isTextList(column.lines) || badTone(column))) fail('compare precisa de 2 ou 3 columns com title e lines');
  },
  stack: ({ parts }, fail) => {
    if (!isList(parts) || parts.some((part) => !isText(part.label) || !(part.size > 0) || badTone(part))) fail('stack precisa de parts com label e size > 0');
  },
  grid: ({ columns, rows }, fail) => {
    if (!isList(columns) || !isList(rows) || rows.some((row) => !isText(row.label) || row.cells?.length !== columns.length)) fail('grid precisa de rows com label e uma cell por coluna');
    else if (columns.length > 4) fail('grid com mais de 4 colunas não cabe no celular');
  },
  timeline: ({ items }, fail) => {
    if (!isList(items) || items.some((item) => !isText(item.title) || !isText(item.text) || badTone(item))) fail('timeline precisa de items com title e text');
  },
  lab: ({ lab }, fail) => {
    if (!LABS[lab]) return fail(`simulador "${lab}" não existe`);
    const { title, controls, draw } = LABS[lab];
    const first = draw(Object.fromEntries(controls.map((control) => [control.id, control.kind === 'steps' ? 0 : control.value])));
    if (!isText(title) || !isList(controls) || !isText(first.html) || !isText(first.reading)) fail(`simulador "${lab}" precisa de title, controls, html e reading`);
  },
};

function checkCard(card, topic, fail) {
  if (!isText(card.title) || card.title.length > MAX_TITLE_CHARS) fail(`title vazio ou com mais de ${MAX_TITLE_CHARS} caracteres`);
  for (const field of ['intro', 'body']) if (!isTextList(card[field])) fail(`sem ${field}`);
  if (!isText(card.takeaway)) fail('sem takeaway');
  for (const field of ['intro', 'body', 'deeper', 'takeaway']) {
    if (card[field] !== undefined && wordsIn(card[field]) > MAX_WORDS[field]) fail(`${field} com ${wordsIn(card[field])} palavras; o limite é ${MAX_WORDS[field]}`);
  }
  if (!VISUAL_RULES[card.visual?.kind]) fail(`visual de tipo desconhecido "${card.visual?.kind}"`);
  else VISUAL_RULES[card.visual.kind](card.visual, fail);
  if (card.visual?.kind !== 'lab' && !isText(card.visual?.caption)) fail('visual sem caption');
  if (card.check) {
    const { prompt, options, correct, why } = card.check;
    if (!isText(prompt) || !isTextList(options) || options.length < 2 || options.length > 3 || !options[correct] || !isText(why)) fail('check precisa de prompt, 2 ou 3 options, correct e why');
  }
  if (!Array.isArray(card.teaches)) fail('sem teaches (use [] quando nenhuma pergunta depende do card)');
  for (const [, term] of JSON.stringify(card).matchAll(/\[\[([^\]|]+)/g)) {
    if (!GLOSSARY[term.toLowerCase()]) fail(`termo "${term}" não está no glossário`);
  }
  for (const id of card.teaches ?? []) if (!topic.questions.some((question) => question.id === id)) fail(`teaches aponta para "${id}", que não é pergunta da unidade`);
}

const cardIds = new Set();
const termOwner = new Map(Object.keys(GLOSSARY_CORE).map((term) => [term, 'glossary-core']));
let cards = 0;
let labs = 0;
for (const topic of TOPICS) {
  const failTopic = (message) => errors.push(`${topic.id}: ${message}`);
  for (const card of topic.study) {
    const fail = (message) => errors.push(`${topic.id}/${card.id}: ${message}`);
    if (cardIds.has(card.id)) fail('id duplicado');
    cardIds.add(card.id);
    checkCard(card, topic, fail);
  }
  cards += topic.study.length;
  const unitLabs = topic.study.filter((card) => card.visual?.kind === 'lab').length;
  labs += unitLabs;
  if (unitLabs < MIN_LABS_PER_UNIT) failTopic('nenhum simulador (visual kind "lab")');
  if (topic.study.filter((card) => card.check).length < MIN_CHECKS_PER_UNIT) failTopic(`menos de ${MIN_CHECKS_PER_UNIT} testes rápidos`);
  for (const question of topic.questions) {
    const teachers = topic.study.filter((card) => card.teaches?.includes(question.id)).length;
    if (teachers !== 1) failTopic(`a pergunta ${question.id} é ensinada por ${teachers} cards; precisa ser 1`);
  }
  const lessons = Math.ceil(topic.questions.length / QUESTIONS_PER_LESSON);
  if (topic.lessonTitles.length !== lessons || topic.lessonTitles.some((title) => !isText(title) || title.length > 34)) failTopic(`lessonTitles precisa de ${lessons} títulos de até 34 caracteres`);
  for (const [term, meaning] of Object.entries(topic.glossary)) {
    if (termOwner.has(term)) failTopic(`termo "${term}" já definido em ${termOwner.get(term)}`);
    termOwner.set(term, topic.id);
    if (term !== term.toLowerCase()) failTopic(`termo "${term}" precisa estar em minúsculas`);
    if (wordsIn(meaning) > MAX_TERM_WORDS) failTopic(`termo "${term}" com mais de ${MAX_TERM_WORDS} palavras`);
  }
}

const only = process.argv[2];
const shown = only ? errors.filter((error) => error.startsWith(only)) : errors;
if (shown.length) {
  console.error(shown.join('\n'));
  process.exit(1);
}
console.log(`OK: ${cards} cards de estudo, ${labs} com simulador, ${termOwner.size} termos no glossário`);
