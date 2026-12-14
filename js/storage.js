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

function isValidCard(card) {
  return isObject(card) && Number.isInteger(card.box) && typeof card.due === 'string';
}

// Parses untrusted JSON (localStorage or an imported backup) into a progress object.
export function parseProgress(json) {
  let raw;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error(`o arquivo não é um JSON de progresso. ${NEXT_STEP}`);
  }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.cards) || !isObject(raw.stats)) {
    throw new Error(`o arquivo não tem o formato de progresso deste app. ${NEXT_STEP}`);
  }
  const base = defaultProgress();
  const cards = Object.fromEntries(Object.entries(raw.cards).filter(([, card]) => isValidCard(card)));
  return {
    version: 1,
    cards,
    lessons: isObject(raw.lessons) ? raw.lessons : {},
    study: isObject(raw.study) ? raw.study : {},
    stats: {
      xp: Number(raw.stats.xp) || 0,
      streak: { ...base.stats.streak, ...(isObject(raw.stats.streak) ? raw.stats.streak : {}) },
      daily: { ...base.stats.daily, ...(isObject(raw.stats.daily) ? raw.stats.daily : {}) },
    },
    settings: { ...base.settings, ...(isObject(raw.settings) ? raw.settings : {}) },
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

export function saveProgress(storage, progress) {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress));
}
