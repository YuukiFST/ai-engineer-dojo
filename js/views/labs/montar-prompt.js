import { chat } from '../figures.js';

const toggle = (id, label) => ({
  id, kind: 'choice', label, value: 'nao', options: [{ value: 'nao', label: 'Sem' }, { value: 'sim', label: 'Com' }],
});

function promptLines({ contexto, exemplo, formato }) {
  return [
    'Responda ao e-mail da cliente.',
    ...(contexto ? ['', '**Contexto:** `<politica>` Trocas em até 7 dias, com a etiqueta. `</politica>`'] : []),
    ...(exemplo ? ['', '**Exemplo de tom:** “Oi, Rui! Seu pedido chega na terça. Abraço, equipe Passo”'] : []),
    ...(formato ? ['', '**Formato:** devolva só duas linhas, `Assunto:` e `Mensagem:`.'] : []),
    '',
    '`<email>` Comprei um tênis há 5 dias e ficou apertado. Posso trocar? Bia `</email>`',
  ];
}

function replyLines({ contexto, exemplo, formato }) {
  const fact = contexto
    ? { friendly: 'Pode trocar, sim! São até 7 dias, e o tênis precisa estar com a etiqueta.', formal: 'Informamos que a troca é possível em até 7 dias, desde que o produto esteja com a etiqueta.' }
    : { friendly: 'Pode trocar, sim! Você tem 30 dias.', formal: 'Informamos que a troca pode ser feita em até 30 dias.' };
  const message = exemplo
    ? `Oi, Bia! ${fact.friendly} Abraço, equipe Passo`
    : `Prezada cliente, agradecemos o seu contato. ${fact.formal} Atenciosamente.`;
  return formato
    ? ['Assunto: Troca do seu tênis', `Mensagem: ${message}`]
    : ['Claro! Aqui está uma sugestão de resposta:', message];
}

const listOf = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items.at(-1)}` : items[0]);

export const montarPrompt = {
  title: 'Monte o pedido e veja a resposta mudar',
  controls: [toggle('contexto', 'Contexto: a regra da loja'), toggle('exemplo', 'Exemplo de tom'), toggle('formato', 'Formato da entrega')],
  draw(values) {
    const on = { contexto: values.contexto === 'sim', exemplo: values.exemplo === 'sim', formato: values.formato === 'sim' };
    const problems = [
      ...(on.contexto ? [] : ['inventou o prazo de 30 dias']),
      ...(on.exemplo ? [] : ['tom frio']),
      ...(on.formato ? [] : ['frase sobrando no começo']),
    ];
    let tone = 'good';
    if (problems.length) tone = on.contexto ? 'warn' : 'bad';
    const html = chat({
      messages: [
        { role: 'user', text: promptLines(on), note: 'O seu prompt' },
        { role: 'model', text: replyLines(on), tone, note: problems.length ? `Defeitos: ${listOf(problems)}` : 'Pronta para enviar' },
      ],
    });
    let reading = 'Prazo certo, tom da loja e formato pronto para usar. **Cada parte consertou um defeito.**';
    if (problems.length) reading = 'O prazo agora está certo, porque **a regra está no pedido**. Falta acertar a forma.';
    if (!on.contexto) reading = 'O modelo não conhece a regra da loja, então chutou “30 dias”. **Só o contexto conserta isso.**';
    return { html, reading };
  },
};
