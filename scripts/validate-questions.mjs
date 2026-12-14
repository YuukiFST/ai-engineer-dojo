// Checks the question bank shape: unique ids, required fields per type,
// valid answer index. Run: npm run check
import { ALL_QUESTIONS, TOPICS } from '../js/questions/index.js';

const errors = [];
const seenIds = new Set();
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every((line) => typeof line === 'string');

for (const question of ALL_QUESTIONS) {
  const where = `${question.topicId}/${question.id}`;
  if (seenIds.has(question.id)) errors.push(`${where}: id duplicado`);
  seenIds.add(question.id);
  if (!question.prompt) errors.push(`${where}: sem prompt`);
  if (question.type === 'open') {
    if (!isTextList(question.keyPoints) || question.keyPoints.length < 3) errors.push(`${where}: precisa de 3+ keyPoints`);
    if (!isTextList(question.answer)) errors.push(`${where}: sem answer`);
  } else if (question.type === 'choice') {
    if (!isTextList(question.options) || question.options.length < 2) errors.push(`${where}: precisa de 2+ options`);
    if (!Number.isInteger(question.correct) || !question.options?.[question.correct]) errors.push(`${where}: correct fora do intervalo`);
    if (!isTextList(question.explanation)) errors.push(`${where}: sem explanation`);
  } else {
    errors.push(`${where}: type desconhecido "${question.type}"`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const open = ALL_QUESTIONS.filter((q) => q.type === 'open').length;
console.log(`OK: ${ALL_QUESTIONS.length} perguntas (${open} abertas, ${ALL_QUESTIONS.length - open} múltipla escolha) em ${TOPICS.length} trilhas`);
