import { projectAgentPrompt, type Project } from '@brief/core';
import { ProjectTileIndicators } from '@brief/ui';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { ProjectEditor } from './ProjectEditor';
import { ProjectGlyph } from './ProjectGlyph';
import { Artwork } from './ProjectArtwork';
import { useProjectArtwork } from './projectArtStorage';
import { fileDraggedBriefs } from '../capture/fileDraggedBriefs';
import { applyShelfMove, shelfStepTarget } from './shelfMove';
import { useExport } from '../briefs/useExport';
export function ProjectTile({ project: p, fresh = false }: { project: Project; fresh?: boolean }) {
  const exportFiles = useExport();
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    art = useProjectArtwork(p);
  const edit = (project: Project) =>
    ui.dialog({ title: 'project', wide: true, body: <ProjectEditor project={project} /> });
  const changeProject = async (patch: Partial<Project>, label: string) => {
    const before = Object.fromEntries(Object.keys(patch).map((key) => [key, p[key as keyof Project]]));
    await store.mutate('projects', 'update', { id: p.id, ...patch });
    ui.toast(label, () => void store.mutate('projects', 'update', { id: p.id, ...before }).catch(ui.report));
  };
  const drop = async () => {
    if (await ui.confirm('drop ' + p.name + '?', 'its briefs return to the inbox.')) {
      const undo = await store.defer([{ table: 'projects', verb: 'delete', row: { id: p.id } }]);
      ui.toast('project dropped', undo);
    }
  };
  const projectMenu = (p: Project, x: number, y: number) =>
    ui.menu(
      p.name,
      [
        { label: 'open', detail: 'enter', action: () => nav.open('/projects/' + p.id, p.name) },
        {
          label: 'open in a new tab',
          detail: 'ctrl click',
          action: () => nav.open('/projects/' + p.id, p.name, { newTab: true }),
        },
        {
          label: 'open beside',
          detail: 'ctrl enter',
          action: () => nav.open('/projects/' + p.id, p.name, { beside: true }),
        },
        { label: 'edit project…', detail: 'e', action: () => edit(p) },
        {
          label: 'move to a shelf',
          items: store.data.shelves.map((s) => ({
            label: s.name,
            icon: 'folder',
            checked: p.shelf_id === s.id,
            action: () => changeProject({ shelf_id: s.id, folder_id: null }, 'moved to ' + s.name),
          })),
        },
        {
          label: p.pinned ? 'unpin' : 'pin',
          action: () => changeProject({ pinned: !p.pinned }, p.pinned ? 'unpinned' : 'pinned'),
        },
        {
          label: 'copy a prompt',
          action: async () => {
            await navigator.clipboard.writeText(projectAgentPrompt(p));
            ui.toast('prompt copied · paste it into an agent with Brief MCP');
          },
        },
        {
          label: 'export…',
          action: () => exportFiles({ type: 'project', id: p.id }),
        },
        {
          label: 'drop project',
          danger: true,
          detail: 'del',
          separatorBefore: true,
          action: drop,
        },
      ],
      {
        x,
        y,
        variant: 'shelf',
        detail: `${store.data.shelves.find((s) => s.id === p.shelf_id)?.name ?? 'projects'} · ${store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length} briefs${p.pinned ? ' · pinned' : ''}`,
      },
    );
  return (
    <div
      className={'project-tile' + (fresh ? ' new' : '')}
      role="gridcell"
      data-shelf-id={p.id}
      data-shelf-type="project"
      data-shelf-parent={p.folder_id ?? undefined}
      data-shelf-band={p.shelf_id + ':' + (p.folder_id ?? '') + ':' + p.pinned}
      key={p.id}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const briefIds = e.dataTransfer.getData('application/brief');
        if (briefIds)
          void fileDraggedBriefs(store, briefIds, p.id)
            .then((undo) => ui.toast('filed to ' + p.name, () => void undo().catch(ui.report)))
            .catch(ui.report);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        projectMenu(p, e.clientX, e.clientY);
      }}
    >
      <button
        className="tile-main"
        aria-label={
          p.name + ', ' + store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length + ' briefs'
        }
        onClick={(e) => nav.open('/projects/' + p.id, p.name, { beside: e.shiftKey, newTab: e.ctrlKey || e.metaKey })}
        onAuxClick={(e) => {
          if (e.button === 1) {
            e.preventDefault();
            nav.open('/projects/' + p.id, p.name, { newTab: true });
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            nav.open('/projects/' + p.id, p.name, { beside: e.ctrlKey || e.metaKey });
          }
          if (e.key === 'Delete') {
            e.preventDefault();
            void drop();
          }
          if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
            e.preventDefault();
            const box = e.currentTarget.getBoundingClientRect();
            projectMenu(p, box.left, box.bottom + 6);
          }
          if (e.key.toLowerCase() === 'e' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            e.stopPropagation();
            edit(p);
          }
          if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.preventDefault();
            const target = shelfStepTarget(store.data, p.id, e.key === 'ArrowRight' ? 1 : -1);
            if (target)
              void applyShelfMove(store, p.id, target)
                .then((undo) => {
                  if (undo) ui.toast('moved ' + p.name, () => void undo().catch(ui.report));
                })
                .catch(ui.report);
          }
        }}
      >
        <div className="project-art" style={{ background: p.color }}>
          {art ? <Artwork art={art} monochrome={p.art_monochrome !== false} /> : <ProjectGlyph name={p.icon} />}
          <WebProjectTileIndicators pinned={p.pinned} glitches={store.data.briefs.filter((b) => b.project_id === p.id && b.kind === 'glitch' && !b.archived && ['open', 'doing', 'blocked'].includes(b.state)).length} />
        </div>
        <strong>{p.name}</strong>
        <small>{store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length} briefs</small>
      </button>
      <button
        className="tile-more"
        tabIndex={-1}
        aria-label={p.name + ' options'}
        onClick={(e) => projectMenu(p, e.clientX, e.clientY)}
      >
        <Icon name="more" size={18} />
      </button>
    </div>
  );
}

export function WebProjectTileIndicators({ pinned, glitches }: { pinned: boolean; glitches: number }) {
  return <ProjectTileIndicators
    pinned={pinned}
    glitches={glitches}
    renderPin={() => <span className="project-pin"><Icon name="pin" size={12} /></span>}
    renderGlitches={(count) => <span className="tile-badge"><ProjectGlyph name="k-glitch" size={13} />{count}</span>}
  />;
}
