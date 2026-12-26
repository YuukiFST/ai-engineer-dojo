import { bars } from '../figures.js';

const SIDE = 4096;
const FULL_MATRIX = SIDE * SIDE;
const COMMON_RANKS = { min: 8, max: 64 };
const DRAWN_SIDE = 96;
const MIN_VISIBLE = 2;

const rankOf = (exponent) => 2 ** exponent;
const integer = (value) => value.toLocaleString('pt-BR');
const percent = (share) => `${(share * 100).toLocaleString('pt-BR', { maximumFractionDigits: share < 0.01 ? 2 : 1 })}%`;

// The three matrices share one scale, so a strip gets as thick as its rank.
function matrices(rank) {
  const thickness = Math.max(MIN_VISIBLE, (rank / SIDE) * DRAWN_SIDE);
  const text = (x, y, content) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:var(--text);font-size:14px;font-weight:700">${content}</text>`;
  const matrix = (x, width, height, color) => `<rect x="${x}" y="8" width="${width}" height="${height}" rx="2" style="fill:var(${color})"/>`;
  return `<svg viewBox="0 0 320 148" role="img" aria-label="Matriz original congelada, mais duas faixas finas B e A de rank ${rank}" style="display:block;width:100%;height:auto;max-width:400px;margin:0 auto">
      ${matrix(8, DRAWN_SIDE, DRAWN_SIDE, '--border-strong')}
      ${text(56, 124, 'Original')}${text(56, 142, 'congelada')}
      ${text(124, 61, '+')}
      ${matrix(144, thickness, DRAWN_SIDE, '--accent')}
      ${text(204, 61, '×')}
      ${matrix(216, DRAWN_SIDE, thickness, '--accent')}
      ${text(156, 124, 'Faixa B')}${text(264, 124, 'Faixa A')}
      ${text(210, 142, 'treinadas')}
    </svg>`;
}

export const lora = {
  title: 'Engrosse as faixas e veja quanto se treina',
  controls: [{ id: 'exponent', kind: 'slider', label: 'Rank (grossura das faixas)', min: 0, max: 11, step: 1, value: 3, format: (exponent) => integer(rankOf(exponent)) }],
  draw({ exponent }) {
    const rank = rankOf(exponent);
    const trained = rank * (SIDE + SIDE);
    const share = trained / FULL_MATRIX;
    const html = `${matrices(rank)}
      ${bars({ max: FULL_MATRIX, items: [
        { label: 'Matriz inteira', value: FULL_MATRIX, display: integer(FULL_MATRIX), tone: 'neutral' },
        { label: 'Só as faixas', value: trained, display: integer(trained) },
      ] })}`;

    let reading = `Você treina **${percent(share)}** dos números. Ainda economiza, mas já é mais do que a maioria dos ajustes usa.`;
    if (rank < COMMON_RANKS.min) reading = `Você treina **${percent(share)}** dos números. Baratíssimo, mas há pouco espaço para aprender algo complexo.`;
    if (rank >= COMMON_RANKS.min && rank <= COMMON_RANKS.max) reading = `Você treina **${percent(share)}** dos números. Esta é a faixa comum, de ${COMMON_RANKS.min} a ${COMMON_RANKS.max}.`;
    if (share >= 0.5) reading = `Você treina **${percent(share)}** dos números. Boa parte da economia foi embora.`;
    if (share >= 1) reading = '**Empatou:** as duas faixas somam tantos números quanto a matriz inteira. A economia acabou.';
    return { html, reading };
  },
};
