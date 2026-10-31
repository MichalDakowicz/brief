import type { Change, Project, Snapshot } from '@brief/core';
import { planFiling } from './filing.ts';
import { projectInsertion } from '../projects/projectOrder.ts';

export function planCurrentFiling(
  data: Snapshot,
  ids: string[],
  targets: string[],
  id: () => string,
  make?: { name: string; shelfId: string },
) {
  const requested = [...new Set(ids)],
    destinations = [...new Set(targets)];
  const briefs = requested.map((key) => data.briefs.find((b) => b.id === key && !b.archived));
  if (!requested.length || briefs.some((b) => !b)) throw new Error('briefs changed · reopen filing');
  if (data.questions.some((q) => requested.includes(q.brief_id) && !q.answered_at && !q.dismissed_at))
    throw new Error('answer questions first · filing stays open');
  if (destinations.some((key) => !data.projects.some((p) => p.id === key))) throw new Error('project not here');
  const changes: Change[] = [],
    undo: Change[] = [];
  let next = data;
  if (make) {
    const name = make.name.trim();
    if (!name) throw new Error('give the project a name');
    let shelf = data.shelves.find((s) => s.id === make.shelfId);
    if (!shelf && data.shelves.length) throw new Error('shelf not here');
    if (!shelf) {
      shelf = { id: id(), name: 'apps', position: 0 };
      changes.push({ table: 'shelves', verb: 'upsert', row: shelf });
      undo.push({ table: 'shelves', verb: 'delete', row: { id: shelf.id } });
    }
    if (data.projects.some((p) => p.shelf_id === shelf.id && p.name.trim().toLowerCase() === name.toLowerCase()))
      throw new Error('project already exists · choose its chip');
    const siblings = data.projects.filter((p) => p.shelf_id === shelf.id && !p.folder_id);
    const insertion = projectInsertion(siblings);
    const project: Project = {
      id: id(),
      name,
      shelf_id: shelf.id,
      folder_id: null,
      pinned: false,
      icon: 'spark',
      color: '#22D3EE',
      position: insertion.position,
      view: 'state',
      folded_sections: [],
      art_kind: null,
      art_path: null,
      art_original_path: null,
      art_name: null,
      art_crop: null,
      repo_path: null,
      repo_url: null,
    };
    changes.push(
      { table: 'projects', verb: 'upsert', row: project },
      ...insertion.updates.map((row): Change => ({ table: 'projects', verb: 'update', row })),
    );
    undo.unshift(
      { table: 'projects', verb: 'delete', row: { id: project.id } },
      ...insertion.updates.map((row): Change => ({
        table: 'projects',
        verb: 'update',
        row: {
          id: row.id,
          position: siblings.find((p) => p.id === row.id)!.position,
        },
      })),
    );
    destinations.splice(0, destinations.length, project.id);
    next = { ...data, projects: [...data.projects, project] };
  }
  const plan = planFiling(
    next,
    briefs.filter((b) => !!b),
    destinations,
    id,
  );
  return { changes: [...changes, ...plan.changes], undo: [...plan.undo, ...undo] };
}
