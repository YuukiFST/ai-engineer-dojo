import { ALL_QUESTIONS, TOPICS } from './questions/index.js';
import { downloadProgress, progressSummary } from './backup.js';
import { buildUnits, findLesson, lessonStates, nextLessonId } from './lessons.js';
import { registerOffline } from './offline.js';
import { createRouter, hashFor } from './router.js';
import { playCue } from './sound.js';
import {
  applyLessonResult,
  dayKey,
  dueQuestions,
  gradeCard,
  LESSON_BONUS_XP,
  outcomeFromCoverage,
  REVIEW_SIZE,
  shuffleOptions,
  weakestQuestions,
  XP_BY_OUTCOME,
} from './srs.js';
import { CORRUPT_KEY, defaultProgress, loadProgress, openStorage, parseProgress, saveProgress, STORAGE_KEY } from './storage.js';
import { fitDiagramText } from './views/diagram.js';
import { confirmDialog } from './views/dialog.js';
import { lessonView } from './views/lesson.js';
import { filterLibrary } from './views/library-filter.js';
import { pathView } from './views/path.js';
import { studyView } from './views/study.js';
import { dismissScreenToast, showToast } from './views/toast.js';
import { failView, finishView, libraryView, profileView, reviewView } from './views/screens.js';
import { appShell, formatNumber } from './views/ui.js';

const HEARTS_PER_LESSON = 5;
const topicsById = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));
const units = buildUnits(TOPICS);
const root = document.getElementById('app');
const storage = openStorage();
const today = () => dayKey(new Date());

const loaded = loadProgress(storage);
let progress = loaded.progress;
let screen = { name: 'path' };
let session = null;
let saveFailed = false;
const scrollByHash = new Map();
let shownHash = null;

function persist() {
  const saved = saveProgress(storage, progress);
  if (!saved && !saveFailed) showToast('O navegador não deixou salvar o progresso. Exporte em Perfil antes de fechar.', { warning: true });
  saveFailed = !saved;
}

function cue(name) {
  if (progress.settings.sound) playCue(name);
}

const unitById = (topicId) => units.find((unit) => unit.topic.id === topicId);

const SHELL_SCREENS = {
  path: () => pathView({ units, progress, nextId: nextLessonId(units, progress.lessons) }),
  review: () => reviewView({ dueCount: dueQuestions(ALL_QUESTIONS, progress.cards, today()).length, seenCount: weakestQuestions(ALL_QUESTIONS, progress.cards).length, units, progress }),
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

// Draws the screen the router arrived at. Coming back to a list restores its scroll position.
function showScreen(nextScreen, { returning = false } = {}) {
  if (SHELL_SCREENS[screen.name]) scrollByHash.set(shownHash, window.scrollY);
  dismissScreenToast();
  // A question about the screen being left is answered "no" by leaving.
  document.querySelector('dialog[open]')?.close();
  if (nextScreen.name === 'lesson' && !nextScreen.started) {
    openLesson(nextScreen.lessonId);
    return;
  }
  screen = nextScreen;
  shownHash = hashFor(screen);
  render();
  if (returning && scrollByHash.has(shownHash)) {
    window.scrollTo(0, scrollByHash.get(shownHash));
    return;
  }
  // Bring the next lesson into view only when it starts below the fold; near the top the page stays put.
  const next = nextScreen.name === 'path' ? root.querySelector('.node.next') : null;
  if (next && next.getBoundingClientRect().bottom > window.innerHeight - 120) next.scrollIntoView({ block: 'center' });
}

const inLesson = () => screen.name === 'lesson';

const router = createRouter({
  units,
  show: showScreen,
  // The browser's back button inside a lesson asks first, like the close button and Esc.
  interceptBack: () => {
    if (inLesson() && !document.querySelector('dialog[open]')) quitLesson();
    return inLesson();
  },
});

// A lesson asked for by its URL (a reload, a link) starts over; an unknown or locked one opens the path.
function openLesson(lessonId) {
  const found = findLesson(units, lessonId);
  if (!found || lessonStates(found.unit, progress.lessons)[found.lesson.index] === 'locked') {
    router.close();
    return;
  }
  startLesson(lessonId);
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
  router.open({ name: 'lesson', lessonId: source.lessonId, started: true });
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
  // The checked control is gone; the result takes focus, so a screen reader announces it.
  root.querySelector('[data-testid="feedback"]').focus({ preventScroll: true });
}

function nextQuestion() {
  // The result screen arrives a moment after the last answer; a second click must not count twice.
  if (session.finished) return;
  if (session.hearts <= 0) {
    showScreen({ name: 'fail' });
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
  session.finished = true;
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
  router.close({ name: 'finish', summary });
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
  router.open({ name: 'path' });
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
  router.open({ name: 'path' });
}

// Finishing the study cards marks the unit as read and goes straight to its
// first unfinished lesson, so reading flows into practice.
function finishStudy() {
  const unit = unitById(screen.topicId);
  progress.study[unit.topic.id] = true;
  persist();
  const lesson = unit.lessons.find((candidate) => !progress.lessons[candidate.id]);
  if (lesson) startLesson(lesson.id);
  else router.open({ name: 'path' });
}

async function quitLesson() {
  const leave = await confirmDialog({
    title: 'Sair da lição?',
    body: 'Suas respostas já ficam salvas para revisão. O XP desta lição só conta se você terminar.',
    confirmLabel: 'Sair',
    cancelLabel: 'Continuar lição',
  });
  if (leave) router.close();
}

function explainLock({ dataset }) {
  const { unit } = findLesson(units, dataset.lesson);
  const current = lessonStates(unit, progress.lessons).indexOf('current') + 1;
  showToast(`Conclua a lição ${current} de ${unit.topic.title} para liberar esta.`);
}

const actions = {
  nav: (el) => router.open({ name: el.dataset.screen }),
  'go-path': () => router.open({ name: 'path' }),
  'open-library': (el) => router.open({ name: 'library', topicId: el.dataset.topic, from: el.dataset.from ?? 'path' }),
  'open-study': (el) => router.open({ name: 'study', topicId: el.dataset.topic, cardIndex: 0 }),
  'study-next': () => router.open({ ...screen, cardIndex: screen.cardIndex + 1 }),
  'study-prev': () => router.open({ ...screen, cardIndex: screen.cardIndex - 1 }),
  'study-close': () => router.close(),
  'study-finish': finishStudy,
  'start-lesson': (el) => startLesson(el.dataset.lesson),
  'explain-lock': explainLock,
  'start-review': () => startSession(dueQuestions(ALL_QUESTIONS, progress.cards, today()).slice(0, REVIEW_SIZE), { kind: 'review' }),
  'start-practice': () => startSession(weakestQuestions(ALL_QUESTIONS, progress.cards).slice(0, REVIEW_SIZE), { kind: 'review' }),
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
  export: () => downloadProgress(progress, today()),
  reset: resetProgress,
};

function selectOption(index) {
  session.selectedOption = index;
  for (const option of root.querySelectorAll('.option')) {
    const selected = Number(option.dataset.index) === index;
    option.classList.toggle('selected', selected);
    option.setAttribute('aria-checked', String(selected));
    option.tabIndex = selected ? 0 : -1;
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
  if (event.target.dataset.input === 'library-search') filterLibrary(root, event.target.value);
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

// Another tab of the app saved progress: take it over, so this tab never writes back an old copy.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  progress = loadProgress(storage).progress;
  if (SHELL_SCREENS[screen.name]) render({ keepScroll: true });
});

const OPTION_STEP = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

// Arrow keys move through the options, as in any radio group.
function stepOption(target, step) {
  const options = [...root.querySelectorAll('.option')];
  const index = (options.indexOf(target) + step + options.length) % options.length;
  selectOption(index);
  options[index].focus();
}

// Lesson and study shortcuts: 1-9 pick an option, Enter runs the footer's main button,
// arrows page the study cards, Esc leaves. Enter on a focused control keeps its own meaning.
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Enter' && event.repeat) {
    if (event.target.tagName !== 'TEXTAREA') event.preventDefault();
    return;
  }
  // Enter on the option already chosen checks the answer; on any other control it keeps its meaning.
  const onChosenOption = event.target.closest('.option[aria-checked="true"]');
  if (event.key === 'Enter' && !onChosenOption && event.target.closest('button, summary, a, select, input')) return;
  if (screen.name === 'study') {
    if (event.key === 'Escape') router.close();
    if (event.key === 'Enter' || event.key === 'ArrowRight') root.querySelector('.study-footer .btn-primary')?.click();
    if (event.key === 'ArrowLeft') root.querySelector('[data-action="study-prev"]')?.click();
    return;
  }
  if (!inLesson()) return;
  const typing = event.target.tagName === 'TEXTAREA';
  if (event.key === 'Escape') {
    // The same key press would close the dialog it opens.
    event.preventDefault();
    quitLesson();
    return;
  }
  const question = session.queue[session.index];
  const optionIndex = Number(event.key) - 1;
  const modified = event.ctrlKey || event.metaKey || event.altKey;
  if (!modified && OPTION_STEP[event.key] && event.target.closest('.option')) {
    event.preventDefault();
    stepOption(event.target.closest('.option'), OPTION_STEP[event.key]);
    return;
  }
  if (!typing && !modified && question.type === 'choice' && session.phase === 'answer' && question.options[optionIndex]) {
    selectOption(optionIndex);
    root.querySelectorAll('.option')[optionIndex].focus();
    return;
  }
  if (event.key === 'Enter' && (!typing || event.ctrlKey || event.metaKey)) {
    const primary = root.querySelector('.lesson-footer .btn:not(.btn-ghost):not(:disabled)');
    if (!primary) return;
    event.preventDefault();
    primary.click();
  }
});

router.start();
window.matchMedia('(max-width: 520px)').addEventListener('change', () => fitDiagramText(root));
if (loaded.recovered) {
  confirmDialog({
    title: 'Não deu para ler o progresso salvo',
    body: `O app começou do zero neste aparelho. Os dados antigos foram guardados no navegador com a chave "${CORRUPT_KEY}"; se tiver um backup, importe-o em Perfil.`,
    confirmLabel: 'Entendi',
  });
}

// iOS Safari only applies :active (the pressed look) when the page has a touch listener.
document.addEventListener('touchstart', () => {}, { passive: true });

registerOffline();
