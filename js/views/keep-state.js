// innerHTML redraws the whole screen. These helpers carry over what a redraw would lose:
// the width the progress bar slides from, and which control had the focus.
const FOCUS_KEYS = ['action', 'index', 'screen', 'topic', 'lesson', 'input'];
let lastBarWidth = null;
let lastBarClass = null;

// Start the new bar at the old width and let it fill to the new one on the next frame.
export function animateProgressBar(root) {
  const fill = root.querySelector('.lesson-bar span');
  if (!fill) {
    lastBarWidth = null;
    return;
  }
  // Study and lesson have a bar each: the lesson starts its own from zero.
  const barClass = fill.parentElement.className;
  if (barClass !== lastBarClass) lastBarWidth = null;
  lastBarClass = barClass;
  const target = fill.style.width;
  if (lastBarWidth !== null && lastBarWidth !== target) {
    fill.style.width = lastBarWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = target; }));
  }
  lastBarWidth = target;
}

// Identifies the focused control by its data attributes, so the same control can take focus
// again after innerHTML replaces it.
export function focusSelector(root) {
  const el = document.activeElement;
  if (!el || el === document.body || !root.contains(el)) return null;
  const parts = FOCUS_KEYS.filter((key) => el.dataset[key] !== undefined).map((key) => `[data-${key}="${el.dataset[key]}"]`);
  return parts.length ? parts.join('') : null;
}

// A locked control answers a press by shaking its head.
export function shake(element) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate({ transform: ['translateX(0)', 'translateX(-6px)', 'translateX(5px)', 'translateX(-3px)', 'translateX(0)'] }, { duration: 280, easing: 'ease-out' });
}
