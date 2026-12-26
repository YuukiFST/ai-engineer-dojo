import { bars } from '../figures.js';

// Anthropic price multipliers over the normal input price, and its smallest cacheable prefix.
// https://platform.claude.com/docs/en/build-with-claude/prompt-caching
const READ = 0.1;
const WRITE = { '5min': 1.25, '1h': 2 };
const MIN_PREFIX = 512;
// New text in every call (question plus the data that came with it): never repeated, always full price.
const NEW_TOKENS = 500;

const oneDecimal = (value) => value.toFixed(1).replace('.', ',');
const decimal = (value) => String(value).replace('.', ',');
const count = (value) => Math.round(value).toLocaleString('pt-BR');

export const contaDoCache = {
  title: 'Quando guardar o começo do prompt compensa?',
  controls: [
    { id: 'repeated', kind: 'slider', label: 'Parte que se repete (tokens)', min: 500, max: 20000, step: 500, value: 10000, format: count },
    { id: 'calls', kind: 'slider', label: 'Chamadas seguidas', min: 1, max: 20, step: 1, value: 1 },
    { id: 'ttl', kind: 'choice', label: 'Guardar por', value: '5min', options: [{ value: '5min', label: '5 minutos' }, { value: '1h', label: '1 hora' }] },
  ],
  draw({ repeated, calls, ttl }) {
    const cached = repeated >= MIN_PREFIX;
    const write = WRITE[ttl];
    const without = calls * (repeated + NEW_TOKENS);
    const withCache = cached ? repeated * (write + READ * (calls - 1)) + calls * NEW_TOKENS : without;
    const reads = calls === 1 ? '' : ` Da 2ª em diante: lê a <b>${decimal(READ)}×</b>.`;
    const html = `<p>${cached ? `1ª chamada: grava a <b>${decimal(write)}×</b> o preço normal.${reads}` : 'Nada foi guardado: todas as chamadas pagam o preço normal.'}</p>
      ${bars({
    max: Math.max(without, withCache),
    items: [
      { label: 'Sem cache', value: without, display: count(without), tone: 'neutral' },
      { label: 'Com cache', value: withCache, display: count(withCache), tone: withCache < without ? 'good' : 'warn' },
    ],
  })}`;

    if (!cached) return { html, reading: `Curto demais: abaixo de **${MIN_PREFIX} tokens** o cache não é criado, e nenhum erro avisa. Em alguns modelos o mínimo é maior.` };
    const change = Math.abs(1 - withCache / without) * 100;
    if (withCache > without) {
      const enough = ttl === '1h' ? 'Com 1 hora, são precisas **3 chamadas** para compensar.' : 'Basta **mais uma chamada** para compensar.';
      return { html, reading: `Você paga **${oneDecimal(change)}% a mais**: gravou e ainda não reaproveitou o bastante. ${enough}` };
    }
    return { html, reading: `Você paga **${oneDecimal(change)}% a menos**. A gravação cara aconteceu uma vez; as outras chamadas só leram.` };
  },
};
