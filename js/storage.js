export const STORAGE_KEY = 'dojo-ai-engineer:v1';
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
  const raw = JSON.parse(json);
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.cards) || !isObject(raw.stats)) {
    throw new Error('Arquivo de progresso inválido ou de outra versão.');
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

export function loadProgress(storage) {
  const json = storage.getItem(STORAGE_KEY);
  if (!json) return defaultProgress();
  try {
    return parseProgress(json);
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(storage, progress) {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress));
}
