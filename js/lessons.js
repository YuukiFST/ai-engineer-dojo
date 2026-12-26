export const QUESTIONS_PER_LESSON = 4;
export const UNIT_ACCENTS = ['#7d8cff', '#2f81f7', '#3fb950', '#a371f7', '#f0883e', '#db61a2', '#39c5cf', '#e3b341'];

// Each topic becomes a unit; its questions are cut into short lessons that
// unlock one after another along the path.
export function buildUnits(topics) {
  return topics.map((topic, unitIndex) => {
    const questions = topic.questions.map((question) => ({ ...question, topicId: topic.id }));
    const lessons = [];
    for (let start = 0; start < questions.length; start += QUESTIONS_PER_LESSON) {
      const index = lessons.length;
      lessons.push({ id: `${topic.id}-${index + 1}`, title: topic.lessonTitles[index] ?? '', unitIndex, index, questions: questions.slice(start, start + QUESTIONS_PER_LESSON) });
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

// The lesson highlighted with the "start" bubble: the first unfinished one. The unit for complete
// beginners is skipped once the learner has read, answered or finished anything in another unit.
export function nextLessonId(units, { lessons: completedLessons, study, cards }) {
  const started = units.some(({ topic, lessons }) => !topic.isIntro
    && (study[topic.id] || lessons.some((lesson) => completedLessons[lesson.id]) || topic.questions.some((question) => cards[question.id])));
  for (const unit of units) {
    if (started && unit.topic.isIntro) continue;
    const lesson = unit.lessons.find((candidate) => !completedLessons[candidate.id]);
    if (lesson) return lesson.id;
  }
  return null;
}
