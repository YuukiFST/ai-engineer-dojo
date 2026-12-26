import { bars } from '../figures.js';

const SCORES = [
  { word: 'gelado', score: 3.2 },
  { word: 'frio', score: 2.6 },
  { word: 'nublado', score: 1.7 },
  { word: 'quente', score: 1 },
  { word: 'roxo', score: -1 },
];

const oneDecimal = (value) => value.toFixed(1).replace('.', ',');
const percent = (value) => (value > 0 && value < 0.01 ? '<1%' : `${Math.round(value * 100)}%`);

function probabilities(temperature) {
  const weights = SCORES.map(({ score }) => Math.exp(score / temperature));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
}

export const temperatura = {
  title: 'Mude a temperature e veja as chances de cada palavra',
  controls: [{ id: 'temperature', kind: 'slider', label: 'Temperature', min: 0.2, max: 2, step: 0.1, value: 1, format: oneDecimal }],
  draw({ temperature }) {
    const chances = probabilities(temperature);
    const html = `<p class="lab-sentence">Hoje de manhã o tempo está <b>?</b></p>
      ${bars({ max: 1, items: SCORES.map(({ word }, i) => ({ label: word, value: chances[i], display: percent(chances[i]) })) })}`;
    let reading = `A palavra mais provável sai em **${percent(chances[0])}** das vezes, e as outras também aparecem.`;
    if (temperature <= 0.3) reading = 'Quase sempre sai **a mesma palavra**. Bom para extrair dados e seguir formatos.';
    if (temperature >= 1.5) reading = 'As chances se espalham e até palavras estranhas aparecem. Bom para ideias, ruim para fatos.';
    return { html, reading };
  },
};
