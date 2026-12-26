import { escapeHtml } from '../rich-text.js';
import { currentStreak, dailyXp } from '../srs.js';

export const ICONS = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6L8.5 12l6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C6 16.4 2.5 13 2.5 8.8A5.2 5.2 0 0112 6a5.2 5.2 0 019.5 2.8C21.5 13 18 16.4 12 21z" fill="currentColor"/></svg>',
  forward: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
  book: '<svg viewBox="0 1 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  path: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="5" r="3" fill="currentColor"/><circle cx="17" cy="12" r="3" fill="currentColor"/><circle cx="7" cy="19" r="3" fill="currentColor"/><path d="M9.5 6.5l5 4M14.5 13.5l-5 4" stroke="currentColor" stroke-width="2"/></svg>',
  review: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 11-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  profile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.5 21c1.2-4.4 4.4-6.5 8.5-6.5s7.3 2.1 8.5 6.5" fill="currentColor"/></svg>',
  streak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.2c.4 3-1 4.8-2.6 6.6C8.3 10.7 6.5 12.6 6.5 15.4A5.6 5.6 0 0012 21a5.6 5.6 0 005.5-5.6c0-2.3-1.1-4-2.3-5.2.1 1.6-.5 2.8-1.6 3.4.5-4.3-.4-8.6-1-11.4z" fill="currentColor"/></svg>',
  xp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2L4.5 13.5h6.2L9.8 22l9.2-11.8h-6.3z" fill="currentColor"/></svg>',
  goal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
  best: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v4.5a5 5 0 01-10 0zM7 5H3.5c0 3 1.5 4.6 3.8 4.9M17 5h3.5c0 3-1.5 4.6-3.8 4.9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 12.5V17M8 21h8l-1-4H9z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  mastered: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L1.5 9 12 14l10.5-5z" fill="currentColor"/><path d="M5.5 11.2V16c0 1.6 3 3.5 6.5 3.5s6.5-1.9 6.5-3.5v-4.8L12 14.3z" fill="currentColor"/><path d="M21.5 9.5V15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  lessons: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const NUMBER = new Intl.NumberFormat('pt-BR');
export const formatNumber = (value) => NUMBER.format(value);

export function progressBar(value, max, label, className = '') {
  const percent = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return `<div class="bar ${className}" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>`;
}

function dayStats(progress, today) {
  return {
    goal: progress.settings.dailyGoal,
    todayXp: dailyXp(progress.stats, today),
    streak: currentStreak(progress.stats, today),
  };
}

export function topBar(progress, today) {
  const { goal, todayXp, streak } = dayStats(progress, today);
  return `
    <header class="topbar">
      <span class="stat streak ${streak > 0 ? 'lit' : ''}">${ICONS.streak}<b data-testid="streak">${formatNumber(streak)}</b><span class="sr-only"> dias seguidos</span></span>
      <span class="stat xp">${ICONS.xp}<b data-testid="xp">${formatNumber(progress.stats.xp)}</b><span class="sr-only"> XP no total</span></span>
      <span class="stat goal"><span class="icon-goal">${ICONS.goal}</span><span class="sr-only">Meta de hoje: </span><b>${formatNumber(todayXp)}/${formatNumber(goal)}</b><span class="sr-only"> XP</span>${progressBar(todayXp, goal, 'Meta diária', 'goal-bar')}</span>
    </header>`;
}

// Desktop (>= 1200px) shows the day's numbers in a right column instead of the top strip.
function sidePanel(progress, today) {
  const { goal, todayXp, streak } = dayStats(progress, today);
  const left = Math.max(0, goal - todayXp);
  return `
    <aside class="side-panel" aria-label="Seu dia">
      <div class="side-stats">
        <span class="stat streak ${streak > 0 ? 'lit' : ''}">${ICONS.streak}<b>${formatNumber(streak)}</b><span class="sr-only"> dias seguidos</span></span>
        <span class="stat xp">${ICONS.xp}<b>${formatNumber(progress.stats.xp)}</b><span class="sr-only"> XP no total</span></span>
      </div>
      <section class="card">
        <h2>Meta de hoje</h2>
        <div class="side-goal"><span class="icon-goal">${ICONS.goal}</span>${progressBar(todayXp, goal, 'Meta diária', 'goal-bar')}<b>${formatNumber(todayXp)}/${formatNumber(goal)} XP</b></div>
        <p class="muted">${left === 0 ? 'Meta cumprida. A sequência de hoje está garantida.' : `Faltam ${formatNumber(left)} XP; uma lição completa rende cerca de 45.`}</p>
      </section>
    </aside>`;
}

const NAV_ITEMS = [
  { screen: 'path', label: 'Trilha', icon: 'path' },
  { screen: 'review', label: 'Revisar', icon: 'review' },
  { screen: 'profile', label: 'Perfil', icon: 'profile' },
];

export function navBar(activeScreen, dueCount) {
  const items = NAV_ITEMS.map(({ screen, label, icon }) => {
    const badge = screen === 'review' && dueCount > 0 ? `<span class="badge">${dueCount}</span>` : '';
    const current = screen === activeScreen ? 'aria-current="page"' : '';
    return `<button class="nav-item" data-action="nav" data-screen="${screen}" ${current}>${ICONS[icon]}<span>${label}</span>${badge}</button>`;
  }).join('');
  return `
    <nav class="navbar" aria-label="Navegação principal">
      <div class="brand"><img src="icons/mascot.webp" alt="" width="40" height="40"><span>AI Dojo</span></div>
      ${items}
    </nav>`;
}

export function appShell({ progress, today, activeScreen, dueCount, content }) {
  return `
    <div class="shell">
      ${navBar(activeScreen, dueCount)}
      <div class="shell-main">
        ${topBar(progress, today)}
        <main class="screen">${content}</main>
      </div>
      ${sidePanel(progress, today)}
    </div>`;
}
