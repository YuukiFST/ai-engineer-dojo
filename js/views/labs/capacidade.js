import { bars, grid } from '../figures.js';

const OUTPUT_TOKENS = 300;
const SECONDS_PER_DAY = 86400;
const PEAK_FACTOR = 4;
const DAYS_PER_MONTH = 30;
// Illustrative prices, in dollars per million tokens.
const INPUT_PRICE = 1;
const OUTPUT_PRICE = 5;
const MILLION = 1e6;

const round = (value, digits) => value.toLocaleString('pt-BR', { maximumFractionDigits: digits });
const compact = (value) => {
  if (value >= 1e9) return `${round(value / 1e9, 1)} bilhões`;
  if (value >= MILLION) return `${round(value / MILLION, 1)} ${value < 1.95 * MILLION ? 'milhão' : 'milhões'}`;
  if (value >= 1000) return `${round(value / 1000, 0)} mil`;
  return round(value, 0);
};
const perSecond = (value) => round(value, value < 1 ? 2 : 1);
const dollars = (value) => `US$ ${round(value, 0)}`;

export const capacidade = {
  title: 'Mude o uso e veja o tamanho do sistema e da conta',
  controls: [
    { id: 'users', kind: 'slider', label: 'Usuários por dia', min: 5000, max: 200000, step: 5000, value: 100000, format: compact },
    { id: 'questions', kind: 'slider', label: 'Perguntas por usuário', min: 1, max: 10, step: 1, value: 3 },
    { id: 'input', kind: 'slider', label: 'Tokens lidos por pergunta', min: 500, max: 8000, step: 500, value: 4000, format: (value) => round(value, 0) },
  ],
  draw({ users, questions, input }) {
    const requests = users * questions;
    const average = requests / SECONDS_PER_DAY;
    const peak = average * PEAK_FACTOR;
    const tokensPerMinute = peak * 60 * (input + OUTPUT_TOKENS);
    const reading = (requests * input * INPUT_PRICE * DAYS_PER_MONTH) / MILLION;
    const writing = (requests * OUTPUT_TOKENS * OUTPUT_PRICE * DAYS_PER_MONTH) / MILLION;
    const total = reading + writing;
    const readingShare = reading / total;
    const html = `${grid({
      corner: 'Conta',
      columns: ['Resultado'],
      rows: [
        { label: 'Pedidos por dia', cells: [compact(requests)] },
        { label: 'Pedidos por segundo, na média', cells: [perSecond(average)] },
        { label: `No pico (${PEAK_FACTOR}× a média)`, cells: [{ text: perSecond(peak), tone: 'warn' }] },
        { label: 'Tokens por minuto no pico', cells: [{ text: compact(tokensPerMinute), tone: 'warn' }] },
        { label: 'Custo por mês', cells: [{ text: dollars(total), tone: 'accent' }] },
      ],
    })}
      ${bars({
    max: total,
    items: [
      { label: 'Custo de ler', value: reading, display: dollars(reading) },
      { label: 'Custo de escrever', value: writing, display: dollars(writing), tone: 'primary' },
    ],
  })}`;
    const share = Math.round(readingShare * 100);
    let meaning = `Ler e escrever pesam parecido: a leitura é ${share}% da conta. Vale encurtar os dois lados.`;
    if (readingShare >= 0.6) meaning = `**${share}% da conta é leitura.** Para gastar menos, envie menos texto por pergunta.`;
    if (readingShare <= 0.4) meaning = `**${100 - share}% da conta é escrita.** Para gastar menos, peça respostas mais curtas.`;
    return { html, reading: `${meaning} Antes de lançar, confira se o seu limite no provedor comporta o pico de tokens por minuto.` };
  },
};
