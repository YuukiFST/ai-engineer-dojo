import { escapeHtml } from '../rich-text.js';

// A native <dialog> with a title that names the action and buttons that name both outcomes.
// Lives outside #app, so a re-render behind it never removes it. Resolves true on confirm;
// Esc, the backdrop-less cancel and the cancel button resolve false.
// Without cancelLabel it is a notice with a single button.
export function confirmDialog({ title, body, confirmLabel, cancelLabel = null, danger = false }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'confirm-dialog';
  dialog.setAttribute('aria-labelledby', 'confirm-title');
  const cancel = cancelLabel ? `<button class="btn btn-secondary" value="cancel">${escapeHtml(cancelLabel)}</button>` : '';
  dialog.innerHTML = `
    <form method="dialog">
      <h2 id="confirm-title">${escapeHtml(title)}</h2>
      <p class="muted">${escapeHtml(body)}</p>
      <div class="button-row">${cancel}<button class="btn ${danger ? 'btn-bad' : 'btn-primary'}" value="confirm">${escapeHtml(confirmLabel)}</button></div>
    </form>`;
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'confirm');
      dialog.remove();
    });
    dialog.showModal();
    // The safe choice takes focus first, so Enter never runs the destructive one by accident.
    dialog.querySelector(cancelLabel ? '[value="cancel"]' : '[value="confirm"]').focus();
  });
}
