import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import type { Change } from '@brief/core';
import { projectMoveChanges, projectReorder } from './projectMoves';
import type { ProjectGroup } from './projectGroups';

export function useProjectMoves(id: string, kind: boolean, groups: ProjectGroup[]) {
  const store = useStore(),
    ui = useUI();
  const apply = async (changes: Change[], message: string) => {
    if (!changes.length) return;
    const restore = changes.map((change): Change => {
      const prior = store.data[change.table].find((b) => b.id === change.row.id)!;
      return {
        ...change,
        row: Object.fromEntries(Object.keys(change.row).map((key) => [key, prior[key as keyof typeof prior]])),
      };
    });
    await store.transact(changes);
    ui.toast(message, () => void store.transact(restore));
  };
  const move = (ids: string[], group: string) => {
    try {
      void apply(
        projectMoveChanges(store.data, id, ids, group, kind, new Date().toISOString()),
        'moved to ' + (groups.find((g) => g.id === group)?.label ?? group),
      ).catch(ui.report);
    } catch (error) {
      ui.report(error);
    }
  };
  const reorder = (group: string, ids: string[], before: string | null) => {
    const visible = groups.find((g) => g.id === group)?.briefs ?? [];
    void apply(
      projectReorder(
        store.data.briefs.filter((b) => b.project_id === id),
        visible,
        ids,
        before,
      ).map((row): Change => ({ table: 'briefs', verb: 'update', row })),
      'brief order changed',
    ).catch(ui.report);
  };
  return { move, reorder };
}
