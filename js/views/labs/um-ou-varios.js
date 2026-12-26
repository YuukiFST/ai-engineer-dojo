import { bars } from '../figures.js';

const SOLO_MINUTES = 60;
const SOLO_TOKENS = 100;
const COORDINATION_MINUTES_PER_AGENT = 2;
const EXTRA_TOKENS_PER_AGENT = 60;
const MAX_AGENTS = 8;
const WORTHWHILE_SAVING = 0.2;

const minutes = (value) => `${Math.round(value)} min`;
const thousands = (value) => `${value} mil`;
const times = (value) => value.toFixed(1).replace('.', ',').replace(',0', '');

// Minutes and thousands of tokens for a team: the dependent part runs in a queue, the
// independent part is split, and every member of a team adds coordination.
function teamCost(agents, independent) {
  const queued = SOLO_MINUTES * (1 - independent);
  const split = (SOLO_MINUTES * independent) / agents;
  const coordination = agents === 1 ? 0 : COORDINATION_MINUTES_PER_AGENT * agents;
  const tokens = SOLO_TOKENS + (agents === 1 ? 0 : EXTRA_TOKENS_PER_AGENT * agents);
  return { queued, split, coordination, time: queued + split + coordination, tokens };
}

function fastestTeam(independent) {
  let best = 1;
  for (let agents = 2; agents <= MAX_AGENTS; agents += 1) {
    if (teamCost(agents, independent).time < teamCost(best, independent).time) best = agents;
  }
  return best;
}

function readingFor(agents, independent, cost) {
  const best = fastestTeam(independent);
  const tokenRatio = times(cost.tokens / SOLO_TOKENS);
  if (agents === 1) {
    return best === 1
      ? '**Fique com um agente.** Quase tudo depende da etapa anterior, então há pouco ou nada para dividir.'
      : 'Um agente faz tudo em fila. É a opção mais barata e a referência para comparar. Aumente a equipe.';
  }
  if (cost.time >= SOLO_MINUTES) {
    return `**Pior nos dois:** a equipe não termina antes e gasta ${tokenRatio} vezes os tokens. A coordenação custou mais tempo do que a divisão poupou.`;
  }
  if (agents > best) {
    return `**Passou do ponto:** ${best} agentes já terminariam em ${minutes(teamCost(best, independent).time)}, com menos tokens. Quem entra a mais só soma coordenação.`;
  }
  const saving = 1 - cost.time / SOLO_MINUTES;
  if (saving < WORTHWHILE_SAVING) {
    return `**Ganho pequeno:** ${Math.round(saving * 100)}% menos tempo por ${tokenRatio} vezes os tokens. Dificilmente compensa.`;
  }
  return `**Pode compensar:** ${Math.round(saving * 100)}% menos tempo por ${tokenRatio} vezes os tokens. Vale se a tarefa for valiosa ou urgente.`;
}

export const umOuVarios = {
  title: 'Monte a equipe e veja quando dividir compensa',
  controls: [
    { id: 'agents', kind: 'slider', label: 'Agentes na equipe', min: 1, max: MAX_AGENTS, step: 1, value: 4 },
    { id: 'independent', kind: 'slider', label: 'Quanto da tarefa dá para dividir', min: 0, max: 100, step: 10, value: 80, format: (value) => `${value}%` },
  ],
  draw({ agents, independent }) {
    const share = independent / 100;
    const cost = teamCost(agents, share);
    const slowest = teamCost(MAX_AGENTS, 0).time;
    const mostTokens = teamCost(MAX_AGENTS, 0).tokens;
    const tone = cost.time < SOLO_MINUTES ? 'good' : 'bad';
    const team = agents === 1 ? 'Sua escolha: 1' : `Equipe de ${agents}`;
    const html = `<p class="lab-sentence"><b>Tempo até terminar</b></p>
      ${bars({ max: slowest, items: [
    { label: '1 agente', value: SOLO_MINUTES, display: minutes(SOLO_MINUTES), tone: 'neutral' },
    { label: team, value: cost.time, display: minutes(cost.time), tone: agents === 1 ? 'neutral' : tone },
  ] })}
      <p class="lab-sentence"><b>Como esse tempo se divide</b></p>
      ${bars({ max: slowest, items: [
    { label: 'Parte em fila', value: cost.queued, display: minutes(cost.queued), tone: 'primary' },
    { label: 'Parte dividida', value: cost.split, display: minutes(cost.split), tone: 'accent' },
    { label: 'Coordenação', value: cost.coordination, display: minutes(cost.coordination), tone: 'warn' },
  ] })}
      <p class="lab-sentence"><b>Tokens gastos</b></p>
      ${bars({ max: mostTokens, items: [
    { label: '1 agente', value: SOLO_TOKENS, display: thousands(SOLO_TOKENS), tone: 'neutral' },
    { label: team, value: cost.tokens, display: thousands(cost.tokens), tone: agents === 1 ? 'neutral' : 'warn' },
  ] })}`;
    return { html, reading: readingFor(agents, share, cost) };
  },
};
