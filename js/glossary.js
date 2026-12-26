import { GLOSSARY_CORE } from './glossary-core.js';
import { TOPICS } from './questions/index.js';

export const GLOSSARY = Object.assign({}, GLOSSARY_CORE, ...TOPICS.map((topic) => topic.glossary));

// Keys are lowercase so links find them; on screen acronyms and names keep their usual writing.
const WRITTEN = { lora: 'LoRA', qlora: 'QLoRA', cot: 'CoT', moe: 'MoE', max_tokens: 'max_tokens', 'teste a/b': 'Teste A/B' };
const ACRONYMS = new Set(['ai', 'ann', 'api', 'bm25', 'dpo', 'ffn', 'gpu', 'json', 'kv', 'lgpd', 'llm', 'mcp', 'mrr', 'pii', 'qps', 'rag', 'rlhf', 'rpm', 'sft', 'sla', 'slo', 'sse', 'tpm', 'tpot', 'ttft', 'ttl', 'url', 'xml']);

export function termLabel(term) {
  if (WRITTEN[term]) return WRITTEN[term];
  const written = term.replace(/[\p{L}\p{N}]+/gu, (word) => WRITTEN[word] ?? (ACRONYMS.has(word) ? word.toUpperCase() : word));
  return written[0].toUpperCase() + written.slice(1);
}

export const glossaryEntries = () => Object.entries(GLOSSARY).sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
