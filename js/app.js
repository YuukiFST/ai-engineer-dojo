import { ALL_QUESTIONS, TOPICS } from './questions/index.js';
import { buildUnits, findLesson, nextLessonId } from './lessons.js';
import { playCue } from './sound.js';
import {
  applyLessonResult,
  buildLesson,
  dayKey,
  dueQuestions,
  gradeCard,
  LESSON_BONUS_XP,
  outcomeFromCoverage,
  shuffleOptions,
  XP_BY_OUTCOME,
} from './srs.js';
import { CORRUPT_KEY, defaultProgress, loadProgress, parseProgress, saveProgress } from './storage.js';
import { fitDiagramText } from './views/diagram.js';
import { confirmDialog } from './views/dialog.js';
import { lessonView } from './views/lesson.js';
import { pathView } from './views/path.js';
import { studyView } from './views/study.js';
import { failView, finishView, libraryView, profileView, reviewView } from './views/screens.js';
import { appShell, formatNumber } from './views/ui.js';

const HEARTS_PER_LESSON = 5;
const topicsById = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));
const units = buildUnits(TOPICS);
const root = document.getElementById('app');
const storage = window.localStorage;
const today = () => dayKey(new Date());

const loaded = loadProgress(storage);
let progress = loaded.progress;
let screen = { name: 'path' };
let session = null;

function persist() {
  saveProgress(storage, progress);
}

function cue(name) {
  if (progress.settings.sound) playCue(name);
}

const unitById = (topicId) => units.find((unit) => unit.topic.id === topicId);

const SHELL_SCREENS = {
  path: () => pathView({ units, progress, nextId: nextLessonId(units, progress.lessons) }),
  review: () => reviewView({ dueCount: dueQuestions(ALL_QUESTIONS, progress.cards, today()).length, units, progress }),
  library: () => libraryView({ unit: unitById(screen.topicId), progress, from: screen.from }),
  profile: () => profileView({ progress, today: today(), totalQuestions: ALL_QUESTIONS.length, allQuestions: ALL_QUESTIONS }),
};

const FULL_SCREENS = {
  lesson: () => lessonView({ session, topicsById }),
  finish: () => finishView({ summary: screen.summary, progress, today: today() }),
  fail: () => failView(),
  study: () => studyView({ unit: unitById(screen.topicId), cardIndex: screen.cardIndex }),
};

const SCREEN_TITLES = { path: 'Trilha', review: 'Revisar', library: 'Guia', profile: 'Perfil', lesson: 'Lição', finish: 'Lição concluída', fail: 'Sem vidas', study: 'Aprender' };
const FOCUS_KEYS = ['action', 'index', 'screen', 'topic', 'lesson', 'input'];
let lastBarWidth = null;

// innerHTML replaces the lesson/study progress bar, so its width transition would never run.
// Start the new bar at the old width and let it fill to the new one on the next frame.
function animateProgressBar() {
  const fill = root.querySelector('.lesson-bar span');
  if (!fill) {
    lastBarWidth = null;
    return;
  }
  const target = fill.style.width;
  if (lastBarWidth !== null && lastBarWidth !== target) {
    fill.style.width = lastBarWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = target; }));
  }
  lastBarWidth = target;
}

// Identifies the focused control by its data attributes, so the same control can take focus
// again after innerHTML replaces it.
function focusSelector() {
  const el = document.activeElement;
  if (!el || el === document.body || !root.contains(el)) return null;
  const parts = FOCUS_KEYS.filter((key) => el.dataset[key] !== undefined).map((key) => `[data-${key}="${el.dataset[key]}"]`);
  return parts.length ? parts.join('') : null;
}

// keepScroll: an update inside the same view; focus returns to the control that had it.
// Otherwise a new view: scroll to top and move focus to its heading, for keyboard and screen readers.
function render({ keepScroll = false } = {}) {
  const selector = keepScroll ? focusSelector() : null;
  if (FULL_SCREENS[screen.name]) {
    root.innerHTML = FULL_SCREENS[screen.name]();
  } else {
    const dueCount = dueQuestions(ALL_QUESTIONS, progress.cards, today()).length;
    const activeScreen = screen.name === 'library' ? (screen.from ?? 'path') : screen.name;
    root.innerHTML = appShell({ progress, today: today(), activeScreen, dueCount, content: SHELL_SCREENS[screen.name]() });
  }
  document.title = `${SCREEN_TITLES[screen.name]} · AI Engineer Dojo`;
  animateProgressBar();
  if (screen.name === 'study') fitDiagramText(root);
  if (keepScroll) {
    if (selector) root.querySelector(selector)?.focus({ preventScroll: true });
    return;
  }
  window.scrollTo(0, 0);
  const heading = root.querySelector('main h1, main h2, h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function go(nextScreen) {
  screen = nextScreen;
  render();
  // Bring the next lesson into view only when it starts below the fold; near the top the page stays put.
  const next = nextScreen.name === 'path' ? root.querySelector('.node.next') : null;
  if (next && next.getBoundingClientRect().bottom > window.innerHeight - 120) next.scrollIntoView({ block: 'center' });
}

function startSession(questions, source) {
  session = {
    source,
    queue: questions.map((question) => shuffleOptions(question, Math.random)),
    index: 0,
    phase: 'answer',
    draft: '',
    checkedPoints: [],
    selectedOption: null,
    hearts: HEARTS_PER_LESSON,
    combo: 0,
    retried: new Set(),
    isRetry: false,
    firstTryOutcomes: {},
    xp: 0,
    startedAt: Date.now(),
  };
  go({ name: 'lesson' });
}

function startLesson(lessonId) {
  const found = findLesson(units, lessonId);
  if (!found) return;
  startSession(found.lesson.questions, { kind: 'lesson', lessonId });
}

function recordOutcome(outcome) {
  const question = session.queue[session.index];
  if (!session.isRetry) {
    progress.cards[question.id] = gradeCard(progress.cards[question.id], outcome, today());
    session.firstTryOutcomes[question.id] = outcome;
    persist();
  }
  if (outcome === 'bad') {
    session.hearts -= 1;
    session.combo = 0;
    if (!session.retried.has(question.id)) {
      session.retried.add(question.id);
      session.queue.push(question);
    }
  }
  if (outcome === 'good') session.combo += 1;
  session.lastOutcome = outcome;
  session.lastXp = XP_BY_OUTCOME[outcome];
  session.xp += session.lastXp;
  session.phase = 'feedback';
  cue(outcome === 'bad' ? 'bad' : 'good');
  render({ keepScroll: true });
}

function nextQuestion() {
  if (session.hearts <= 0) {
    go({ name: 'fail' });
    return;
  }
  session.index += 1;
  if (session.index >= session.queue.length) {
    finishSession();
    return;
  }
  const question = session.queue[session.index];
  Object.assign(session, {
    phase: 'answer',
    draft: '',
    checkedPoints: [],
    selectedOption: null,
    isRetry: question.id in session.firstTryOutcomes,
  });
  render();
}

function finishSession() {
  const outcomes = Object.values(session.firstTryOutcomes);
  const earnedXp = session.xp + LESSON_BONUS_XP;
  progress.stats = applyLessonResult(progress.stats, earnedXp, today());
  if (session.source.kind === 'lesson') {
    const previous = progress.lessons[session.source.lessonId];
    progress.lessons[session.source.lessonId] = { completions: (previous?.completions ?? 0) + 1, lastDay: today() };
  }
  persist();
  cue('complete');
  const summary = {
    xp: earnedXp,
    good: outcomes.filter((outcome) => outcome === 'good').length,
    total: outcomes.length,
    durationMs: Date.now() - session.startedAt,
  };
  go({ name: 'finish', summary });
}

function checkAnswer() {
  const question = session.queue[session.index];
  if (question.type === 'choice') {
    if (session.selectedOption === null) return;
    recordOutcome(session.selectedOption === question.correct ? 'good' : 'bad');
    return;
  }
  recordOutcome(outcomeFromCoverage(session.checkedPoints.length, question.keyPoints.length));
}

function exportProgress() {
  const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `ai-engineer-dojo-progresso-${today()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

const lessonCount = (p) => Object.keys(p.lessons).length;
const progressSummary = (p) => `${formatNumber(p.stats.xp)} XP e ${formatNumber(lessonCount(p))} ${lessonCount(p) === 1 ? 'lição' : 'lições'}`;

async function importProgress(file) {
  let imported;
  try {
    imported = parseProgress(await file.text());
  } catch (error) {
    await confirmDialog({ title: 'Não foi possível importar', body: `"${file.name}": ${error.message}`, confirmLabel: 'Entendi' });
    return;
  }
  const replace = await confirmDialog({
    title: 'Substituir o progresso deste aparelho?',
    body: `Agora: ${progressSummary(progress)}. No arquivo: ${progressSummary(imported)}. O progresso atual é trocado pelo do arquivo.`,
    confirmLabel: 'Substituir progresso',
    cancelLabel: 'Cancelar importação',
    danger: true,
  });
  if (!replace) return;
  progress = imported;
  persist();
  go({ name: 'path' });
}

async function resetProgress() {
  const streak = progress.stats.streak.count ?? 0;
  const erase = await confirmDialog({
    title: 'Apagar todo o progresso?',
    body: `${progressSummary(progress)} e a sequência de ${formatNumber(streak)} ${streak === 1 ? 'dia' : 'dias'} deste aparelho somem. Não dá para desfazer: exporte antes se quiser guardar.`,
    confirmLabel: 'Apagar tudo',
    cancelLabel: 'Manter progresso',
    danger: true,
  });
  if (!erase) return;
  progress = defaultProgress();
  persist();
  go({ name: 'path' });
}

// Typed text in the guide search hides the questions that do not match (accents ignored).
const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
function filterLibrary(query) {
  const needle = normalize(query.trim());
  let shown = 0;
  for (const item of root.querySelectorAll('.library-item')) {
    const match = !needle || normalize(item.querySelector('summary').textContent).includes(needle);
    item.hidden = !match;
    if (match) shown += 1;
  }
  const empty = root.querySelector('.library-empty');
  empty.hidden = shown > 0;
  empty.textContent = `Nenhuma pergunta com “${query.trim()}”.`;
}

// Finishing the study cards marks the unit as read and goes straight to its
// first unfinished lesson, so reading flows into practice.
function finishStudy() {
  const unit = unitById(screen.topicId);
  progress.study[unit.topic.id] = true;
  persist();
  const lesson = unit.lessons.find((candidate) => !progress.lessons[candidate.id]);
  if (lesson) startLesson(lesson.id);
  else go({ name: 'path' });
}

async function quitLesson() {
  const leave = await confirmDialog({
    title: 'Sair da lição?',
    body: 'Suas respostas já ficam salvas para revisão. O XP desta lição só conta se você terminar.',
    confirmLabel: 'Sair',
    cancelLabel: 'Continuar lição',
  });
  if (leave) go({ name: 'path' });
}

const actions = {
  nav: (el) => go({ name: el.dataset.screen }),
  'go-path': () => go({ name: 'path' }),
  'open-library': (el) => go({ name: 'library', topicId: el.dataset.topic, from: el.dataset.from ?? 'path' }),
  'open-study': (el) => go({ name: 'study', topicId: el.dataset.topic, cardIndex: 0 }),
  'study-next': () => go({ ...screen, cardIndex: screen.cardIndex + 1 }),
  'study-prev': () => go({ ...screen, cardIndex: screen.cardIndex - 1 }),
  'study-close': () => go({ name: 'path' }),
  'study-finish': finishStudy,
  'start-lesson': (el) => startLesson(el.dataset.lesson),
  'start-review': () => startSession(dueQuestions(ALL_QUESTIONS, progress.cards, today()).slice(0, 8), { kind: 'review' }),
  'start-practice': () => startSession(buildLesson(ALL_QUESTIONS, progress.cards, today()), { kind: 'review' }),
  'retry-lesson': () => {
    const { source, queue } = session;
    if (source.kind === 'lesson') startLesson(source.lessonId);
    else startSession(queue.filter((q, i) => queue.indexOf(q) === i), source);
  },
  quit: quitLesson,
  'select-option': (el) => selectOption(Number(el.dataset.index)),
  // Updates the clicked key point in place: a full render would close the open
  // "Resposta modelo" panel the learner is reading.
  'toggle-point': (el) => {
    const index = Number(el.dataset.index);
    const { checkedPoints } = session;
    const checked = !checkedPoints.includes(index);
    session.checkedPoints = checked ? [...checkedPoints, index] : checkedPoints.filter((i) => i !== index);
    el.classList.toggle('checked', checked);
    el.setAttribute('aria-checked', String(checked));
    const question = session.queue[session.index];
    root.querySelector('[data-action="check"]').textContent = `Verificar · ${session.checkedPoints.length}/${question.keyPoints.length}`;
  },
  reveal: () => {
    session.phase = 'reveal';
    render();
  },
  'dont-know': () => {
    session.phase = 'reveal';
    recordOutcome('bad');
  },
  check: checkAnswer,
  next: nextQuestion,
  export: exportProgress,
  reset: resetProgress,
};

function selectOption(index) {
  session.selectedOption = index;
  for (const option of root.querySelectorAll('.option')) {
    const selected = Number(option.dataset.index) === index;
    option.classList.toggle('selected', selected);
    option.setAttribute('aria-checked', String(selected));
  }
  root.querySelector('[data-action="check"]').disabled = false;
}

root.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target || target.tagName === 'SELECT' || target.tagName === 'INPUT' || target.disabled) return;
  actions[target.dataset.action]?.(target);
});

root.addEventListener('input', (event) => {
  if (event.target.dataset.input === 'draft') session.draft = event.target.value;
  if (event.target.dataset.input === 'library-search') filterLibrary(event.target.value);
});

root.addEventListener('change', (event) => {
  const { action } = event.target.dataset;
  if (action === 'toggle-sound') {
    progress.settings.sound = event.target.checked;
    persist();
  }
  if (action === 'set-goal') {
    progress.settings.dailyGoal = Number(event.target.value);
    persist();
    render({ keepScroll: true });
  }
  if (action === 'import' && event.target.files[0]) {
    importProgress(event.target.files[0]);
    event.target.value = '';
  }
});

// Lesson and study shortcuts: 1-9 pick an option, Enter runs the footer's main button,
// arrows page the study cards, Esc leaves. Enter on a focused control keeps its own meaning.
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Enter' && event.target.closest('button, summary, a, select, input')) return;
  if (screen.name === 'study') {
    if (event.key === 'Escape') go({ name: 'path' });
    if (event.key === 'Enter' || event.key === 'ArrowRight') root.querySelector('.study-footer .btn-primary')?.click();
    if (event.key === 'ArrowLeft') root.querySelector('[data-action="study-prev"]')?.click();
    return;
  }
  if (screen.name !== 'lesson' || !session) return;
  const typing = event.target.tagName === 'TEXTAREA';
  if (event.key === 'Escape') {
    quitLesson();
    return;
  }
  const question = session.queue[session.index];
  const optionIndex = Number(event.key) - 1;
  if (!typing && question.type === 'choice' && session.phase === 'answer' && question.options[optionIndex]) {
    selectOption(optionIndex);
    return;
  }
  if (event.key === 'Enter' && (!typing || event.ctrlKey || event.metaKey)) {
    const primary = root.querySelector('.lesson-footer .btn:not(.btn-ghost):not(:disabled)');
    if (!primary) return;
    event.preventDefault();
    primary.click();
  }
});

render();
if (loaded.recovered) {
  confirmDialog({
    title: 'Não deu para ler o progresso salvo',
    body: `O app começou do zero neste aparelho. Os dados antigos foram guardados no navegador com a chave "${CORRUPT_KEY}"; se tiver um backup, importe-o em Perfil.`,
    confirmLabel: 'Entendi',
  });
}

// iOS Safari only applies :active (the pressed look) when the page has a touch listener.
document.addEventListener('touchstart', () => {}, { passive: true });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}
