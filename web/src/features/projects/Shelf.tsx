import { useState } from 'react';
import type { Project } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useShelf } from './useShelf';
import { ProjectTile } from './ProjectTile';
import { ProjectEditor } from './ProjectEditor';
import { NameDialog } from './NameDialog';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/Button';
export function Shelf() {
  const store = useStore(),
    ui = useUI(),
    shelf = useShelf(),
    [opened, setOpened] = useState<string[]>([]),
    projects = store.data.projects.filter((p) => p.shelf_id === shelf.id),
    folders = store.data.folders.filter((f) => f.shelf_id === shelf.id);
  const edit = (project?: Project) =>
    ui.dialog({
      title: project ? 'project' : 'new project',
      wide: true,
      body: <ProjectEditor project={project} shelfId={shelf.id} />,
    });
  const tile = (p: Project) => <ProjectTile key={p.id} project={p} />;

  return (
    <div className="shelf-page">
      <header className="page-heading">
        <h1>
          projects <span className="muted">·</span>{' '}
          <button className="text-button" onClick={shelf.menu}>
            {shelf.name}
            <Icon name="down" size={18} />
          </button>
        </h1>
        <div className="row">
          <IconButton name="plus" label="new project" onClick={() => edit()} />
          <IconButton
            name="more"
            label="shelf options"
            onClick={() =>
              ui.menu(shelf.name, [
                { label: 'new project', action: () => edit() },
                {
                  label: 'new folder',
                  action: () =>
                    ui.dialog({
                      title: 'new folder',
                      body: (
                        <NameDialog
                          save={(name) =>
                            store.mutate('folders', 'upsert', {
                              id: crypto.randomUUID(),
                              shelf_id: shelf.id,
                              name,
                              position: folders.length,
                              pinned: false,
                            })
                          }
                        />
                      ),
                    }),
                },
                { label: 'shelves', action: shelf.menu },
              ])
            }
          />
        </div>
      </header>
      <div className="shelf-grid" role="grid" aria-label={shelf.name}>
        {folders.map((f) => (
          <div className={'folder-group ' + (opened.includes(f.id) ? 'open' : '')} key={f.id}>
            <div
              className="project-tile folder-tile"
              role="gridcell"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('application/project');
                if (id) void store.mutate('projects', 'update', { id, folder_id: f.id }).catch(ui.report);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                ui.menu(
                  f.name,
                  [
                    {
                      label: 'rename',
                      action: () =>
                        ui.dialog({
                          title: 'rename folder',
                          body: (
                            <NameDialog
                              initial={f.name}
                              save={(name) => store.mutate('folders', 'update', { id: f.id, name })}
                            />
                          ),
                        }),
                    },
                    { label: 'ungroup', action: () => store.mutate('folders', 'delete', { id: f.id }) },
                    {
                      label: 'move to shelf',
                      items: store.data.shelves.map((s) => ({
                        label: s.name,
                        action: () => store.mutate('folders', 'update', { id: f.id, shelf_id: s.id }),
                      })),
                    },
                  ],
                  { x: e.clientX, y: e.clientY },
                );
              }}
            >
              <button
                className="tile-main"
                aria-expanded={opened.includes(f.id)}
                onClick={() =>
                  setOpened((old) => (old.includes(f.id) ? old.filter((id) => id !== f.id) : [...old, f.id]))
                }
              >
                <div className="folder-art">
                  <div className="folder-back" />
                  {!opened.includes(f.id) &&
                    projects
                      .filter((p) => p.folder_id === f.id)
                      .slice(0, 4)
                      .map((p, i) => (
                        <i
                          key={p.id}
                          style={{
                            background: p.color,
                            transform: 'rotate(' + (-7 + i * 4) + 'deg)',
                            left: 13 + i * 5,
                          }}
                        />
                      ))}
                  <div className="folder-front">
                    {opened.includes(f.id) ? '×' : projects.filter((p) => p.folder_id === f.id).length}
                  </div>
                </div>
                <strong>{f.name}</strong>
                <small>
                  {opened.includes(f.id) ? 'close' : 'folder · ' + projects.filter((p) => p.folder_id === f.id).length}
                </small>
              </button>
            </div>
            {opened.includes(f.id) &&
              projects
                .filter((p) => p.folder_id === f.id)
                .sort((a, b) => a.position - b.position)
                .map(tile)}
          </div>
        ))}
        {projects
          .filter((p) => !p.folder_id)
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position)
          .map(tile)}
      </div>
      {!projects.length && !folders.length && (
        <div className="empty-state">
          <Icon name="projects" size={42} />
          <h2>room for your projects</h2>
          <button className="button live" onClick={() => edit()}>
            new project
          </button>
        </div>
      )}
    </div>
  );
}
