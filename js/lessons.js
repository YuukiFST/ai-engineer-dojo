export const QUESTIONS_PER_LESSON = 4;
export const UNIT_ACCENTS = ['#2f81f7', '#3fb950', '#a371f7', '#f0883e', '#db61a2', '#39c5cf', '#e3b341', '#7d8cff'];

// Each topic becomes a unit; its questions are cut into short lessons that
// unlock one after another along the path.
export function buildUnits(topics) {
  return topics.map((topic, unitIndex) => {
    const questions = topic.questions.map((question) => ({ ...question, topicId: topic.id }));
    const lessons = [];
    for (let start = 0; start < questions.length; start += QUESTIONS_PER_LESSON) {
      const index = lessons.length;
      lessons.push({ id: `${topic.id}-${index + 1}`, unitIndex, index, questions: questions.slice(start, start + QUESTIONS_PER_LESSON) });
    }
    return { topic, accent: UNIT_ACCENTS[unitIndex % UNIT_ACCENTS.length], lessons };
  });
}

export function lessonStates(unit, completedLessons) {
  let currentFound = false;
  return unit.lessons.map((lesson) => {
    if (completedLessons[lesson.id]) return 'done';
    if (currentFound) return 'locked';
    currentFound = true;
    return 'current';
  });
}

export function findLesson(units, lessonId) {
  for (const unit of units) {
    const lesson = unit.lessons.find((candidate) => candidate.id === lessonId);
    if (lesson) return { unit, lesson };
  }
  return null;
}

// The lesson highlighted with the "start" bubble: the first unfinished one.
export function nextLessonId(units, completedLessons) {
  for (const unit of units) {
    const lesson = unit.lessons.find((candidate) => !completedLessons[candidate.id]);
    if (lesson) return lesson.id;
  }
  return null;
}
