// Screens and URLs. Each history entry stores the chain of hashes above it (`stack`), so going
// "up" pops back to an existing entry instead of piling up duplicates: on a phone the back
// gesture always leaves the app after the path, never after a tour of old lessons.
const LEVEL = { path: 0, review: 1, profile: 1, library: 2, glossary: 2, study: 2, lesson: 2 };
const HOME = '#/';

export function hashFor(screen) {
  switch (screen.name) {
    case 'review': return '#/revisar';
    case 'profile': return '#/perfil';
    case 'glossary': return '#/glossario';
    case 'library': return `#/guia/${screen.topicId}`;
    case 'study': return `#/estudar/${screen.topicId}/${screen.cardIndex + 1}`;
    case 'lesson': return screen.lessonId ? `#/licao/${screen.lessonId}` : '#/revisar/treino';
    default: return HOME;
  }
}

// The screen a URL asks for. Unknown ids fall back to the path; a review round lives only in
// memory, so its URL opens the review screen.
export function screenFor(hash, units) {
  const [name, id, card] = hash.replace(/^#\/?/, '').split('/');
  const unit = units.find((candidate) => candidate.topic.id === id);
  if (name === 'revisar') return { name: 'review' };
  if (name === 'glossario') return { name: 'glossary' };
  if (name === 'perfil') return { name: 'profile' };
  if (name === 'guia' && unit) return { name: 'library', topicId: id, from: 'path' };
  if (name === 'estudar' && unit) {
    const cardIndex = Math.min(Math.max(1, Number.parseInt(card, 10) || 1), unit.topic.study.length) - 1;
    return { name: 'study', topicId: id, cardIndex };
  }
  if (name === 'licao') return { name: 'lesson', lessonId: id };
  return { name: 'path' };
}

// show(screen, { returning }) draws a screen; returning is true when the user came back to it.
// interceptBack() may veto the browser's back button by returning true.
export function createRouter({ units, show, interceptBack }) {
  let level = 0;
  let entry = null;
  let pending = null;

  function write(method, hash, stack) {
    entry = { hash, stack };
    window.history[method]({ stack }, '', hash);
  }

  function arrive(screen, options) {
    level = LEVEL[screen.name] ?? level;
    show(screen, options);
  }

  function open(screen) {
    if (pending) return;
    const hash = hashFor(screen);
    const { stack } = entry;
    const last = stack.length - 1;
    const index = stack.lastIndexOf(hash);
    if (index >= 0 && index < last) {
      pending = { screen };
      window.history.go(index - last);
      return;
    }
    if (index < 0 && LEVEL[screen.name] > level) write('pushState', hash, [...stack, hash]);
    else if (index < 0) write('replaceState', hash, [...stack.slice(0, -1), hash]);
    arrive(screen);
  }

  // Leaves the current entry for the one that opened it, showing `screen` there when given
  // (a result has no URL of its own) or that entry's own screen.
  function close(screen = null) {
    if (pending) return;
    if (entry.stack.length > 1) {
      pending = { screen };
      window.history.back();
      return;
    }
    write('replaceState', HOME, [HOME]);
    arrive(screen ?? { name: 'path' });
  }

  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    const expected = pending;
    pending = null;
    if (!expected && interceptBack()) {
      window.history.pushState({ stack: entry.stack }, '', entry.hash);
      return;
    }
    const hash = window.location.hash || HOME;
    entry = { hash, stack: window.history.state?.stack ?? [hash] };
    if (expected?.screen) arrive(expected.screen);
    else arrive(screenFor(hash, units), { returning: true });
  });

  function start() {
    const screen = screenFor(window.location.hash, units);
    const hash = hashFor(screen);
    write('replaceState', hash, window.history.state?.stack ?? [hash]);
    arrive(screen);
  }

  return { open, close, start };
}
