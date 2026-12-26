import { formatNumber } from './views/ui.js';

export function downloadProgress(progress, day) {
  const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `ai-engineer-dojo-progresso-${day}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function progressSummary({ stats, lessons }) {
  const count = Object.keys(lessons).length;
  return `${formatNumber(stats.xp)} XP e ${formatNumber(count)} ${count === 1 ? 'lição' : 'lições'}`;
}
