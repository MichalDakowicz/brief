import type { Change, Folder, Project, Snapshot } from '@brief/core';
import { noArtColumns, validProjectArtwork, type ArtColumns, type ProjectArtwork } from './projectArtworkValue.ts';
import { projectInsertion } from './projectOrder.ts';
import { shelfChangePlan, type ShelfPlan } from './shelfMutationPlan.ts';
export type ProjectDraft = {
  id: string;
  base: Project | null;
  baseArt: ProjectArtwork | null;
  baseColours: string[];
  name: string;
  color: string;
  icon: string;
  pinned: boolean;
  path: string;
  url: string;
  shelf: string;
  folderId: string | null;
  art: ProjectArtwork | null;
  customColours: string[];
};
export type FolderDraft = { id: string; base: Folder; name: string; pinned: boolean; shelf: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function projectColours(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value
            .filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
            .map((c) => c.toUpperCase()),
        ),
      ].slice(-3)
    : [];
}
export function validProjectDraft(value: unknown): value is ProjectDraft {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<ProjectDraft>;
  return (
    ['id', 'name', 'color', 'icon', 'path', 'url', 'shelf'].every(
      (k) => typeof d[k as keyof ProjectDraft] === 'string',
    ) &&
    typeof d.pinned === 'boolean' &&
    Array.isArray(d.customColours) &&
    Array.isArray(d.baseColours) &&
    d.customColours.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) &&
    d.baseColours.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) &&
    (d.art === null || validProjectArtwork(d.art)) &&
    (d.baseArt === null || validProjectArtwork(d.baseArt)) &&
    (d.folderId === null || typeof d.folderId === 'string') &&
    (d.base === null || (!!d.base && d.base.id === d.id))
  );
}
export function validFolderDraft(value: unknown): value is FolderDraft {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<FolderDraft>;
  return (
    typeof d.id === 'string' &&
    typeof d.name === 'string' &&
    typeof d.shelf === 'string' &&
    typeof d.pinned === 'boolean' &&
    !!d.base &&
    d.base.id === d.id
  );
}
function changedField(current: unknown, base: unknown, value: unknown, name: string) {
  if (!same(current, base) && !same(current, value))
    throw new Error(name + ' changed in another view · reopen this editor');
}
export function projectSavePlan(
  data: Snapshot,
  userId: string,
  draft: ProjectDraft,
  uploaded: ArtColumns = noArtColumns,
): ShelfPlan {
  if (!draft.name.trim()) throw new Error('give the project a name');
  if (!/^#[0-9a-f]{6}$/i.test(draft.color)) throw new Error('choose a six-digit colour');
  const current = data.projects.find((p) => p.id === draft.id),
    base = draft.base;
  if (base && !current) throw new Error('project removed · your draft is still here');
  const values = {
    name: draft.name.trim(),
    color: draft.color,
    icon: draft.icon,
    pinned: draft.pinned,
    repo_path: draft.path.trim() || null,
    repo_url: draft.url.trim() || null,
    shelf_id: draft.shelf,
  };
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    const before = base?.[key as keyof Project];
    if (!base || !same(value, before)) {
      if (base) changedField(current?.[key as keyof Project], before, value, key.replace('repo_', ''));
      patch[key] = value;
    }
  }
  const destination = String(patch.shelf_id ?? current?.shelf_id ?? draft.shelf);
  if (!data.shelves.some((s) => s.id === destination)) throw new Error('shelf removed · choose a shelf');
  let folderId = current ? current.folder_id : draft.folderId;
  if (base && destination !== base.shelf_id && patch.shelf_id) {
    changedField(current?.folder_id, base.folder_id, null, 'folder');
    folderId = null;
    patch.folder_id = null;
  }
  if (!base) patch.folder_id = folderId;
  if (folderId && !data.folders.some((f) => f.id === folderId && f.shelf_id === destination))
    throw new Error('folder moved or removed · reopen this editor');
  if (!base && current) {
    if (Object.entries(patch).some(([key, value]) => !same(current[key as keyof Project], value)))
      throw new Error('this project was already created · reopen it from the shelf');
    for (const key of Object.keys(patch)) delete patch[key];
  }
  const created = !base && !current,
    changes: Change[] = [];
  if (created) {
    const insertion = projectInsertion(
      data.projects.filter((p) => p.shelf_id === destination && p.folder_id === folderId),
    );
    changes.push({
      table: 'projects',
      verb: 'upsert',
      row: {
        id: draft.id,
        ...values,
        folder_id: folderId,
        position: insertion.position,
        view: 'state',
        folded_sections: [],
        ...(draft.art ? uploaded : noArtColumns),
      },
    });
    changes.push(...insertion.updates.map((row) => ({ table: 'projects' as const, verb: 'update' as const, row })));
  } else if (Object.keys(patch).length) {
    if (patch.folder_id !== undefined || patch.shelf_id !== undefined)
      patch.position =
        Math.max(
          -1,
          ...data.projects
            .filter((p) => p.id !== draft.id && p.shelf_id === destination && p.folder_id === folderId)
            .map((p) => p.position),
        ) + 1;
    changes.push({ table: 'projects', verb: 'update', row: { id: draft.id, ...patch } });
  }
  if (base && !same(draft.art, draft.baseArt)) {
    const next = draft.art ? uploaded : noArtColumns;
    const before = Object.fromEntries(Object.keys(noArtColumns).map((k) => [k, base[k as keyof Project]]));
    const now = Object.fromEntries(Object.keys(noArtColumns).map((k) => [k, current?.[k as keyof Project]]));
    changedField(now, before, next, 'artwork');
    changes.push({ table: 'projects', verb: 'update', row: { id: draft.id, ...next } });
  }
  const domain = shelfChangePlan(data, changes),
    settings = data.user_settings[0];
  const additions = projectColours(draft.customColours).filter((c) => !projectColours(draft.baseColours).includes(c));
  if (additions.length)
    changes.push({
      table: 'user_settings',
      verb: settings ? 'update' : 'upsert',
      key: 'user_id',
      row: {
        user_id: userId,
        project_colours: projectColours([...projectColours(settings?.project_colours), ...additions]),
      },
    });
  // Recent colours stay available after undo; artwork reverts with the project row.
  return { changes, undo: domain.undo };
}
export function folderSavePlan(data: Snapshot, draft: FolderDraft): ShelfPlan {
  const current = data.folders.find((f) => f.id === draft.id);
  if (!current) throw new Error('folder removed · your draft is still here');
  if (!draft.name.trim()) throw new Error('give the folder a name');
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries({ name: draft.name.trim(), pinned: draft.pinned, shelf_id: draft.shelf }))
    if (!same(value, draft.base[key as keyof Folder])) {
      changedField(current[key as keyof Folder], draft.base[key as keyof Folder], value, key);
      patch[key] = value;
    }
  const shelf = String(patch.shelf_id ?? current.shelf_id);
  if (!data.shelves.some((s) => s.id === shelf)) throw new Error('shelf removed · choose a shelf');
  const changes: Change[] = Object.keys(patch).length
    ? [{ table: 'folders', verb: 'update', row: { id: draft.id, ...patch } }]
    : [];
  const children = data.projects.filter((p) => p.folder_id === current.id);
  if (patch.shelf_id)
    changes.push(
      ...children.map((p) => ({
        table: 'projects' as const,
        verb: 'update' as const,
        row: { id: p.id, shelf_id: shelf, folder_id: current.id },
      })),
    );
  const plan = shelfChangePlan(data, changes);
  return {
    changes: plan.changes,
    undo: (now) => {
      if (
        patch.shelf_id &&
        !same(
          now.projects
            .filter((p) => p.folder_id === current.id)
            .map((p) => p.id)
            .sort(),
          children.map((p) => p.id).sort(),
        )
      )
        throw new Error('folder contents changed · review them before undoing');
      return plan.undo(now);
    },
  };
}
