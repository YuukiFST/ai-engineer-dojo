import { bars } from '../figures.js';

const WORDS = ['livro', 'coube', 'armário', 'ele', 'fim'];

// Raw score of each word (columns follow WORDS) for the word being read (key). Invented numbers;
// the softmax below is the real one. The ending decides which noun "ele" points to.
const SCORES = {
  grande: {
    livro: [2, 1.6, 0.8, 0.6, 1.4],
    coube: [1.8, 1.2, 1.9, -0.5, 0.8],
    ele: [3, 1, 0.9, 0.6, 1.4],
    fim: [2.4, 1.5, 0.7, 1.6, 1.2],
  },
  pequeno: {
    livro: [2, 1.6, 0.8, 0.2, -0.2],
    coube: [1.8, 1.2, 1.9, -0.5, 0.8],
    ele: [0.9, 1, 3, 0.6, 1.4],
    fim: [0.7, 1.5, 2.4, 1.6, 1.2],
  },
};

function softmax(scores) {
  const weights = scores.map(Math.exp);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
}

const percent = (value) => `${Math.round(value * 100)}%`;

function readingOf(word, ending, strongest) {
  const owner = ending === 'grande' ? 'livro' : 'armário';
  const other = ending === 'grande' ? 'pequeno' : 'grande';
  return {
    ele: `“Ele” presta mais atenção em **${owner}** (${strongest}): é quem era ${ending}. Troque o fim da frase para “${other}” e veja o peso mudar de lugar.`,
    fim: `Quem era ${ending}? O peso maior vai para **${owner}** (${strongest}), e “${ending}” passa a descrever essa palavra.`,
    coube: 'Para entender “coube”, importa **o que** devia caber e **onde**: livro e armário ficam com a maior parte do peso.',
    livro: `“Livro” olha para si mesmo e para “coube”. ${ending === 'grande' ? '“Grande” também pesa, porque descreve o livro.' : '“Pequeno” pesa pouco, porque descreve o armário.'}`,
  }[word];
}

export const atencao = {
  title: 'Escolha uma palavra e veja para onde ela olha',
  controls: [
    { id: 'word', kind: 'choice', label: 'Palavra que o modelo quer entender', value: 'ele', options: [{ value: 'livro', label: 'livro' }, { value: 'coube', label: 'coube' }, { value: 'ele', label: 'ele' }, { value: 'fim', label: 'a última' }] },
    { id: 'ending', kind: 'choice', label: 'Fim da frase', value: 'grande', options: [{ value: 'grande', label: 'grande' }, { value: 'pequeno', label: 'pequeno' }] },
  ],
  draw({ word, ending }) {
    const weights = softmax(SCORES[ending][word]);
    const mark = (id, text) => (id === word ? `<b>[${text}]</b>` : text);
    const strongest = percent(Math.max(...weights));
    const html = `<p class="lab-sentence">O ${mark('livro', 'livro')} não ${mark('coube', 'coube')} no armário porque ${mark('ele', 'ele')} era ${mark('fim', ending)}.</p>
      ${bars({ max: 1, items: WORDS.map((id, i) => ({ label: id === 'fim' ? ending : id, value: weights[i], display: percent(weights[i]) })) })}`;
    return { html, reading: readingOf(word, ending, strongest) };
  },
};
