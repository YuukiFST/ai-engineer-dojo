const VISIBLE_MS = 4000;
const WARNING_VISIBLE_MS = 10000;
let region = null;
let hideTimer = 0;
let visibleMs = VISIBLE_MS;
let staysOnNavigation = false;

function clear() {
  region.textContent = '';
  staysOnNavigation = false;
}

async function fadeOut() {
  const toast = region.firstChild;
  if (!toast) return;
  await toast.animate({ opacity: 0 }, { duration: 140, easing: 'ease-out' }).finished;
  if (region.firstChild === toast) clear();
}

const stopTimer = () => clearTimeout(hideTimer);

function restartTimer() {
  stopTimer();
  if (region.textContent) hideTimer = setTimeout(fadeOut, visibleMs);
}

// The live region exists, empty, from the start: a screen reader only announces what changes in
// a region it already knows. The time stops while the message is under the pointer or the tab hidden.
export function mountToast() {
  region = document.createElement('div');
  region.className = 'toast-region';
  region.setAttribute('role', 'status');
  document.body.append(region);
  region.addEventListener('pointerenter', stopTimer);
  region.addEventListener('pointerleave', restartTimer);
  document.addEventListener('visibilitychange', () => (document.hidden ? stopTimer() : restartTimer()));
}

// One short status line, outside #app so a re-render never removes it. A new message replaces
// the old one. A warning is about the app, not the screen: it stays when the screen changes.
export function showToast(message, { warning = false } = {}) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  region.replaceChildren(toast);
  staysOnNavigation = warning;
  visibleMs = warning ? WARNING_VISIBLE_MS : VISIBLE_MS;
  restartTimer();
}

export function dismissScreenToast() {
  if (staysOnNavigation) return;
  stopTimer();
  clear();
}
