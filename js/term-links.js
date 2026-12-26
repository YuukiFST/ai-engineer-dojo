import { GLOSSARY } from './glossary.js';

// Everyday words that are also glossary terms: linking them in every answer would underline half the text.
const EVERYDAY = new Set(['contexto', 'época', 'gabarito', 'índice', 'modelo', 'precisão', 'produção', 'rank', 'rótulo', 'tool', 'treino']);
const FENCE = '```';
const terms = Object.keys(GLOSSARY).filter((term) => !EVERYDAY.has(term)).sort((a, b) => b.length - a.length);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A term as a whole word, singular or plural. Code spans and ready-made links are matched first and left alone.
const FINDER = new RegExp(`\`[^\`]*\`|\\[\\[[^\\]]*\\]\\]|(?<![\\p{L}\\p{N}_-])(${terms.map(escapeRegExp).join('|')})(s?)(?![\\p{L}\\p{N}_-])`, 'giu');

// Turns the first mention of each glossary term into a [[link]], so the question bank stays plain text.
export function linkTerms(lines) {
  const linked = new Set();
  let inFence = false;
  return [lines].flat().map((line) => {
    if (line.startsWith(FENCE)) inFence = !inFence;
    if (inFence) return line;
    return line.replace(FINDER, (found, term, plural) => {
      const key = term?.toLowerCase();
      if (!key || linked.has(key)) return found;
      linked.add(key);
      return `[[${key}|${term}${plural}]]`;
    });
  });
}
