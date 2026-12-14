import { escapeHtml, renderRichText } from '../rich-text.js';
import { currentStreak, masteredCount } from '../srs.js';
import { DAILY_GOAL_OPTIONS } from '../storage.js';
import { ICONS } from './ui.js';

function formatDuration(ms) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function finishView({ summary, progress, today }) {
  const accuracy = summary.total === 0 ? 0 : Math.round((summary.good / summary.total) * 100);
  return `
    <div class="result">
      <img class="result-mascot" src="icons/icon-512.png" alt="" width="200" height="200">
      <h1>Lição concluída!</h1>
      <p class="muted">Sequência de ${currentStreak(progress.stats, today)} ${currentStreak(progress.stats, today) === 1 ? 'dia' : 'dias'}. Volte amanhã para manter.</p>
      <div class="result-cards">
        <div class="result-card xp"><span>Total de XP</span><b>${summary.xp}</b></div>
        <div class="result-card accuracy"><span>Precisão</span><b>${accuracy}%</b></div>
        <div class="result-card time"><span>Tempo</span><b>${formatDuration(summary.durationMs)}</b></div>
      </div>
      <button class="btn btn-primary" data-action="go-path">Continuar</button>
    </div>`;
}

export function failView() {
  return `
    <div class="result">
      <img class="result-mascot sad" src="icons/icon-512.png" alt="" width="200" height="200">
      <h1>Acabaram as vidas</h1>
      <p class="muted">As respostas já foram salvas para revisão. Leia o guia da unidade e tente de novo.</p>
      <button class="btn btn-primary" data-action="retry-lesson">Tentar de novo</button>
      <button class="btn btn-ghost" data-action="go-path">Voltar para a trilha</button>
    </div>`;
}

export function reviewView({ dueCount, units, progress }) {
  const guides = units
    .map((unit) => `
      <button class="row" data-action="open-library" data-topic="${unit.topic.id}" style="--accent:${unit.accent}">
        <span class="row-icon" aria-hidden="true">${unit.topic.icon}</span>
        <span class="row-text"><b>${escapeHtml(unit.topic.title)}</b><span>${masteredCount(unit.topic.questions, progress.cards)}/${unit.topic.questions.length} dominadas</span></span>
        <span class="row-chevron" aria-hidden="true">›</span>
      </button>`)
    .join('');
  const reviewCard = dueCount > 0
    ? `<h2>${dueCount} ${dueCount === 1 ? 'pergunta para revisar' : 'perguntas para revisar'}</h2>
       <p class="muted">Revisar no dia certo é o que fixa a resposta na memória.</p>
       <button class="btn btn-primary" data-action="start-review">Revisar agora</button>`
    : `<h2>Nada para revisar hoje</h2>
       <p class="muted">As perguntas voltam aqui quando chegar a hora. Enquanto isso, treine as mais fracas.</p>
       <button class="btn btn-primary" data-action="start-practice">Prática livre</button>`;
  return `
    <section class="card hero-card">${reviewCard}</section>
    <h2 class="section-title">Guias de resposta</h2>
    <div class="rows">${guides}</div>`;
}

export function libraryView({ unit, progress }) {
  const items = unit.topic.questions
    .map((question) => {
      const box = progress.cards[question.id]?.box ?? 0;
      const body = question.type === 'choice'
        ? `<p><b>Resposta:</b> ${escapeHtml(question.options[question.correct])}</p>${renderRichText(question.explanation)}`
        : renderRichText(question.answer);
      return `
        <details class="panel library-item">
          <summary><span class="level level-${box}" aria-label="Nível ${box} de 5"></span>${escapeHtml(question.prompt)}</summary>
          <div class="rich">${body}</div>
        </details>`;
    })
    .join('');
  return `
    <button class="btn-back" data-action="nav" data-screen="path">‹ Trilha</button>
    <header class="unit-banner static" style="--accent:${unit.accent}">
      <div><p class="unit-kicker">Guia de respostas</p><h1>${escapeHtml(unit.topic.title)}</h1><p class="unit-desc">${escapeHtml(unit.topic.description)}</p></div>
      <span class="unit-guide" aria-hidden="true">${ICONS.book}</span>
    </header>
    <div class="library">${items}</div>`;
}

export function profileView({ progress, today, totalQuestions, allQuestions }) {
  const goalOptions = DAILY_GOAL_OPTIONS.map(
    (goal) => `<option value="${goal}" ${goal === progress.settings.dailyGoal ? 'selected' : ''}>${goal} XP por dia</option>`,
  ).join('');
  const stats = [
    ['🔥', currentStreak(progress.stats, today), 'Sequência atual'],
    ['🏆', progress.stats.streak.best ?? 0, 'Melhor sequência'],
    ['⚡', progress.stats.xp, 'XP total'],
    ['🎓', `${masteredCount(allQuestions, progress.cards)}/${totalQuestions}`, 'Dominadas'],
  ]
    .map(([icon, value, label]) => `<div class="stat-card"><span aria-hidden="true">${icon}</span><b>${value}</b><span>${label}</span></div>`)
    .join('');
  return `
    <section class="profile-head">
      <img src="icons/icon-192.png" alt="" width="88" height="88">
      <div><h1>Seu progresso</h1><p class="muted">${Object.keys(progress.lessons).length} lições concluídas</p></div>
    </section>
    <div class="stat-grid">${stats}</div>
    <h2 class="section-title">Preferências</h2>
    <div class="card settings">
      <label class="setting"><span>Meta diária</span><select data-action="set-goal">${goalOptions}</select></label>
      <label class="setting"><span>Sons</span><input type="checkbox" class="switch" data-action="toggle-sound" ${progress.settings.sound ? 'checked' : ''}></label>
    </div>
    <h2 class="section-title">Backup</h2>
    <div class="card settings">
      <p class="muted">O progresso fica neste navegador. Exporte e importe para continuar em outro aparelho.</p>
      <div class="button-row">
        <button class="btn btn-secondary" data-action="export">Exportar</button>
        <label class="btn btn-secondary">Importar<input type="file" accept="application/json" data-action="import" hidden></label>
      </div>
      <button class="btn btn-danger-ghost" data-action="reset">Apagar todo o progresso</button>
    </div>`;
}
