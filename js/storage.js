import { dayKey, MAX_BOX } from './srs.js';

export const STORAGE_KEY = 'dojo-ai-engineer:v1';
// Unreadable saved progress is copied here before the app starts over, so it is never lost silently.
export const CORRUPT_KEY = `${STORAGE_KEY}:corrupt`;
const NEXT_STEP = 'Escolha o arquivo .json criado pelo botão Exportar deste app.';
export const DAILY_GOAL_OPTIONS = [20, 50, 100, 150];

export function defaultProgress() {
  return {
    version: 1,
    cards: {},
    lessons: {},
    study: {},
    stats: { xp: 0, streak: { count: 0, lastDay: null, best: 0 }, daily: { day: null, xp: 0 } },
    settings: { dailyGoal: 50, sound: true },
  };
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// A real calendar day as "AAAA-MM-DD": every due date and streak is computed from these keys.
function isDayKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return dayKey(new Date(`${value}T00:00:00`)) === value;
}

const countOf = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
const dayOrNull = (value) => (isDayKey(value) ? value : null);

function isValidCard(card) {
  return isObject(card) && Number.isInteger(card.box) && card.box >= 0 && card.box <= MAX_BOX && isDayKey(card.due);
}

function parseCard({ box, due, reviews, lapses }) {
  return { box, due, reviews: countOf(reviews), lapses: countOf(lapses) };
}

function parseStats(raw) {
  const streak = isObject(raw.streak) ? raw.streak : {};
  const daily = isObject(raw.daily) ? raw.daily : {};
  return {
    xp: countOf(raw.xp),
    streak: { count: countOf(streak.count), lastDay: dayOrNull(streak.lastDay), best: countOf(streak.best) },
    daily: { day: dayOrNull(daily.day), xp: countOf(daily.xp) },
  };
}

function parseSettings(raw, defaults) {
  if (!isObject(raw)) return defaults;
  return {
    dailyGoal: DAILY_GOAL_OPTIONS.includes(raw.dailyGoal) ? raw.dailyGoal : defaults.dailyGoal,
    sound: typeof raw.sound === 'boolean' ? raw.sound : defaults.sound,
  };
}

// Parses untrusted JSON (localStorage or an imported backup) into a progress object.
export function parseProgress(json) {
  let raw;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error(`o arquivo não é um backup deste app. ${NEXT_STEP}`);
  }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.cards) || !isObject(raw.stats)) {
    throw new Error(`o arquivo não tem o formato de progresso deste app. ${NEXT_STEP}`);
  }
  const cards = Object.entries(raw.cards).filter(([, card]) => isValidCard(card)).map(([id, card]) => [id, parseCard(card)]);
  return {
    version: 1,
    cards: Object.fromEntries(cards),
    lessons: isObject(raw.lessons) ? raw.lessons : {},
    study: isObject(raw.study) ? raw.study : {},
    stats: parseStats(raw.stats),
    settings: parseSettings(raw.settings, defaultProgress().settings),
  };
}

// Returns { progress, recovered }: recovered is true when saved data was unreadable and was
// moved to CORRUPT_KEY, so the caller can tell the user once.
export function loadProgress(storage) {
  const json = storage.getItem(STORAGE_KEY);
  if (!json) return { progress: defaultProgress(), recovered: false };
  try {
    return { progress: parseProgress(json), recovered: false };
  } catch {
    storage.setItem(CORRUPT_KEY, json);
    return { progress: defaultProgress(), recovered: true };
  }
}

export const hasProgress = ({ stats, lessons, cards, study }) =>
  stats.xp > 0 || [lessons, cards, study].some((saved) => Object.keys(saved).length > 0);

// Returns false when the browser refuses the write (storage full or blocked), so the caller can
// tell the user; the session goes on in memory.
export function saveProgress(storage, progress) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

// Reading window.localStorage throws when the user blocks site data. The stand-in starts empty
// and refuses writes, so saveProgress reports the problem.
export function openStorage() {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => { throw new Error('localStorage bloqueado'); } };
  }
}
