// The texts of every dialog, in one place: the app asks with them and catalogo.html shows them.
import { progressSummary } from '../backup.js';
import { formatNumber } from './ui.js';

export const quitLessonDialog = () => ({
  title: 'Sair da lição?',
  body: 'Suas respostas já ficam salvas para revisão. O XP desta lição só conta se você terminar.',
  confirmLabel: 'Sair',
  cancelLabel: 'Continuar lição',
});

export function eraseDialog(progress, onExport) {
  const streak = progress.stats.streak.count ?? 0;
  return {
    title: 'Apagar todo o progresso?',
    body: `Somem deste aparelho: ${progressSummary(progress)}, a sequência de ${formatNumber(streak)} ${streak === 1 ? 'dia' : 'dias'} e as revisões marcadas. Não dá para desfazer.`,
    confirmLabel: 'Apagar tudo',
    cancelLabel: 'Manter progresso',
    danger: true,
    extra: { label: 'Exportar antes', run: onExport },
  };
}

export const importErrorDialog = (fileName, reason) => ({
  title: 'Não foi possível importar',
  body: `“${fileName}”: ${reason}`,
  confirmLabel: 'Entendi',
});

export const replaceDialog = (current, imported) => ({
  title: 'Substituir o progresso deste aparelho?',
  body: `Agora: ${progressSummary(current)}. No arquivo: ${progressSummary(imported)}. O progresso atual é trocado pelo do arquivo.`,
  confirmLabel: 'Substituir progresso',
  cancelLabel: 'Cancelar importação',
  danger: true,
});

export const unreadableDialog = () => ({
  title: 'Não deu para ler o progresso salvo',
  body: 'O app começou do zero neste aparelho. Se tiver um backup, importe-o em Perfil. Uma cópia dos dados antigos ficou guardada no navegador.',
  confirmLabel: 'Entendi',
});

export const SAVE_FAILED = 'O navegador não deixou salvar o progresso. Exporte em Perfil antes de fechar.';
