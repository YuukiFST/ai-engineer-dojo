import { bars } from '../figures.js';

// Memory from the NVIDIA product pages (RTX 4060, RTX 4090, H100 SXM).
const CARDS = [
  { name: 'RTX 4060', gb: 8 },
  { name: 'RTX 4090', gb: 24 },
  { name: 'H100', gb: 80 },
];
// Share of the card the weights may take; the rest is for the KV cache and the runtime.
const WEIGHTS_SHARE = 0.8;
const BITS_PER_BYTE = 8;

const number = (value) => String(Math.round(value * 10) / 10).replace('.', ',');

function cardBar({ name, gb }, weightsGb) {
  const used = weightsGb / gb;
  let state = { display: 'cabe', tone: 'good' };
  if (used > WEIGHTS_SHARE) state = { display: 'sem folga', tone: 'warn' };
  if (used > 1) state = { display: 'não cabe', tone: 'bad' };
  return { label: `${name}, ${gb} GB`, value: Math.min(used, 1), ...state };
}

function readingOf(weightsGb, canShrink) {
  const smallest = CARDS.find(({ gb }) => weightsGb <= gb * WEIGHTS_SHARE);
  if (!smallest) {
    const { name, gb } = CARDS.at(-1);
    const count = Math.ceil(weightsGb / (gb * WEIGHTS_SHARE));
    return `Nenhuma destas placas dá conta sozinha com folga. Você divide o modelo entre **${count} placas ${name}**${canShrink ? ' ou usa menos bits' : ''}.`;
  }
  const free = `Sobram ${number(smallest.gb - weightsGb)} GB para as anotações das conversas.`;
  if (smallest.gb === 8) return `Cabe numa placa de computador comum, a **${smallest.name}**. ${free}`;
  if (smallest.gb === 24) return `Pede uma placa de jogos topo de linha, como a **${smallest.name}**. ${free}`;
  return `Só com placa de servidor, como a **${smallest.name}**. ${free}${canShrink ? ' Tente reduzir os bits.' : ''}`;
}

export const memoriaModelo = {
  title: 'Mude o modelo e veja em que placa ele cabe',
  controls: [
    { id: 'billions', kind: 'slider', label: 'Tamanho do modelo', min: 1, max: 100, step: 1, value: 8, format: (value) => `${value} bi de números` },
    { id: 'bits', kind: 'choice', label: 'Bits para guardar cada número', value: '16', options: [{ value: '16', label: '16 bits' }, { value: '8', label: '8 bits' }, { value: '4', label: '4 bits' }] },
  ],
  draw({ billions, bits }) {
    const bytes = Number(bits) / BITS_PER_BYTE;
    const weightsGb = billions * bytes;
    const html = `<p class="lab-sentence">${billions} bi × ${number(bytes)} byte${bytes > 1 ? 's' : ''} = <b>${number(weightsGb)} GB</b></p>
      ${bars({ max: 1, items: CARDS.map((card) => cardBar(card, weightsGb)) })}`;
    return { html, reading: readingOf(weightsGb, bits !== '4') };
  },
};
