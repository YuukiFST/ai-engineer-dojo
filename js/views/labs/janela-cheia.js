import { stack } from '../figures.js';

const CAPACITY = 8000;
const INSTRUCTIONS = 1000;
const ANSWER_ROOM = 1000;
const MESSAGE = 300;
const SUMMARY = 600;
// Trimming waits until the conversation is long, then goes back to a short tail.
const TRIM_ABOVE = 18;
const KEEP_LAST = 6;

const tokens = (value) => `${value.toLocaleString('pt-BR')} tokens`;

function trimmedCount(count) {
  let live = 0;
  let removed = 0;
  for (let i = 0; i < count; i += 1) {
    live += 1;
    if (live > TRIM_ABOVE) {
      removed += live - KEEP_LAST;
      live = KEEP_LAST;
    }
  }
  return removed;
}

function readingFor({ strategy, removed, overflow, used }) {
  if (overflow > 0 && overflow <= ANSWER_ROOM) return `A conversa invadiu ${tokens(overflow)} da reserva. **A resposta pode sair cortada.** Escolha cortar ou resumir.`;
  if (overflow > 0) return `Passou do limite em ${tokens(overflow)}. **O pedido falha.** Escolha cortar ou resumir.`;
  if (removed === 0) {
    const share = Math.round((used / CAPACITY) * 100);
    return `Tudo cabe: ${share}% da janela em uso ou reservada. ${strategy === 'nada' ? 'Continue a conversa e veja encher.' : 'Ainda não há motivo para mexer na conversa.'}`;
  }
  if (strategy === 'cortar') return 'Abriu espaço sem outra chamada ao modelo, mas a mensagem 1 foi embora. **O modelo pode sugerir amendoim.**';
  return 'Abriu espaço e a alergia ficou no resumo. O preço: uma chamada a mais e a perda de detalhes. **Quem resume precisa saber o que guardar.**';
}

export const janelaCheia = {
  title: 'Faça a conversa crescer e escolha o que fazer',
  controls: [
    { id: 'count', kind: 'slider', label: 'Mensagens na conversa', min: 2, max: 40, step: 1, value: 12 },
    {
      id: 'strategy',
      kind: 'choice',
      label: 'Quando a conversa fica longa',
      value: 'nada',
      options: [{ value: 'nada', label: 'Não fazer nada' }, { value: 'cortar', label: 'Cortar' }, { value: 'resumir', label: 'Resumir' }],
    },
  ],
  draw({ count, strategy }) {
    const removed = strategy === 'nada' ? 0 : trimmedCount(count);
    const summary = strategy === 'resumir' && removed > 0 ? SUMMARY : 0;
    const history = (count - removed) * MESSAGE;
    const used = INSTRUCTIONS + summary + history + ANSWER_ROOM;
    const overflow = Math.max(0, used - CAPACITY);
    const parts = [
      { label: 'Instruções fixas', size: INSTRUCTIONS, tone: 'primary', note: tokens(INSTRUCTIONS) },
      ...(summary ? [{ label: `Resumo das mensagens 1 a ${removed}`, size: summary, tone: 'good', note: `“Alérgico a amendoim…” · ${tokens(summary)}` }] : []),
      { label: removed ? `Mensagens ${removed + 1} a ${count}` : `Mensagens 1 a ${count}`, size: history - overflow, tone: 'accent', note: tokens(history - overflow) },
      { label: 'Reserva para a resposta', size: ANSWER_ROOM, tone: 'neutral', note: tokens(ANSWER_ROOM) },
      ...(overflow ? [{ label: 'Não cabe', size: overflow, tone: 'bad', note: tokens(overflow) }] : []),
    ];
    let memory = 'sim, está na mensagem 1';
    if (summary) memory = 'sim, está no resumo';
    else if (removed) memory = 'não, foi cortada';
    if (overflow > ANSWER_ROOM) memory = 'nem responde';
    const html = `<p class="lab-sentence">Mensagem 1: “Sou alérgico a amendoim.”<br>O modelo ainda sabe? <b>${memory}</b></p>
      ${stack({ parts, capacity: CAPACITY })}`;
    return { html, reading: readingFor({ strategy, removed, overflow, used }) };
  },
};
