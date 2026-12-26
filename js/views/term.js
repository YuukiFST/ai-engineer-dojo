import { GLOSSARY, termLabel } from '../glossary.js';
import { escapeHtml } from '../rich-text.js';

const EDGE = 12;
const GAP = 8;
const MAX_DRIFT = 24;
// The word whose card is open, and the one that was open when the pointer went down.
let openWord = null;
let pressedWord = null;

export const hideTerm = () => document.querySelector('.term-card')?.hidePopover();

// The explanation of a glossary term, in a popover beside the word. It goes inside the open
// dialog when there is one, because everything outside a modal dialog is inert.
function showTerm(button) {
  hideTerm();
  const { term } = button.dataset;
  const card = document.createElement('div');
  card.className = 'term-card';
  card.popover = 'auto';
  card.setAttribute('role', 'note');
  card.innerHTML = `<b>${escapeHtml(termLabel(term))}</b><p>${escapeHtml(GLOSSARY[term])}</p>`;
  (button.closest('dialog') ?? document.body).append(card);
  card.showPopover({ source: button });
  openWord = button;
  const word = button.getBoundingClientRect();
  const box = card.getBoundingClientRect();
  const below = word.bottom + GAP + box.height <= window.innerHeight - EDGE;
  card.style.left = `${Math.max(EDGE, Math.min(word.left, document.documentElement.clientWidth - box.width - EDGE))}px`;
  card.style.top = `${below ? word.bottom + GAP : Math.max(EDGE, word.top - GAP - box.height)}px`;
  card.addEventListener('toggle', (event) => {
    if (event.newState !== 'closed') return;
    closing.abort();
    card.remove();
    if (openWord === button) openWord = null;
  });
  // The card stays put while the page moves under it, so it closes once the word has left.
  const closing = new AbortController();
  window.addEventListener('scroll', () => {
    if (Math.abs(button.getBoundingClientRect().top - word.top) > MAX_DRIFT) card.hidePopover();
  }, { capture: true, signal: closing.signal });
  window.addEventListener('resize', hideTerm, { signal: closing.signal });
}

// A second press on the same word closes its card.
function toggleTerm(button, wasOpen) {
  if (wasOpen) hideTerm();
  else showTerm(button);
}

export function listenForTerms() {
  document.addEventListener('pointerdown', () => { pressedWord = openWord; }, true);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.term');
    if (button) toggleTerm(button, button === pressedWord);
  });
  document.addEventListener('keydown', (event) => {
    if ((event.key !== 'Enter' && event.key !== ' ') || !event.target.matches('.term')) return;
    event.preventDefault();
    if (event.repeat) return;
    toggleTerm(event.target, event.target === openWord);
  });
}
