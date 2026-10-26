import type { Change, Snapshot } from '@brief/core';
import type { StoreValue } from '../../data/storeTypes';
export type ShelfTarget = { id: string; type: 'tile' | 'folder' | 'shelf'; after?: boolean };

export function shelfMove(data: Snapshot, id: string, target: ShelfTarget): Change[] {
  const project = data.projects.find((item) => item.id === id),
    folder = data.folders.find((item) => item.id === id);
  const source = project ?? folder;
  if (!source || id === target.id) return [];
  if (project && target.type !== 'tile') {
    const destination = data.folders.find((item) => item.id === target.id);
    const shelf =
      target.type === 'shelf' ? data.shelves.find((item) => item.id === target.id)?.id : destination?.shelf_id;
    if (!shelf) return [];
    const parent = target.type === 'folder' ? destination!.id : null;
    if (project.shelf_id === shelf && project.folder_id === parent) return [];
    const peers = data.projects.filter((item) => item.shelf_id === shelf && item.folder_id === parent);
    return [
      {
        table: 'projects',
        verb: 'update',
        row: {
          id,
          shelf_id: shelf,
          folder_id: parent,
          pinned: false,
          position: Math.max(-1, ...peers.map((item) => item.position)) + 1,
        },
      },
    ];
  }
  const other = project
    ? data.projects.find((item) => item.id === target.id)
    : data.folders.find((item) => item.id === target.id);
  if (!other || other.shelf_id !== source.shelf_id) return [];
  if (project && 'folder_id' in other && (project.folder_id !== other.folder_id || project.pinned !== other.pinned))
    return [];
  const peers = (
    project
      ? data.projects.filter(
          (item) =>
            item.shelf_id === project.shelf_id &&
            item.folder_id === project.folder_id &&
            item.pinned === project.pinned,
        )
      : data.folders.filter((item) => item.shelf_id === folder!.shelf_id)
  ).sort((a, b) => a.position - b.position);
  const next = peers.filter((item) => item.id !== id),
    at = next.findIndex((item) => item.id === target.id);
  if (at < 0) return [];
  next.splice(at + (target.after ? 1 : 0), 0, source);
  return next.flatMap((item, position) =>
    item.position === position
      ? []
      : [{ table: project ? 'projects' : 'folders', verb: 'update', row: { id: item.id, position } } as Change],
  );
}

export function shelfStepTarget(data: Snapshot, id: string, direction: number): ShelfTarget | undefined {
  const project = data.projects.find((item) => item.id === id),
    folder = data.folders.find((item) => item.id === id);
  const peers = project
    ? data.projects.filter(
        (item) =>
          item.shelf_id === project.shelf_id && item.folder_id === project.folder_id && item.pinned === project.pinned,
      )
    : data.folders.filter((item) => item.shelf_id === folder?.shelf_id);
  peers.sort((a, b) => a.position - b.position);
  const index = peers.findIndex((item) => item.id === id),
    next = peers[index + direction];
  return index >= 0 && next ? { id: next.id, type: 'tile', after: direction > 0 } : undefined;
}

export async function applyShelfMove(store: Pick<StoreValue, 'data' | 'transact'>, id: string, target: ShelfTarget) {
  const changes = shelfMove(store.data, id, target);
  if (!changes.length) return null;
  const before = changes.map((change) => {
    const rows = change.table === 'folders' ? store.data.folders : store.data.projects,
      row = rows.find((item) => item.id === change.row.id)!;
    return {
      ...change,
      row: Object.fromEntries(
        Object.keys(change.row).map((key) => [key, (row as unknown as Record<string, unknown>)[key]]),
      ),
    };
  });
  await store.transact(changes);
  return () => store.transact(before);
}
