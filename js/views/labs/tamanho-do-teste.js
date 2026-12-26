import { bars } from '../figures.js';

const Z_95 = 1.96;
const CASE_COUNTS = [50, 100, 200, 500, 1000, 2000];
const CURRENT_SCORE = 0.82;
const WORSENED = 0.06;
const NARROW_WIN = 0.85;

const decimal = (value) => value.toFixed(1).replace('.', ',');
const points = (share) => `${decimal(share * 100)} pts`;
const percent = (share) => `${Math.round(share * 100)}%`;

// Wilson interval: unlike the ± shortcut, it stays inside 0-100% with few cases.
function scoreRange(score, cases) {
  const z2 = Z_95 ** 2 / cases;
  const center = (score + z2 / 2) / (1 + z2);
  const half = (Z_95 / (1 + z2)) * Math.sqrt((score * (1 - score)) / cases + z2 / (4 * cases));
  return [center - half, center + half];
}

// Both versions answer the same cases, so only the cases that changed result carry uncertainty.
function gainMargin(gain, cases) {
  const improved = WORSENED + gain;
  return Z_95 * Math.sqrt((improved + WORSENED - gain ** 2) / cases);
}

export const tamanhoDoTeste = {
  title: 'Quantos casos bastam para confiar na diferença?',
  controls: [
    { id: 'size', kind: 'slider', label: 'Casos no teste', min: 0, max: CASE_COUNTS.length - 1, step: 1, value: 0, format: (index) => CASE_COUNTS[index].toLocaleString('pt-BR') },
    {
      id: 'gain', kind: 'choice', label: 'A versão nova acertou a mais', value: '2',
      options: [{ value: '2', label: '2 pontos' }, { value: '6', label: '6 pontos' }, { value: '10', label: '10 pontos' }],
    },
  ],
  draw({ size, gain: chosenGain }) {
    const cases = CASE_COUNTS[size];
    const gain = Number(chosenGain) / 100;
    const score = CURRENT_SCORE + gain;
    const margin = gainMargin(gain, cases);
    const [low, high] = scoreRange(score, cases);
    const improvedCases = Math.round((WORSENED + gain) * cases);
    const worsenedCases = Math.round(WORSENED * cases);
    const reliable = margin < gain;

    const html = `<p>Nota atual: <b>${percent(CURRENT_SCORE)}</b>. Nota nova: <b>${percent(score)}</b>, que na verdade pode estar entre ${percent(low)} e ${percent(high)}.</p>
      <p>Com a troca, <b>${improvedCases}</b> casos passaram a acertar e <b>${worsenedCases}</b> passaram a errar.</p>
      ${bars({ items: [
        { label: 'Diferença medida', value: gain, display: points(gain) },
        { label: 'Margem de erro', value: margin, display: `± ${points(margin)}`, tone: reliable ? 'good' : 'bad' },
      ] })}`;

    let reading = '**Pode ser sorte.** A margem é maior que a diferença. Junte mais casos antes de decidir.';
    if (reliable) reading = '**Diferença confiável.** Ela é maior que a margem: a versão nova deve mesmo ser melhor.';
    if (reliable && margin > gain * NARROW_WIN) reading = '**Passou por pouco.** A diferença mal supera a margem. Confirme com mais casos.';
    return { html, reading };
  },
};
