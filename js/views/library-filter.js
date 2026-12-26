const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// Typed text in the guide search hides the questions that do not match (accents ignored).
export function filterLibrary(root, query) {
  const needle = normalize(query.trim());
  let shown = 0;
  for (const item of root.querySelectorAll('.library-item')) {
    const match = !needle || normalize(item.querySelector('summary').textContent).includes(needle);
    item.hidden = !match;
    if (match) shown += 1;
  }
  const empty = root.querySelector('.library-empty');
  empty.hidden = shown > 0;
  empty.textContent = `Nenhuma pergunta com “${query.trim()}”.`;
}
