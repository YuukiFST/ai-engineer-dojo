const VISIBLE_MS = 4000;
const WARNING_VISIBLE_MS = 10000;
let region = null;
let hideTimer = 0;
let staysOnNavigation = false;

function clear() {
  region.textContent = '';
  staysOnNavigation = false;
}

// One short status line. It lives outside #app, so a re-render never removes it, and the same
// element is reused: a new message replaces the old one and restarts the timer.
// A warning is about the app, not the screen: it stays when the screen changes.
export function showToast(message, { warning = false } = {}) {
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast';
    region.setAttribute('role', 'status');
    document.body.append(region);
  }
  clearTimeout(hideTimer);
  region.textContent = message;
  staysOnNavigation = warning;
  hideTimer = setTimeout(clear, warning ? WARNING_VISIBLE_MS : VISIBLE_MS);
}

export function dismissScreenToast() {
  if (!region || staysOnNavigation) return;
  clearTimeout(hideTimer);
  clear();
}
