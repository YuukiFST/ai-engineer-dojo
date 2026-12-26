import { chat } from '../figures.js';

// Stands in for the shop's database: the lookup below is what "running the tool" means.
const ORDERS = { 4821: { status: 'enviado', entrega: '14/03' } };
const LAST_STEP = 4;

const WORKING = ['Usuário', 'Modelo', 'Seu programa', 'Seu programa', 'Modelo'];

function readingAt(step, found) {
  return [
    'Seu programa manda ao modelo a pergunta e a lista de ferramentas. O modelo ainda **não sabe nada** sobre este pedido.',
    'O modelo parou e escreveu um **pedido**. Nada foi consultado até aqui: isto é só texto.',
    'Quem age é o **seu programa**: ele confere o número, vê se este cliente pode consultá-lo e só então abre o sistema da loja.',
    'O resultado volta com o mesmo id, `c1`. É como um número de protocolo: diz a qual pedido ele responde.',
    found
      ? 'O modelo leu o resultado e respondeu com o dado real. Se faltasse algo, ele poderia pedir outra ferramenta.'
      : 'Como o resultado disse com clareza que nada foi encontrado, o modelo pede ajuda em vez de inventar uma data.',
  ][step];
}

export const cicloFerramenta = {
  title: 'Acompanhe uma pergunta que precisa do sistema da loja',
  controls: [
    {
      id: 'order',
      kind: 'choice',
      label: 'Número que o cliente informa',
      value: '4821',
      options: [{ value: '4821', label: '4821 (existe)' }, { value: '9999', label: '9999 (não existe)' }],
    },
    { id: 'step', kind: 'steps', max: LAST_STEP, next: 'Próximo passo', restart: 'Recomeçar' },
  ],
  draw({ order, step }) {
    const found = ORDERS[order];
    const messages = [
      { role: 'user', text: `Quando chega meu pedido ${order}?` },
      {
        role: 'model',
        text: ['Quero usar uma ferramenta:', `\`buscar_pedido\``, `\`{"numero": ${order}}\``, 'id: `c1`'],
        tone: 'primary',
        note: step >= 2 ? 'Seu programa conferiu e executou' : 'Só um pedido, ainda não executado',
      },
      {
        role: 'tool',
        text: [found ? `\`{"status": "${found.status}", "entrega": "${found.entrega}"}\`` : `Nenhum pedido encontrado com o número ${order}.`, 'id: `c1`'],
      },
      {
        role: 'model',
        text: found ? `Seu pedido já foi ${found.status} e chega em ${found.entrega}.` : `Não encontrei o pedido ${order}. Pode conferir o número?`,
        tone: 'good',
      },
    ];
    const visible = [1, 2, 2, 3, 4][step];
    return {
      html: `<p class="lab-sentence">Passo ${step + 1} de ${LAST_STEP + 1}. Quem age: <b>${WORKING[step]}</b></p>${chat({ messages: messages.slice(0, visible) })}`,
      reading: readingAt(step, Boolean(found)),
    };
  },
};
