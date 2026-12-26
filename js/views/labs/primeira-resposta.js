import { bars } from '../figures.js';

const PROMPT = 'O gato subiu no';
const STEPS = [
  { word: 'telhado', others: [['telhado', 62], ['muro', 21], ['sofá', 12]], reading: 'O modelo leu a frase e dá uma chance a cada continuação. **“telhado”** está na frente.' },
  { word: 'e', others: [['e', 48], ['.', 30], ['para', 15]], reading: 'A palavra escolhida entrou no texto. Agora ele repete a conta com a frase **nova**.' },
  { word: 'dormiu', others: [['dormiu', 41], ['miou', 33], ['pulou', 18]], reading: 'De novo: lê tudo desde o começo e estima o que vem depois.' },
  { word: '.', others: [['.', 70], ['ali', 16], ['muito', 9]], reading: 'Terminar a frase também é uma escolha: o ponto final é o mais provável.' },
];

export const primeiraResposta = {
  title: 'Escreva a resposta junto com o modelo',
  controls: [{ id: 'step', kind: 'steps', max: STEPS.length, next: 'Escolher a mais provável', restart: 'Começar de novo' }],
  draw({ step }) {
    const written = STEPS.slice(0, step).map(({ word }) => (word === '.' ? '.' : ` ${word}`)).join('');
    const sentence = `<p class="lab-sentence">${PROMPT}<b>${written}</b>${step < STEPS.length ? ' <b>?</b>' : ''}</p>`;
    if (step === STEPS.length) return { html: sentence, reading: 'Pronto. O texto inteiro nasceu de **quatro escolhas pequenas**, uma depois da outra.' };
    const { others, reading } = STEPS[step];
    return { html: `${sentence}${bars({ max: 100, items: others.map(([label, value]) => ({ label, value, display: `${value}%` })) })}`, reading };
  },
};
