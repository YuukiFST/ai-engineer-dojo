import { bars } from '../figures.js';

const CLIENTS = 100;
const ACCEPTED_PER_SECOND = 20;
const BASE_WAIT = 2;
const MAX_WAIT = 16;
const ROWS_SHOWN = 12;
const TRACK_MAX = 125;
const SEED = 7;

// Same draws on every run, so moving the slider changes only what the slider controls.
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// The draw goes from zero to twice the doubled wait, so its average grows like plain doubling.
const WAITS = {
  fixa: () => BASE_WAIT,
  dobra: (failures) => Math.min(MAX_WAIT, BASE_WAIT ** failures),
  sorteio: (failures, random) => random() * Math.min(MAX_WAIT, BASE_WAIT ** (failures + 1)),
};

function simulate(strategy, outage) {
  const random = seededRandom(SEED);
  const queue = Array.from({ length: CLIENTS }, () => ({ time: 0, failures: 0 }));
  const sent = [];
  const accepted = [];
  while (queue.length) {
    queue.sort((a, b) => a.time - b.time);
    const client = queue.shift();
    const second = Math.floor(client.time);
    sent[second] = (sent[second] ?? 0) + 1;
    if (second >= outage && (accepted[second] ?? 0) < ACCEPTED_PER_SECOND) {
      accepted[second] = (accepted[second] ?? 0) + 1;
    } else {
      client.failures += 1;
      client.time += WAITS[strategy](client.failures, random);
      queue.push(client);
    }
  }
  const total = sent.reduce((sum, count) => sum + (count ?? 0), 0);
  return { sent, accepted, refused: total - CLIENTS, last: sent.length - 1 };
}

const MEANING = {
  fixa: 'Todos esperam 2 segundos e **voltam juntos**, então a multidão bate de novo na porta.',
  dobra: 'A espera cresce e a API ganha folga, mas todos dobram igual e **continuam voltando juntos**. Só o sorteio desfaz a multidão.',
  sorteio: 'Cada um sorteia a sua espera e **a multidão se espalha**. Caem as recusas; em troca, alguns esperam mais do que na espera fixa.',
};

export const novasTentativas = {
  title: '100 programas recebem “estou cheia”. Como eles devem voltar?',
  controls: [
    {
      id: 'strategy',
      kind: 'choice',
      label: 'Espera antes de tentar de novo',
      value: 'fixa',
      options: [
        { value: 'fixa', label: 'Fixa: 2 s' },
        { value: 'dobra', label: 'Dobra' },
        { value: 'sorteio', label: 'Dobra com sorteio' },
      ],
    },
    { id: 'outage', kind: 'slider', label: 'API fora do ar no início', min: 0, max: 6, step: 1, value: 0, format: (value) => `${value} s` },
  ],
  draw({ strategy, outage }) {
    const { sent, accepted, refused, last } = simulate(strategy, outage);
    const bar = (label, served, arrived) => ({ label, value: arrived, display: `${served} de ${arrived}`, tone: served === arrived ? 'good' : 'bad' });
    // Only the seconds in which someone knocked: the long quiet waits would push the rest off the chart.
    const busy = Object.keys(sent).map(Number);
    const items = busy.slice(0, ROWS_SHOWN).map((second) => bar(`segundo ${second}`, accepted[second] ?? 0, sent[second]));
    const rest = busy.slice(ROWS_SHOWN);
    const sumOf = (counts) => rest.reduce((sum, second) => sum + (counts[second] ?? 0), 0);
    if (rest.length) items.push(bar('depois disso', sumOf(accepted), sumOf(sent)));
    const html = `<p>Cada linha é um segundo em que chegaram pedidos: <b>atendidos de enviados</b>. A API atende até ${ACCEPTED_PER_SECOND} por segundo.</p>
      ${bars({ max: TRACK_MAX, items })}`;
    return { html, reading: `${MEANING[strategy]} Foram **${refused} recusas**, e o último foi atendido no segundo ${last}.` };
  },
};
