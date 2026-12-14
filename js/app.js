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
import { defaultProgress, loadProgress, parseProgress, saveProgress } from './storage.js';
import { lessonView } from './views/lesson.js';
import { pathView } from './views/path.js';
import { studyView } from './views/study.js';
import { failView, finishView, libraryView, profileView, reviewView } from './views/screens.js';
import { appShell } from './views/ui.js';

const HEARTS_PER_LESSON = 5;
const topicsById = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));
const units = buildUnits(TOPICS);
const root = document.getElementById('app');
const storage = window.localStorage;
const today = () => dayKey(new Date());

let progress = loadProgress(storage);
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
  library: () => libraryView({ unit: unitById(screen.topicId), progress }),
  profile: () => profileView({ progress, today: today(), totalQuestions: ALL_QUESTIONS.length, allQuestions: ALL_QUESTIONS }),
};

const FULL_SCREENS = {
  lesson: () => lessonView({ session, topicsById }),
  finish: () => finishView({ summary: screen.summary, progress, today: today() }),
  fail: () => failView(),
  study: () => studyView({ unit: unitById(screen.topicId), cardIndex: screen.cardIndex }),
};

function render({ keepScroll = false } = {}) {
  if (FULL_SCREENS[screen.name]) {
    root.innerHTML = FULL_SCREENS[screen.name]();
  } else {
    const dueCount = dueQuestions(ALL_QUESTIONS, progress.cards, today()).length;
    const activeScreen = screen.name === 'library' ? 'path' : screen.name;
    root.innerHTML = appShell({ progress, today: today(), activeScreen, dueCount, content: SHELL_SCREENS[screen.name]() });
  }
  if (!keepScroll) window.scrollTo(0, 0);
}

function go(nextScreen) {
  screen = nextScreen;
  render();
  if (nextScreen.name === 'path') root.querySelector('.node.next')?.scrollIntoView({ block: 'center' });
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

async function importProgress(file) {
  try {
    const imported = parseProgress(await file.text());
    if (!window.confirm('Substituir o progresso deste aparelho pelo arquivo importado?')) return;
    progress = imported;
    persist();
    go({ name: 'path' });
  } catch (error) {
    window.alert(`Não foi possível importar: ${error.message}`);
  }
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

function quitLesson() {
  if (window.confirm('Sair da lição? As respostas já dadas ficam salvas, mas o XP desta lição não.')) go({ name: 'path' });
}

const actions = {
  nav: (el) => go({ name: el.dataset.screen }),
  'go-path': () => go({ name: 'path' }),
  'open-library': (el) => go({ name: 'library', topicId: el.dataset.topic }),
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
  'select-option': (el) => {
    session.selectedOption = Number(el.dataset.index);
    render({ keepScroll: true });
  },
  'toggle-point': (el) => {
    const index = Number(el.dataset.index);
    const { checkedPoints } = session;
    session.checkedPoints = checkedPoints.includes(index) ? checkedPoints.filter((i) => i !== index) : [...checkedPoints, index];
    render({ keepScroll: true });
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
  reset: () => {
    if (!window.confirm('Apagar todo o progresso deste aparelho? Não dá para desfazer.')) return;
    progress = defaultProgress();
    persist();
    go({ name: 'path' });
  },
};

root.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target || target.tagName === 'SELECT' || target.tagName === 'INPUT' || target.disabled) return;
  actions[target.dataset.action]?.(target);
});

root.addEventListener('input', (event) => {
  if (event.target.dataset.input === 'draft') session.draft = event.target.value;
});

root.addEventListener('change', (event) => {
  const { action } = event.target.dataset;
  if (action === 'set-goal') progress.settings.dailyGoal = Number(event.target.value);
  if (action === 'toggle-sound') progress.settings.sound = event.target.checked;
  if (action === 'set-goal' || action === 'toggle-sound') {
    persist();
    render({ keepScroll: true });
  }
  if (action === 'import' && event.target.files[0]) importProgress(event.target.files[0]);
});

// Lesson shortcuts: 1-9 pick an option, Enter runs the footer's main button, Esc leaves.
document.addEventListener('keydown', (event) => {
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
    session.selectedOption = optionIndex;
    render({ keepScroll: true });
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

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}
