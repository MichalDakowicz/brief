import { orderBefore, orderStep } from '../../lib/order';
import type { Project } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { ProjectEditor } from './ProjectEditor';
export function ProjectTile({ project: p }: { project: Project }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    folders = store.data.folders.filter((f) => f.shelf_id === p.shelf_id);
  const edit = (project: Project) =>
    ui.dialog({ title: 'project', wide: true, body: <ProjectEditor project={project} /> });
  const projectMenu = (p: Project, x: number, y: number) =>
    ui.menu(
      p.name,
      [
        { label: 'open', action: () => nav.open('/projects/' + p.id, p.name) },
        { label: 'open beside', action: () => nav.open('/projects/' + p.id, p.name, { beside: true }) },
        { label: 'edit', detail: 'e', action: () => edit(p) },
        {
          label: p.pinned ? 'unpin' : 'pin',
          icon: 'pin',
          action: () => store.mutate('projects', 'update', { id: p.id, pinned: !p.pinned }),
        },
        {
          label: 'move to shelf',
          items: store.data.shelves.map((s) => ({
            label: s.name,
            action: () => store.mutate('projects', 'update', { id: p.id, shelf_id: s.id, folder_id: null }),
          })),
        },
        {
          label: 'move to folder',
          items: [
            { label: 'out of folder', action: () => store.mutate('projects', 'update', { id: p.id, folder_id: null }) },
            ...folders.map((f) => ({
              label: f.name,
              action: () => store.mutate('projects', 'update', { id: p.id, folder_id: f.id }),
            })),
          ],
        },
        {
          label: 'drop project',
          danger: true,
          action: async () => {
            if (await ui.confirm('drop ' + p.name + '?', 'its briefs return to the inbox.')) {
              const undo = await store.defer([{ table: 'projects', verb: 'delete', row: { id: p.id } }]);
              ui.toast('project dropped', undo);
            }
          },
        },
      ],
      { x, y },
    );
  return (
    <div
      className="project-tile"
      role="gridcell"
      key={p.id}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('application/project', p.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('application/project');
        if (id && id !== p.id)
          void store
            .transact([
              { table: 'projects', verb: 'update', row: { id, shelf_id: p.shelf_id, folder_id: p.folder_id } },
              ...orderBefore(
                store.data.projects.filter(
                  (row) => (row.folder_id === p.folder_id && row.shelf_id === p.shelf_id) || row.id === id,
                ),
                [id],
                p.id,
              ).map((row) => ({ table: 'projects' as const, verb: 'update' as const, row })),
            ])
            .catch(ui.report);
        const briefIds = e.dataTransfer.getData('application/brief');
        if (briefIds)
          void store
            .transact(
              (JSON.parse(briefIds) as string[]).map((id) => ({
                table: 'briefs',
                verb: 'update',
                row: { id, project_id: p.id },
              })),
            )
            .catch(ui.report);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        projectMenu(p, e.clientX, e.clientY);
      }}
    >
      <button
        className="tile-main"
        onClick={() => nav.open('/projects/' + p.id, p.name)}
        onKeyDown={(e) => {
          if (e.key === 'e') edit(p);
          if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.preventDefault();
            void store
              .transact(
                orderStep(
                  store.data.projects.filter((row) => row.folder_id === p.folder_id && row.shelf_id === p.shelf_id),
                  p.id,
                  e.key === 'ArrowRight' ? 1 : -1,
                ).map((row) => ({ table: 'projects', verb: 'update', row })),
              )
              .catch(ui.report);
          }
        }}
      >
        <div className="project-art" style={{ background: p.color }}>
          <Icon name={p.icon} size={54} />
          {store.data.briefs.some((b) => b.project_id === p.id && b.state === 'blocked') && (
            <span className="tile-badge">
              {store.data.briefs.filter((b) => b.project_id === p.id && b.state === 'blocked').length}
            </span>
          )}
        </div>
        <strong>{p.name}</strong>
        <small>{store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length} briefs</small>
      </button>
      <button
        className="tile-more"
        aria-label={p.name + ' options'}
        onClick={(e) => projectMenu(p, e.clientX, e.clientY)}
      >
        <Icon name="more" size={18} />
      </button>
    </div>
  );
}
