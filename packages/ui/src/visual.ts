import { briefCountLabel } from '@brief/core/briefPresentation';
export { briefCountLabel };

export const visual = {
  pillRadius: 999,
  chipHeight: 32,
  chipIcon: 16,
  chipText: 14,
  chipPadding: 12,
  chipGap: 6,
  selectedBorder: '#A3E63573',
  dropHeight: 44,
  dropGap: 8,
  tileBadgeSize: 22,
  tileBadgeIcon: 12,
  tileBadgeText: 11,
  emptyIcon: 36,
  emptyTitle: 16,
  emptyDetail: 12,
  emptyGap: 8,
} as const;

export function projectTileLabel(name: string, count: number, glitches: number, pinned: boolean) {
  const badge = glitches ? ', ' + glitches + (glitches === 1 ? ' open glitch' : ' open glitches') : '';
  return name + ', ' + briefCountLabel(count) + badge + (pinned ? ', pinned' : '');
}
export const noteCountLabel = (count: number) => count + (count === 1 ? ' note' : ' notes');
export const guessedKindLabel = 'guessed';
export const captureDropLabel = (count: number, busy?: boolean) => busy ? 'dropping…' : count > 1 ? 'drop ' + count : 'drop';

export const dumpSettings = {
  description: 'how a thought is caught, and where it lands',
  raw: { label: 'raw dump by default', help: 'dump opens in many-lines mode, one brief per line' },
  keepProject: { label: 'remember the last project', help: 'the project you filed to stays picked for the next drop' },
  projectView: { label: 'how a project opens', help: 'the view a project shows first' },
  defaultKind: 'default kind',
} as const;

export function searchEmptyCopy(query: string, includeArchive = true) {
  return {
    title: query ? 'nothing for “' + query + '”' : 'nothing matches',
    detail: includeArchive
      ? 'try a shorter word or change the filters · every line, archive included'
      : 'try a shorter word or change the filters · settled briefs left out',
  };
}
