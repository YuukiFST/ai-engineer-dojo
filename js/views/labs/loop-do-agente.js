import { bars, chat } from '../figures.js';

// Tokens the first call already carries: instructions, tool definitions and the user's request.
const START_TOKENS = 2000;
// `added` is what the turn leaves in the history: the model's request plus the tool result.
const TURNS = [
  {
    label: '1. Roda os testes',
    ask: 'Quero rodar os testes: `rodar_testes()`',
    result: '1 falhou: preço com desconto. Esperado 90, recebido 110.',
    added: 900,
    reading: 'O programa executou o pedido e guardou o resultado no histórico. Agora o modelo sabe **qual** teste falha.',
  },
  {
    label: '2. Lê o código',
    ask: 'Quero ler o arquivo: `ler("preco.js")`',
    result: '`return preco + desconto`',
    added: 1400,
    reading: 'O modelo releu tudo desde o começo e escolheu o próximo passo. Ninguém programou essa ordem.',
  },
  {
    label: '3. Corrige',
    ask: 'Quero trocar `+` por `-`: `editar("preco.js")`',
    result: 'Arquivo salvo.',
    added: 300,
    reading: 'O código mudou, mas **ninguém provou** que funciona. Falta rodar os testes de novo.',
  },
  {
    label: '4. Testa de novo',
    ask: 'Quero rodar os testes: `rodar_testes()`',
    result: '12 passaram, 0 falharam.',
    added: 400,
    reading: 'Agora existe uma prova de fora do modelo: os testes passaram.',
  },
  {
    label: '5. Responde',
    ask: 'Corrigido: o desconto estava sendo somado ao preço. Os 12 testes passam.',
    added: 0,
    reading: 'O modelo respondeu **sem pedir ferramenta**. É assim que o ciclo termina.',
  },
];

const number = (value) => value.toLocaleString('pt-BR');
const sentAt = (turn) => TURNS.slice(0, turn).reduce((sum, { added }) => sum + added, START_TOKENS);

export const loopDoAgente = {
  title: 'Acompanhe um agente consertando um teste',
  controls: [
    {
      id: 'limit',
      kind: 'choice',
      label: 'Limite de voltas',
      value: '8',
      options: [{ value: '3', label: '3 voltas' }, { value: '8', label: '8 voltas' }],
    },
    { id: 'step', kind: 'steps', max: TURNS.length, next: 'Próxima volta', restart: 'Recomeçar' },
  ],
  draw({ limit, step }) {
    if (step === 0) {
      return {
        html: chat({ messages: [{ role: 'user', text: 'Um teste está falhando. Conserte.' }] }),
        reading: 'Aqui, **teste** é um programinha que confere se outro faz a conta certa. O modelo recebe o pedido e as ferramentas: rodar testes, ler e editar arquivos. Avance.',
      };
    }
    const done = Math.min(step, Number(limit));
    const stopped = step > done;
    const { ask, result, reading } = TURNS[done - 1];
    const messages = [{ role: 'model', text: ask, tone: result ? 'primary' : 'good' }];
    if (result) messages.push({ role: 'tool', text: result });
    const sent = TURNS.slice(0, done).map((_, turn) => sentAt(turn));
    const total = sent.reduce((sum, tokens) => sum + tokens, 0);
    const items = sent.map((tokens, turn) => ({ label: TURNS[turn].label, value: tokens, display: number(tokens) }));
    const status = stopped ? `<b>Parado pelo limite de ${limit} voltas</b>` : `Volta <b>${done}</b> de no máximo ${limit}`;
    return {
      ended: stopped,
      html: `<p class="lab-sentence">${status}</p>${chat({ messages })}
        <p class="v-label">Tokens que o modelo leu em cada volta</p>${bars({ items, max: sentAt(TURNS.length) })}`,
      reading: stopped
        ? 'O limite cortou o trabalho antes do teste final. O programa deve avisar: “editei o arquivo, **falta testar**”.'
        : `${reading} Total lido até aqui: ${number(total)} tokens.`,
    };
  },
};
