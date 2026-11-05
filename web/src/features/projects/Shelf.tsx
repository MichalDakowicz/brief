import type { Project } from '@brief/core';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useShelf } from './useShelf';
import { ProjectTile } from './ProjectTile';
import { ProjectEditor } from './ProjectEditor';
import { NameDialog } from './NameDialog';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/Button';
import { useNavigation } from '../../navigation/Navigation';
import { useDraft } from '../../lib/useDraft';
import { shelfKeys } from './shelfKeys';
import { ProjectGlyph } from './ProjectGlyph';
import { FolderOutlines } from './FolderOutlines';
import { useFolderActions } from './useFolderActions';
import { FolderArt } from './FolderArt';
import { useShelfDrag } from './useShelfDrag';
import { useShelfGrid } from './useShelfGrid';
import { applyShelfMove, shelfStepTarget } from './shelfMove';
import { shelfGroups } from './shelfGroups';
export function Shelf({ folderId }: { folderId?: string }) {
  const store = useStore(),
    ui = useUI(),
    shelf = useShelf(),
    nav = useNavigation(),
    [opened, setOpened] = useDraft<string[]>('brief-web:' + store.userId + ':open-folders', []),
    folder = store.data.folders.find((f) => f.id === folderId),
    projects = store.data.projects.filter((p) =>
      folderId ? p.folder_id === folderId : shelf.all || p.shelf_id === shelf.id,
    ),
    folders = folderId
      ? []
      : store.data.folders.filter((f) => shelf.all || f.shelf_id === shelf.id).sort((a, b) => a.position - b.position),
    grid = useRef<HTMLDivElement>(null),
    [fresh, setFresh] = useState<string[]>([]);
  const groups = shelfGroups(projects, folders, store.data.shelves, shelf.all && !folderId);
  const layout =
    (folderId ?? shelf.id ?? 'all') +
    groups.map((group) => group.id + ':' + group.projects.map((p) => p.id).join(',')).join(';') +
    opened.join(',') +
    projects.map((p) => p.id + ':' + p.position + ':' + p.folder_id + ':' + p.pinned).join(',') +
    folders.map((f) => f.id + ':' + f.position).join(',');
  const focusTile = useShelfGrid(grid, layout);
  useShelfDrag(grid);
  useEffect(() => {
    const created = (event: Event) => setFresh([String((event as CustomEvent).detail)]);
    document.addEventListener('brief:project-created', created);
    return () => document.removeEventListener('brief:project-created', created);
  }, []);
  const edit = (project?: Project) =>
    ui.dialog({
      title: project ? 'project' : 'new project',
      wide: true,
      body: <ProjectEditor project={project} shelfId={folder?.shelf_id ?? shelf.id} folderId={folder?.id} />,
    });
  const shelfOptions = () =>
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
                    shelf_id: shelf.id ?? store.data.shelves[0]?.id,
                    name,
                    position: Math.max(-1, ...folders.map((f) => f.position)) + 1,
                    pinned: false,
                  })
                }
              />
            ),
          }),
      },
      { label: 'shelves', action: shelf.menu },
      { label: 'shelf options', action: shelf.manage },
    ]);
  const folderActions = useFolderActions((id) =>
    setOpened(opened.includes(id) ? opened.filter((value) => value !== id) : [...opened, id]),
  );
  const folderMenu = folderActions.menu;
  const tile = (p: Project) => <ProjectTile key={p.id} project={p} fresh={fresh.includes(p.id)} />;
  if (folderId && !folder)
    return (
      <div className="empty-state">
        <h2>folder not here</h2>
        <button className="button" onClick={() => nav.open('/projects')}>
          back to projects
        </button>
      </div>
    );
  return (
    <div
      className={'shelf-page' + (folder ? ' folder-page' : '')}
      onPointerDown={() => {
        if (fresh.length) setFresh([]);
      }}
      onKeyDown={(e) => {
        if (
          (e.key === '[' || e.key === ']') &&
          !e.ctrlKey &&
          !e.metaKey &&
          !(e.target as HTMLElement).closest('input,textarea,[contenteditable]')
        ) {
          e.preventDefault();
          setFresh([]);
          shelf.step(e.key === ']' ? 1 : -1);
          if (folder) nav.open('/projects');
        }
      }}
    >
      <header
        className="page-heading"
        onContextMenu={(e) => {
          e.preventDefault();
          shelfOptions();
        }}
      >
        <h1>
          <button
            className="text-button"
            data-shelf-back={folder?.shelf_id}
            onClick={
              folder
                ? () => {
                    shelvesBack();
                  }
                : shelf.menu
            }
          >
            {folder ? store.data.shelves.find((s) => s.id === folder.shelf_id)?.name : shelf.name}
            <span className="shelf-picker-arrow" aria-hidden="true">
              ⌄
            </span>
          </button>
          {folder && <span className="shelf-folder-name">{folder.name}</span>}
          <span className="shelf-count">{projects.length}</span>
          {folder && <IconButton name="more" label="folder options" onClick={() => folderMenu(folder)} />}
        </h1>
        <div className="row">
          <IconButton
            name="search"
            label="search projects"
            onClick={() => nav.open('/search?type=projects', 'search projects')}
          />
        </div>
      </header>
      <div
        className="shelf-grid"
        ref={grid}
        role="grid"
        aria-label={folder?.name ?? shelf.name}
        onKeyDown={shelfKeys}
        onFocusCapture={focusTile}
      >
        <FolderOutlines grid={grid} layout={layout} />
        {groups.map((group) => (
          <Fragment key={group.id}>
            {group.folders.map((f) => (
              <div className={'folder-group ' + (opened.includes(f.id) ? 'open' : '')} key={f.id}>
                <div
                  className="project-tile folder-tile"
                  data-shelf-id={f.id}
                  data-shelf-type="folder"
                  data-shelf-band={f.shelf_id + ':folder'}
                  role="gridcell"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('application/project');
                    if (id) void store.mutate('projects', 'update', { id, folder_id: f.id }).catch(ui.report);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    folderMenu(f, { x: e.clientX, y: e.clientY });
                  }}
                >
                  <button
                    className="tile-main"
                    aria-label={
                      f.name + ', folder, ' + projects.filter((p) => p.folder_id === f.id).length + ' projects'
                    }
                    aria-expanded={opened.includes(f.id)}
                    onKeyDown={(e) => {
                      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                        e.preventDefault();
                        const target = shelfStepTarget(store.data, f.id, e.key === 'ArrowRight' ? 1 : -1);
                        if (target)
                          void applyShelfMove(store, f.id, target)
                            .then((undo) => {
                              if (undo) ui.toast('moved ' + f.name, () => void undo().catch(ui.report));
                            })
                            .catch(ui.report);
                      }
                      if (e.key.toLowerCase() === 'e' && !e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        folderActions.edit(f);
                      }
                      if (e.key === 'Delete') {
                        e.preventDefault();
                        void folderActions.drop(f).catch(ui.report);
                      }
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        nav.open('/projects?folder=' + f.id, f.name, { beside: e.ctrlKey || e.metaKey });
                      }
                      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
                        e.preventDefault();
                        const box = e.currentTarget.getBoundingClientRect();
                        folderMenu(f, { x: box.left, y: box.bottom + 6 });
                      }
                    }}
                    onAuxClick={(e) => {
                      if (e.button === 1) {
                        e.preventDefault();
                        nav.open('/projects?folder=' + f.id, f.name, { newTab: true });
                      }
                    }}
                    onClick={(e) =>
                      e.ctrlKey || e.metaKey
                        ? nav.open('/projects?folder=' + f.id, f.name, { newTab: true })
                        : setOpened(opened.includes(f.id) ? opened.filter((id) => id !== f.id) : [...opened, f.id])
                    }
                  >
                    <FolderArt id={f.id} opened={opened.includes(f.id)} projects={projects} />
                    <strong>
                      <ProjectGlyph name="proj" size={13} />
                      {f.name}
                    </strong>
                    <small>{'folder · ' + projects.filter((p) => p.folder_id === f.id).length}</small>
                  </button>
                </div>
                {opened.includes(f.id) &&
                  projects
                    .filter((p) => p.folder_id === f.id)
                    .sort((a, b) => a.position - b.position)
                    .map(tile)}
              </div>
            ))}
            {group.projects.filter((p) => folderId || !p.folder_id).map(tile)}
          </Fragment>
        ))}
        {folder && (
          <button className="new-project-tile" onClick={() => edit()}>
            <Icon name="plus" size={28} />
            <span>new project here</span>
          </button>
        )}
      </div>
      {!folder && !projects.length && !folders.length && (
        <div className="empty-state">
          <Icon name="projects" size={42} />
          <h2>nothing on {shelf.name} yet</h2>
          <p className="mono muted">
            the rail's new project starts one · <kbd>[</kbd>
            <kbd>]</kbd> another shelf
          </p>
        </div>
      )}
    </div>
  );
  function shelvesBack() {
    if (folder) shelf.pick(folder.shelf_id);
    nav.open('/projects', 'projects');
  }
}
