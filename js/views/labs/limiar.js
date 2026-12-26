import { bars, grid } from '../figures.js';

const MESSAGES = [
  { text: 'Você ganhou um iPhone!', score: 97, spam: true },
  { text: 'Pix premiado, clique já', score: 88, spam: true },
  { text: 'Sua conta vai fechar', score: 63, spam: true },
  { text: 'Promoção da sua farmácia', score: 55, spam: false },
  { text: 'Seu boleto vence hoje', score: 47, spam: false },
  { text: 'Oi, sou do seu banco', score: 42, spam: true },
  { text: 'Fatura do cartão chegou', score: 28, spam: false },
  { text: 'Parabéns pelo dia!', score: 5, spam: false },
];

const percent = (value) => `${Math.round(value * 100)}%`;
const plural = (amount, one, many) => `**${amount} ${amount === 1 ? one : many}**`;

function verdict({ spam }, blocked) {
  if (blocked) return spam ? { text: 'bloqueia', tone: 'good' } : { text: 'engano', tone: 'bad' };
  return spam ? { text: 'escapou', tone: 'bad' } : { text: 'entrega', tone: 'good' };
}

export const limiar = {
  title: 'Mova o limiar e veja quais mensagens o filtro bloqueia',
  controls: [{ id: 'threshold', kind: 'slider', label: 'Bloquear a partir da nota', min: 10, max: 90, step: 10, value: 50 }],
  draw({ threshold }) {
    const total = (spam, blocked) => MESSAGES.filter((message) => message.spam === spam && (message.score >= threshold) === blocked).length;
    const caught = total(true, true);
    const missed = total(true, false);
    const falseAlarms = total(false, true);
    const delivered = total(false, false);
    const precision = caught / (caught + falseAlarms);
    const recall = caught / (caught + missed);

    const html = `${bars({ max: 1, items: [
      { label: '**Precisão:** bloqueios certos', value: precision, display: percent(precision), tone: 'primary' },
      { label: '**Recall:** spam que ele pegou', value: recall, display: percent(recall), tone: 'accent' },
    ] })}
      ${grid({ corner: 'Contagem', columns: ['Bloqueou', 'Entregou'], rows: [
    { label: 'Era spam', cells: [{ text: `${caught} certo`, tone: 'good' }, { text: `${missed} escapou`, tone: 'bad' }] },
    { label: 'Era normal', cells: [{ text: `${falseAlarms} engano`, tone: 'bad' }, { text: `${delivered} certo`, tone: 'good' }] },
  ] })}
      ${grid({ corner: 'Mensagem', columns: ['Nota', 'Spam?', 'Filtro'], rows: MESSAGES.map((message) => ({
    label: message.text,
    cells: [String(message.score), message.spam ? 'sim' : 'não', verdict(message, message.score >= threshold)],
  })) })}`;

    const lost = plural(falseAlarms, 'mensagem normal foi bloqueada', 'mensagens normais foram bloqueadas');
    const passed = plural(missed, 'spam passou', 'spams passaram');
    let reading = `Meio-termo: ${lost} e ${passed}. Os dois erros aparecem.`;
    if (missed === 0) reading = `Filtro rígido: nenhum spam passa, mas ${lost}. O recall chega a 100% e a precisão cai.`;
    if (falseAlarms === 0) reading = `Filtro cauteloso: só bloqueia quando a nota é alta. Nenhum engano, mas ${passed}. A precisão chega a 100% e o recall cai.`;
    return { html, reading };
  },
};
