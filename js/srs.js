// Leitner-style spaced repetition: a card climbs one box per correct answer;
// the box sets how many days until it is due again.
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 16, 35];
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;
export const MASTERED_BOX = 3;
export const REVIEW_SIZE = 8;
export const XP_BY_OUTCOME = { good: 10, partial: 5, bad: 1 };
export const LESSON_BONUS_XP = 5;

const GOOD_COVERAGE = 0.75;
const PARTIAL_COVERAGE = 0.4;

export function dayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(key, days) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function outcomeFromCoverage(checkedCount, totalCount) {
  const coverage = totalCount === 0 ? 0 : checkedCount / totalCount;
  if (coverage >= GOOD_COVERAGE) return 'good';
  if (coverage >= PARTIAL_COVERAGE) return 'partial';
  return 'bad';
}

// A right answer only climbs a box when the card was due: repeating a lesson on the same day
// proves short-term memory, so it must not push the next review weeks away.
export function gradeCard(card, outcome, today) {
  if (outcome === 'good' && card && card.due > today) return { ...card, reviews: card.reviews + 1 };
  const previousBox = card?.box ?? 0;
  let box = 1;
  if (outcome === 'good') box = Math.min(MAX_BOX, previousBox + 1);
  if (outcome === 'partial') box = Math.max(1, previousBox);
  const intervalDays = outcome === 'good' ? BOX_INTERVAL_DAYS[box] : 1;
  return {
    box,
    due: addDays(today, intervalDays),
    reviews: (card?.reviews ?? 0) + 1,
    lapses: (card?.lapses ?? 0) + (outcome === 'bad' ? 1 : 0),
  };
}

function byDueDate(cards) {
  return (a, b) => cards[a.id].due.localeCompare(cards[b.id].due);
}

export function dueQuestions(questions, cards, today) {
  return questions.filter((q) => cards[q.id] && cards[q.id].due <= today).sort(byDueDate(cards));
}

// Questions already answered at least once, lowest box first. Unseen ones stay out: they belong
// to the path, where the study cards come before them.
export function weakestQuestions(questions, cards) {
  return questions
    .filter((q) => cards[q.id])
    .sort((a, b) => cards[a.id].box - cards[b.id].box || byDueDate(cards)(a, b));
}

export function masteredCount(questions, cards) {
  return questions.filter((q) => (cards[q.id]?.box ?? 0) >= MASTERED_BOX).length;
}

export function currentStreak(stats, today) {
  const { count, lastDay } = stats.streak;
  if (lastDay === today || addDays(lastDay ?? '1970-01-01', 1) === today) return count;
  return 0;
}

export function dailyXp(stats, today) {
  return stats.daily.day === today ? stats.daily.xp : 0;
}

export function applyLessonResult(stats, earnedXp, today) {
  const { count, lastDay } = stats.streak;
  let streakCount = 1;
  if (lastDay === today) streakCount = count;
  else if (lastDay && addDays(lastDay, 1) === today) streakCount = count + 1;
  return {
    ...stats,
    xp: stats.xp + earnedXp,
    daily: { day: today, xp: dailyXp(stats, today) + earnedXp },
    streak: { count: streakCount, lastDay: today, best: Math.max(stats.streak.best ?? 0, streakCount) },
  };
}

// Returns a copy of a multiple-choice question with its options in random
// order, so the right answer is not memorised by position.
export function shuffleOptions(question, random) {
  if (question.type !== 'choice') return question;
  const order = question.options.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...question, options: order.map((index) => question.options[index]), correct: order.indexOf(question.correct) };
}
