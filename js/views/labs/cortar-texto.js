import { compare } from '../figures.js';

const WORDS = 'Loja Aurora: trocas e devoluções. Compras feitas pela internet podem ser devolvidas em até 7 dias após a entrega. O produto deve estar sem uso e na embalagem original. O frete da devolução é pago pela loja.'.split(' ');
const ANSWER = 'devolvidas em até 7 dias após a entrega.'.split(' ');
const ANSWER_START = WORDS.indexOf(ANSWER[0]);
const ANSWER_END = ANSWER_START + ANSWER.length;

const inWords = (value) => `${value} palavras`;

// Each chunk starts `size - overlap` words after the previous one, as fixed-size chunkers do.
function cut(size, overlap) {
  const chunks = [];
  for (let start = 0; ; start += size - overlap) {
    const end = Math.min(start + size, WORDS.length);
    const answerFrom = Math.max(start, ANSWER_START);
    const answerTo = Math.min(end, ANSWER_END);
    chunks.push({ start, end, answerFrom, answerTo, answerWords: Math.max(0, answerTo - answerFrom) });
    if (end === WORDS.length) return chunks;
  }
}

const hasWholeAnswer = (chunk) => chunk.answerWords === ANSWER.length;

function chunkText({ start, end, answerFrom, answerTo, answerWords }) {
  if (!answerWords) return WORDS.slice(start, end).join(' ');
  const answer = `**${WORDS.slice(answerFrom, answerTo).join(' ')}**`;
  return [...WORDS.slice(start, answerFrom), answer, ...WORDS.slice(answerTo, end)].join(' ');
}

function column(chunk, i, overlap) {
  const name = `Pedaço ${i + 1}`;
  const lines = [chunkText(chunk)];
  if (i > 0 && overlap > 0) lines.push(`*Repete as ${overlap} últimas palavras do anterior.*`);
  if (hasWholeAnswer(chunk)) return { title: `${name}: resposta inteira`, tone: 'good', lines };
  if (chunk.answerWords) return { title: `${name}: só parte da resposta`, tone: 'bad', lines };
  return { title: name, tone: 'neutral', lines };
}

function readingFor(chunks, size, overlap) {
  const whole = chunks.find(hasWholeAnswer);
  const stored = chunks.reduce((sum, chunk) => sum + chunk.end - chunk.start, 0);
  const cost = overlap > 0 && chunks.length > 1 ? ` Preço da repetição: você guarda ${stored} palavras em vez de ${WORDS.length}.` : '';
  if (!whole) return `A resposta **ficou partida**. Nenhum pedaço traz sozinho a regra completa: o que pode ser feito, em quantos dias e a partir de quando.${cost}`;
  if (chunks.length === 1) return 'O texto inteiro virou um pedaço só. Nada se parte, mas a busca não consegue separar prazo, embalagem e frete.';
  if (overlap > 0 && !cut(size, 0).some(hasWholeAnswer)) return `A sobreposição **salvou a resposta**: sem ela, este tamanho cortaria o prazo no meio.${cost}`;
  const extra = whole.end - whole.start - ANSWER.length;
  return `A resposta está inteira no pedaço ${chunks.indexOf(whole) + 1}, junto com ${extra} palavras que não fazem parte dela.${cost}`;
}

export const cortarTexto = {
  title: 'Corte o texto sem partir a resposta',
  controls: [
    { id: 'size', kind: 'slider', label: 'Tamanho do pedaço', min: 12, max: 38, step: 2, value: 14, format: inWords },
    { id: 'overlap', kind: 'slider', label: 'Sobreposição', min: 0, max: 8, step: 2, value: 0, format: inWords },
  ],
  draw({ size, overlap }) {
    const chunks = cut(size, overlap);
    const html = `<p class="lab-sentence">Pergunta: <b>até quando posso devolver?</b></p>
      ${compare({ columns: chunks.map((chunk, i) => column(chunk, i, overlap)) })}`;
    return { html, reading: readingFor(chunks, size, overlap) };
  },
};
