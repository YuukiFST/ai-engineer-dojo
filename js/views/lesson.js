import { escapeHtml, renderRichText } from '../rich-text.js';
import { ICONS, progressBar } from './ui.js';

const FEEDBACK_TITLE = { good: 'Mandou bem!', partial: 'Quase lá!', bad: 'Não foi dessa vez' };
const COMBO_MIN = 3;

function promptHeader(question, topic, session) {
  const kind = question.type === 'choice' ? 'Escolha a resposta certa' : 'Responda como numa entrevista';
  return `
    <p class="lesson-kicker">${session.isRetry ? '<span class="retry-tag">Revisão de erro</span>' : ''}<span class="kicker-icon" aria-hidden="true">${topic.icon}</span>${escapeHtml(topic.title)} · ${kind}</p>
    <div class="prompt-row">
      <img class="prompt-mascot" src="icons/mascot.webp" alt="" width="88" height="88">
      <h1 class="prompt-bubble" data-testid="prompt">${escapeHtml(question.prompt)}</h1>
    </div>`;
}

function choiceOptions(question, session) {
  const answered = session.phase === 'feedback';
  const tabStop = Math.max(0, session.selectedOption ?? 0);
  return `<div class="options" role="radiogroup" aria-label="Opções">${question.options
    .map((option, index) => {
      let state = index === session.selectedOption ? 'selected' : '';
      if (answered && index === question.correct) state = 'correct';
      else if (answered && index === session.selectedOption) state = 'wrong';
      return `<button class="option ${state}" role="radio" aria-checked="${index === session.selectedOption}" tabindex="${index === tabStop ? 0 : -1}" data-action="select-option" data-index="${index}" ${answered ? 'disabled' : ''}>
          <kbd class="option-key">${index + 1}</kbd><span>${escapeHtml(option)}</span></button>`;
    })
    .join('')}</div>`;
}

function openAnswer(session) {
  return `
    <label class="field-label" for="draft">Sua resposta <span class="muted">(opcional, mas escrever ajuda a fixar)</span></label>
    <textarea id="draft" data-input="draft" rows="6" placeholder="Explique com suas palavras…" autocapitalize="sentences">${escapeHtml(session.draft)}</textarea>`;
}

function openReveal(question, session) {
  const locked = session.phase === 'feedback';
  const points = question.keyPoints
    .map((point, index) => {
      const checked = session.checkedPoints.includes(index);
      return `<button class="keypoint ${checked ? 'checked' : ''}" role="checkbox" aria-checked="${checked}" data-action="toggle-point" data-index="${index}" ${locked ? 'disabled' : ''}>
          <span class="tick">${ICONS.check}</span><span>${escapeHtml(point)}</span></button>`;
    })
    .join('');
  const draft = session.draft.trim()
    ? `<details class="panel"><summary>Sua resposta</summary><p class="pre">${escapeHtml(session.draft)}</p></details>`
    : '';
  const followUp = question.followUp
    ? `<p class="follow-up"><b>Follow-up do entrevistador:</b> ${escapeHtml(question.followUp)}</p>`
    : '';
  return `
    <h2 class="section-title">Marque o que você cobriu</h2>
    <div class="keypoints">${points}</div>
    ${draft}
    <details class="panel" ${locked ? 'open' : ''}><summary>Resposta modelo</summary><div class="rich">${renderRichText(question.answer)}</div></details>
    ${followUp}`;
}

function answerFooter(question, session) {
  if (question.type === 'choice') {
    const disabled = session.selectedOption === null ? 'disabled' : '';
    return `<button class="btn btn-primary" data-action="check" ${disabled}>Verificar</button>`;
  }
  if (session.phase === 'answer') {
    return `<button class="btn btn-ghost" data-action="dont-know">Não sei</button>
      <button class="btn btn-primary" data-action="reveal">Ver resposta</button>`;
  }
  return `<button class="btn btn-primary" data-action="check">Verificar · ${session.checkedPoints.length}/${question.keyPoints.length}</button>`;
}

function feedbackFooter(question, session) {
  const tone = session.lastOutcome;
  let detail = '';
  if (question.type === 'choice' && tone === 'bad') {
    detail = `<p class="feedback-answer"><b>Resposta certa:</b> ${escapeHtml(question.options[question.correct])}</p>`;
  }
  if (question.type === 'open') {
    detail = `<p class="feedback-answer">Você cobriu ${session.checkedPoints.length} de ${question.keyPoints.length} pontos.</p>`;
  }
  const explanation = question.type === 'choice' ? `<div class="rich feedback-rich">${renderRichText(question.explanation)}</div>` : '';
  const combo = tone === 'good' && session.combo >= COMBO_MIN ? `<span class="combo">🔥 ${session.combo} seguidas!</span>` : '';
  const heart = tone === 'bad' ? '<span class="heart-loss">−1 ❤️</span>' : '';
  return `
    <div class="feedback-body" tabindex="0" role="region" aria-label="Resultado e explicação">
      <div class="feedback-head">
        <span class="feedback-icon">${tone === 'bad' ? ICONS.cross : ICONS.check}</span>
        <h2 data-testid="feedback" tabindex="-1">${FEEDBACK_TITLE[tone]}</h2>
        <span class="feedback-xp">+${session.lastXp} XP</span>${combo}${heart}
      </div>
      ${detail}${explanation}
    </div>
    <button class="btn btn-${tone}" data-action="next">Continuar</button>`;
}

export function lessonView({ session, topicsById }) {
  const question = session.queue[session.index];
  const topic = topicsById[question.topicId];
  let body;
  if (question.type === 'choice') body = choiceOptions(question, session);
  else body = session.phase === 'answer' ? openAnswer(session) : openReveal(question, session);
  const inFeedback = session.phase === 'feedback';

  return `
    <div class="lesson">
      <header class="lesson-top">
        <button class="btn-icon" data-action="quit" aria-label="Sair da lição">${ICONS.cross}</button>
        ${progressBar(session.index + (inFeedback ? 1 : 0), session.queue.length, 'Progresso da lição', 'lesson-bar')}
        <span class="hearts"><span aria-hidden="true">❤️</span><b>${session.hearts}</b><span class="sr-only"> vidas</span></span>
      </header>
      <main class="lesson-body">
        ${promptHeader(question, topic, session)}
        ${body}
      </main>
      <footer class="lesson-footer ${inFeedback ? `feedback ${session.lastOutcome}` : ''}">
        <div class="footer-inner">${inFeedback ? feedbackFooter(question, session) : answerFooter(question, session)}</div>
      </footer>
    </div>`;
}
