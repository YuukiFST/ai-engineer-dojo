import { escapeHtml } from '../rich-text.js';
import { currentStreak, dailyXp } from '../srs.js';

export const ICONS = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  path: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="5" r="3" fill="currentColor"/><circle cx="17" cy="12" r="3" fill="currentColor"/><circle cx="7" cy="19" r="3" fill="currentColor"/><path d="M9.5 6.5l5 4M14.5 13.5l-5 4" stroke="currentColor" stroke-width="2"/></svg>',
  review: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 11-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  profile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.5 21c1.2-4.4 4.4-6.5 8.5-6.5s7.3 2.1 8.5 6.5" fill="currentColor"/></svg>',
};

export function progressBar(value, max, label, className = '') {
  const percent = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return `<div class="bar ${className}" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>`;
}

export function topBar(progress, today) {
  const goal = progress.settings.dailyGoal;
  const todayXp = dailyXp(progress.stats, today);
  const streak = currentStreak(progress.stats, today);
  return `
    <header class="topbar">
      <span class="stat streak ${streak > 0 ? 'lit' : ''}" title="Dias seguidos"><span aria-hidden="true">🔥</span><b data-testid="streak">${streak}</b></span>
      <span class="stat xp" title="XP total"><span aria-hidden="true">⚡</span><b data-testid="xp">${progress.stats.xp}</b></span>
      <span class="stat goal" title="Meta diária de XP"><span aria-hidden="true">🎯</span><b>${todayXp}/${goal}</b>${progressBar(todayXp, goal, 'Meta diária', 'goal-bar')}</span>
    </header>`;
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
      <div class="brand"><img src="icons/icon-192.png" alt="" width="40" height="40"><span>AI Dojo</span></div>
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
    </div>`;
}
