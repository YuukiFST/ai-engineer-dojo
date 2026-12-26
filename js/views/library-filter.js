const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// Typed text in a search field hides the items that do not match (accents ignored).
export function filterLibrary(root, query) {
  const needle = normalize(query.trim());
  let shown = 0;
  for (const item of root.querySelectorAll('.library-item')) {
    const match = !needle || normalize((item.matches('[data-searchable]') ? item : item.querySelector('[data-searchable]')).textContent).includes(needle);
    item.hidden = !match;
    if (match) shown += 1;
  }
  const total = root.querySelectorAll('.library-item').length;
  const found = shown > 0 ? `${shown} de ${total}` : `Nada encontrado com “${query.trim()}”. Tente uma palavra mais curta.`;
  root.querySelector('.library-status').textContent = needle ? found : '';
  root.querySelector('.library-clear').hidden = !needle || shown > 0;
}

export function clearSearch(root) {
  const field = root.querySelector('.library-search');
  field.value = '';
  filterLibrary(root, '');
  field.focus();
}
