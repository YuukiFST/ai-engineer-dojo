// Every screen and state side by side, drawn by the app's own views from fixed sample data.
// catalogo.html shows them all in frames; catalogo.html?estado=<id> shows one on its own.
import { glossaryEntries } from './glossary.js';
import { buildUnits, nextLessonId } from './lessons.js';
import { ALL_QUESTIONS, TOPICS } from './questions/index.js';
import { escapeHtml } from './rich-text.js';
import { defaultProgress, parseProgress } from './storage.js';
import { eraseDialog, importErrorDialog, quitLessonDialog, replaceDialog, SAVE_FAILED, unreadableDialog } from './views/confirmations.js';
import { confirmDialog } from './views/dialog.js';
import { lessonView } from './views/lesson.js';
import { filterLibrary } from './views/library-filter.js';
import { pathView } from './views/path.js';
import { failView, finishView, glossaryView, libraryView, profileView, reviewView } from './views/screens.js';
import { mountStudyCard, openExplanation, studyView } from './views/study.js';
import { listenForTerms } from './views/term.js';
import { mountToast, showToast } from './views/toast.js';
import { appShell } from './views/ui.js';

const TODAY = '2026-01-15';
const FRAME_SIZES = { 390: 844, 1440: 900 };
const units = buildUnits(TOPICS);
const fundamentals = units.find((unit) => unit.topic.id === 'fundamentos');
const cardWith = (kind) => fundamentals.topic.study.findIndex((card) => card.visual.kind === kind);
const topicsById = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));
const root = document.getElementById('app');

const empty = defaultProgress();
const busy = {
  ...defaultProgress(),
  cards: Object.fromEntries(ALL_QUESTIONS.slice(0, 120).map((question, i) => [question.id, { box: i % 6, due: '2026-01-20', reviews: 3, lapses: 1 }])),
  lessons: Object.fromEntries(units.slice(0, 6).flatMap((unit) => unit.lessons.slice(0, 2)).map((lesson) => [lesson.id, { completions: 1, lastDay: TODAY }])),
  study: { fundamentos: true, transformers: true },
  stats: { xp: 12480, streak: { count: 128, lastDay: TODAY, best: 365 }, daily: { day: TODAY, xp: 35 } },
};

const shell = (activeScreen, progress, content, dueCount = 0) => appShell({ progress, today: TODAY, activeScreen, dueCount, content });
const path = (progress) => shell('path', progress, pathView({ units, progress, nextId: nextLessonId(units, progress) }));
const review = (progress, dueCount) => shell('review', progress, reviewView({ dueCount, seenCount: Object.keys(progress.cards).length, units, progress }), dueCount);
const profile = (progress) => shell('profile', progress, profileView({ progress, totalQuestions: ALL_QUESTIONS.length, allQuestions: ALL_QUESTIONS }));

const textLength = (question) => JSON.stringify(question).length;
const longest = (type) => ALL_QUESTIONS.filter((question) => question.type === type).sort((a, b) => textLength(b) - textLength(a))[0];
const open = longest('open');
const choice = longest('choice');
const wrongOption = choice.correct === 0 ? 1 : 0;

function lesson(question, state) {
  const session = {
    queue: [question, question, question, question], index: 1, phase: 'answer', draft: '', checkedPoints: [], selectedOption: null,
    hearts: 5, combo: 0, isRetry: false, lastOutcome: null, lastXp: 0, ...state,
  };
  return lessonView({ session, topicsById });
}
const feedback = (lastOutcome, lastXp, state) => ({ phase: 'feedback', lastOutcome, lastXp, ...state });
const study = (unit, cardIndex) => studyView({ unit, cardIndex });
const allPoints = open.keyPoints.map((_, index) => index);

const glossary = () => shell('review', busy, glossaryView({ entries: glossaryEntries() }));
function search(query) {
  root.querySelector('.library-search').value = query;
  filterLibrary(root, query);
}
function invalidFileMessage() {
  try {
    parseProgress('');
  } catch (error) {
    return error.message;
  }
  throw new Error('parseProgress accepted an empty file');
}

const STATES = {
  'trilha-vazia': { label: 'Trilha, primeiro acesso', html: () => path(empty) },
  'trilha-andamento': { label: 'Trilha, em andamento', html: () => path(busy) },
  'trilha-bloqueada': { label: 'Trilha, aviso de lição bloqueada', html: () => path(busy), after: () => showToast('Conclua a lição 3 de Fundamentos de LLM para liberar esta.') },
  'estudo-primeiro': { label: 'Estudo, primeiro card', html: () => study(fundamentals, 0) },
  'estudo-ultimo': { label: 'Estudo, último card', html: () => study(fundamentals, fundamentals.topic.study.length - 1) },
  'estudo-simulador': { label: 'Estudo, simulador', html: () => study(fundamentals, cardWith('lab')) },
  'estudo-passo-a-passo': { label: 'Estudo, diagrama passo a passo', html: () => study(fundamentals, cardWith('diagram')) },
  'estudo-teste': { label: 'Estudo, teste rápido respondido', html: () => study(fundamentals, 0), after: () => { root.querySelector('[data-check="0"]').click(); root.querySelector('.quick-check').scrollIntoView(); } },
  'estudo-termo': { label: 'Estudo, termo explicado', html: () => study(fundamentals, 0), after: () => root.querySelector('.term').click() },
  'aberta-resposta': { label: 'Pergunta aberta, escrevendo', html: () => lesson(open, { draft: 'Minha resposta.' }) },
  'aberta-pontos': { label: 'Pergunta aberta, marcando pontos', html: () => lesson(open, { phase: 'reveal', checkedPoints: [0], draft: 'Minha resposta.' }) },
  'aberta-acerto': { label: 'Pergunta aberta, acerto', html: () => lesson(open, feedback('good', 10, { checkedPoints: allPoints, combo: 4 })) },
  'aberta-parcial': { label: 'Pergunta aberta, parcial', html: () => lesson(open, feedback('partial', 5, { checkedPoints: allPoints.slice(0, 2) })) },
  'escolha-vazia': { label: 'Múltipla escolha, sem seleção', html: () => lesson(choice, {}) },
  'escolha-selecionada': { label: 'Múltipla escolha, selecionada', html: () => lesson(choice, { selectedOption: 0, isRetry: true }) },
  'escolha-acerto': { label: 'Múltipla escolha, acerto', html: () => lesson(choice, feedback('good', 10, { selectedOption: choice.correct })) },
  'escolha-erro': { label: 'Múltipla escolha, erro', html: () => lesson(choice, feedback('bad', 1, { selectedOption: wrongOption, hearts: 4 })) },
  'escolha-explicacao': { label: 'Múltipla escolha, explicação aberta', html: () => lesson(choice, feedback('bad', 1, { selectedOption: wrongOption, hearts: 4 })), after: () => openExplanation(fundamentals.topic.study[2], fundamentals.accent) },
  sair: {
    label: 'Diálogo de sair da lição',
    html: () => lesson(choice, {}),
    after: () => confirmDialog(quitLessonDialog()),
  },
  fim: { label: 'Lição concluída', html: () => finishView({ summary: { xp: 45, good: 3, total: 4, durationMs: 754000 }, progress: busy, today: TODAY }) },
  'sem-vidas': { label: 'Sem vidas', html: () => failView({ topicId: 'fundamentos' }) },
  'revisar-vazio': { label: 'Revisar, primeiro acesso', html: () => review(empty, 0) },
  'revisar-em-dia': { label: 'Revisar, em dia', html: () => review(busy, 0) },
  'revisar-pendente': { label: 'Revisar, com pendências', html: () => review(busy, 23) },
  guia: { label: 'Guia de respostas', html: () => shell('path', busy, libraryView({ unit: fundamentals, progress: busy })) },
  glossario: { label: 'Glossário', html: glossary },
  'busca-resultado': { label: 'Glossário, busca com resultado', html: glossary, after: () => search('token') },
  'busca-vazia': { label: 'Glossário, busca sem resultado', html: glossary, after: () => search('xyzt') },
  'perfil-vazio': { label: 'Perfil, primeiro acesso', html: () => profile(empty) },
  'perfil-cheio': { label: 'Perfil, com progresso', html: () => profile(busy) },
  'apagar-tudo': { label: 'Diálogo de apagar tudo', html: () => profile(busy), after: () => confirmDialog(eraseDialog(busy, () => {})) },
  'importar-invalido': { label: 'Importar, arquivo errado', html: () => profile(busy), after: () => confirmDialog(importErrorDialog('fotos.json', invalidFileMessage())) },
  'importar-substituir': { label: 'Importar, substituir progresso', html: () => profile(busy), after: () => confirmDialog(replaceDialog(busy, empty)) },
  'dados-ilegiveis': { label: 'Progresso salvo ilegível', html: () => path(empty), after: () => confirmDialog(unreadableDialog()) },
  'falha-ao-salvar': { label: 'Aviso de falha ao salvar', html: () => path(busy), after: () => showToast(SAVE_FAILED, { warning: true }) },
};

function showState(state) {
  root.innerHTML = state.html();
  document.title = `${state.label} · Catálogo`;
  mountStudyCard(root);
  state.after?.();
}

function showCatalog(width) {
  const widths = Object.keys(FRAME_SIZES).map((size) => `<a href="?largura=${size}" ${Number(size) === width ? 'aria-current="page"' : ''}>${size}px</a>`).join('');
  const frames = Object.entries(STATES).map(([id, { label }]) => `
    <figure class="catalog-state">
      <figcaption><a href="?estado=${id}">${escapeHtml(label)}</a></figcaption>
      <iframe src="?estado=${id}" title="${escapeHtml(label)}" width="${width}" height="${FRAME_SIZES[width]}" loading="lazy"></iframe>
    </figure>`).join('');
  root.innerHTML = `
    <main class="catalog">
      <header class="catalog-head"><h1>Catálogo de estados</h1><nav class="catalog-widths" aria-label="Largura">${widths}</nav></header>
      <div class="catalog-grid">${frames}</div>
    </main>`;
}

mountToast();
listenForTerms();
const params = new URLSearchParams(window.location.search);
const requested = STATES[params.get('estado')];
if (requested) showState(requested);
else showCatalog(FRAME_SIZES[params.get('largura')] ? Number(params.get('largura')) : 390);
