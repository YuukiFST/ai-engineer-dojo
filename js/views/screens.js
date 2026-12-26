import { termLabel } from '../glossary.js';
import { linkTerms } from '../term-links.js';
import { escapeHtml, renderRichText } from '../rich-text.js';
import { currentStreak, masteredCount } from '../srs.js';
import { DAILY_GOAL_OPTIONS, hasProgress } from '../storage.js';
import { formatNumber, ICONS, progressBar } from './ui.js';

// A perfect lesson (4 questions, all good, plus the bonus) earns about this much.
const XP_PER_LESSON = 45;
const SEARCH_STATUS = '<p class="library-status" role="status"></p><button class="btn btn-secondary library-clear" data-action="clear-search" hidden>Limpar busca</button>';
const BACK_LABELS = { path: 'Trilha', review: 'Revisar' };

function formatDuration(ms) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function finishView({ summary, progress, today }) {
  const accuracy = summary.total === 0 ? 0 : Math.round((summary.good / summary.total) * 100);
  const streak = currentStreak(progress.stats, today);
  return `
    <div class="result">
      <img class="result-mascot" src="icons/mascot.webp" alt="" width="200" height="200">
      <h1>Lição concluída!</h1>
      <p class="muted">Sequência de ${formatNumber(streak)} ${streak === 1 ? 'dia' : 'dias'}. Volte amanhã para manter.</p>
      <div class="result-cards">
        <div class="result-card xp"><span>Total de XP</span><b>${formatNumber(summary.xp)}</b></div>
        <div class="result-card accuracy"><span>Precisão</span><b>${accuracy}%</b></div>
        <div class="result-card time"><span>Tempo</span><b>${formatDuration(summary.durationMs)}</b></div>
      </div>
      <button class="btn btn-primary" data-action="go-path">Continuar</button>
    </div>`;
}

// topicId: the unit of the failed lesson; a review mixes units and has none.
export function failView({ topicId = null } = {}) {
  const advice = topicId ? 'Reveja as explicações da unidade e tente de novo.' : 'Respire e tente de novo.';
  const reread = topicId ? `<button class="btn btn-secondary" data-action="open-study" data-topic="${topicId}">Rever as explicações</button>` : '';
  return `
    <div class="result">
      <img class="result-mascot sad" src="icons/mascot.webp" alt="" width="200" height="200">
      <h1>Acabaram as vidas</h1>
      <p class="muted">${advice} Suas respostas já estão salvas para revisão.</p>
      <button class="btn btn-primary" data-action="retry-lesson">Tentar de novo</button>
      ${reread}
      <button class="btn btn-ghost" data-action="go-path">Voltar para a trilha</button>
    </div>`;
}

function reviewCard(dueCount, seenCount) {
  if (dueCount > 0) {
    return `<h1>${dueCount} ${dueCount === 1 ? 'pergunta para revisar' : 'perguntas para revisar'}</h1>
       <p class="muted">Revise hoje: é no dia certo que a resposta fixa na memória.</p>
       <button class="btn btn-primary" data-action="start-review">Revisar agora</button>`;
  }
  if (seenCount === 0) {
    return `<h1>Nada para revisar ainda</h1>
       <p class="muted">As perguntas que você responde na trilha voltam aqui no dia certo de revisar.</p>
       <button class="btn btn-primary" data-action="go-path">Ir para a trilha</button>`;
  }
  return `<h1>Nada para revisar hoje</h1>
       <p class="muted">Treine as perguntas mais fracas enquanto nenhuma revisão vence. Acerto adiantado não muda a data da revisão.</p>
       <button class="btn btn-primary" data-action="start-practice">Praticar as mais fracas</button>`;
}

export function reviewView({ dueCount, seenCount, units, progress }) {
  const guides = units
    .map((unit) => `
      <button class="row" data-action="open-library" data-topic="${unit.topic.id}" data-from="review" style="--accent:${unit.accent}">
        <span class="row-icon" aria-hidden="true">${unit.topic.icon}</span>
        <span class="row-text"><b>${escapeHtml(unit.topic.title)}</b><span>${masteredCount(unit.topic.questions, progress.cards)}/${unit.topic.questions.length} dominadas</span></span>
        <span class="row-chevron" aria-hidden="true">${ICONS.forward}</span>
      </button>`)
    .join('');
  return `
    <section class="card hero-card">${reviewCard(dueCount, seenCount)}</section>
    <button class="row" data-action="nav" data-screen="glossary" style="--accent:var(--primary)">
      <span class="row-icon icon-book" aria-hidden="true">${ICONS.book}</span>
      <span class="row-text"><b>Glossário</b><span>Os termos da área em palavras simples</span></span>
      <span class="row-chevron" aria-hidden="true">${ICONS.forward}</span>
    </button>
    <section class="group">
      <h2 class="section-title">Guias de respostas</h2>
      <div class="rows">${guides}</div>
    </section>`;
}

export function glossaryView({ entries }) {
  const items = entries.map(([term, meaning]) => `<div class="glossary-item library-item" data-searchable><dt>${escapeHtml(termLabel(term))}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join('');
  return `
    <button class="btn-back" data-action="nav" data-screen="review">${ICONS.back}Revisar</button>
    <header class="page-head"><h1>Glossário</h1><p class="muted">Os termos da área em palavras simples. Nos estudos e nas perguntas, toque numa palavra sublinhada para ver a explicação.</p></header>
    <input class="library-search" type="search" data-input="library-search" placeholder="Buscar em ${entries.length} termos…" aria-label="Buscar termos" enterkeyhint="search">
    ${SEARCH_STATUS}
    <dl class="glossary">${items}</dl>`;
}

export function libraryView({ unit, progress, from = 'path' }) {
  const items = unit.topic.questions
    .map((question) => {
      const box = progress.cards[question.id]?.box ?? 0;
      const body = question.type === 'choice'
        ? `<p><b>Resposta:</b> ${escapeHtml(question.options[question.correct])}</p>${renderRichText(linkTerms(question.explanation))}`
        : renderRichText(linkTerms(question.answer));
      return `
        <details class="panel library-item">
          <summary><span class="level-tag"><span class="level level-${box}" aria-hidden="true"></span>Nível ${box}/5</span><span data-searchable>${escapeHtml(question.prompt)}</span></summary>
          <div class="rich">${body}</div>
        </details>`;
    })
    .join('');
  return `
    <button class="btn-back" data-action="nav" data-screen="${from}">${ICONS.back}${BACK_LABELS[from] ?? 'Trilha'}</button>
    <header class="unit-banner static" style="--accent:${unit.accent}">
      <div><p class="unit-kicker">Guia de respostas</p><h1>${escapeHtml(unit.topic.title)}</h1><p class="unit-desc">${escapeHtml(unit.topic.description)}</p></div>
    </header>
    <input class="library-search" type="search" data-input="library-search" placeholder="Buscar nas ${unit.topic.questions.length} perguntas…" aria-label="Buscar perguntas do guia" enterkeyhint="search">
    ${SEARCH_STATUS}
    <div class="library">${items}</div>`;
}

function lessonsHint(goal) {
  const lessons = Math.max(1, Math.round(goal / XP_PER_LESSON));
  return `${lessons} ${lessons === 1 ? 'lição' : 'lições'}`;
}

export function profileView({ progress, totalQuestions, allQuestions }) {
  const goalOptions = DAILY_GOAL_OPTIONS.map(
    (goal) => `<option value="${goal}" ${goal === progress.settings.dailyGoal ? 'selected' : ''}>${goal} XP · ${lessonsHint(goal)}</option>`,
  ).join('');
  const mastered = masteredCount(allQuestions, progress.cards);
  const lessonsDone = Object.keys(progress.lessons).length;
  // Streak and total XP already sit in the top strip (or the desktop side panel), so they are not repeated here.
  const stats = [
    ['best', formatNumber(progress.stats.streak.best ?? 0), 'Recorde de dias', ''],
    ['lessons', formatNumber(lessonsDone), lessonsDone === 1 ? 'Lição concluída' : 'Lições concluídas', ''],
    ['mastered', `${formatNumber(mastered)}/${formatNumber(totalQuestions)}`, 'Perguntas dominadas', progressBar(mastered, totalQuestions, 'Perguntas dominadas')],
  ]
    .map(([icon, value, label, extra]) => `<div class="stat-card"><span class="stat-icon icon-${icon}">${ICONS[icon]}</span><b>${value}</b><span class="stat-label">${label}</span>${extra}</div>`)
    .join('');
  return `
    <section class="profile-head">
      <img src="icons/mascot.webp" alt="" width="88" height="88">
      <h1>Seu progresso</h1>
    </section>
    <div class="stat-grid">${stats}</div>
    <section class="group">
      <h2 class="section-title">Preferências</h2>
      <div class="card settings-row">
        <label class="setting"><span>Meta diária</span><select data-action="set-goal">${goalOptions}</select></label>
        <label class="setting"><span>Sons</span><input type="checkbox" class="switch" data-action="toggle-sound" ${progress.settings.sound ? 'checked' : ''}></label>
      </div>
    </section>
    <section class="group">
      <h2 class="section-title">Backup</h2>
      <div class="card settings">
        <p class="muted">Exporte para continuar em outro aparelho: o progresso fica só neste navegador. Lá, use Importar com o arquivo .json baixado.</p>
        <div class="button-row">
          <button class="btn btn-secondary" data-action="export">Exportar</button>
          <label class="btn btn-secondary">Importar…<input type="file" accept="application/json,.json" data-action="import" class="sr-only"></label>
        </div>
      </div>
    </section>
    <section class="group">
      <h2 class="section-title">Apagar dados</h2>
      <div class="card danger-zone">
        <p class="muted">Remove XP, sequência e revisões deste aparelho.</p>
        <button class="btn btn-danger-ghost" data-action="reset" ${hasProgress(progress) ? '' : 'disabled'}>Apagar tudo…</button>
      </div>
    </section>`;
}
