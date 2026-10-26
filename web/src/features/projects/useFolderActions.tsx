import type { Folder } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { FolderEditor } from './FolderEditor';
import { ProjectEditor } from './ProjectEditor';
export function useFolderActions(toggle: (id: string) => void) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation();
  const drop = async (folder: Folder, closeEditor = false) => {
    if (await ui.confirm('drop this folder?', `${folder.name} goes away; its projects stay on the shelf.`, 'drop')) {
      const undo = await store.defer([{ table: 'folders', verb: 'delete', row: { id: folder.id } }]);
      if (closeEditor) ui.close();
      ui.toast('folder dropped', undo);
      if (location.search.includes('folder=' + encodeURIComponent(folder.id))) nav.open('/projects', 'projects');
    }
  };
  const edit = (folder: Folder) =>
    ui.dialog({ title: folder.name, body: <FolderEditor folder={folder} drop={() => drop(folder, true)} /> });
  const menu = (folder: Folder, point?: { x: number; y: number }) =>
    ui.menu(
      folder.name,
      [
        { label: 'open here', detail: 'space', action: () => toggle(folder.id) },
        {
          label: 'open as a page',
          detail: 'enter',
          action: () => nav.open('/projects?folder=' + folder.id, folder.name),
        },
        {
          label: 'open in a new tab',
          detail: 'ctrl click',
          action: () => nav.open('/projects?folder=' + folder.id, folder.name, { newTab: true }),
        },
        { label: 'rename folder', detail: 'e', action: () => edit(folder) },
        {
          label: 'add a project…',
          action: () => {
            nav.open('/projects?folder=' + folder.id, folder.name);
            ui.dialog({ title: 'new project', body: <ProjectEditor shelfId={folder.shelf_id} folderId={folder.id} /> });
          },
        },
        {
          label: 'take them all out',
          action: async () => {
            const projects = store.data.projects.filter((p) => p.folder_id === folder.id);
            await store.transact(
              projects.map((p) => ({ table: 'projects', verb: 'update', row: { id: p.id, folder_id: null } })),
            );
            ui.toast(
              'took projects out of ' + folder.name,
              () =>
                void store
                  .transact(
                    projects.map((p) => ({
                      table: 'projects',
                      verb: 'update',
                      row: { id: p.id, folder_id: folder.id },
                    })),
                  )
                  .catch(ui.report),
            );
          },
        },
        { label: 'drop folder', detail: 'del', danger: true, separatorBefore: true, action: () => drop(folder) },
      ],
      {
        ...point,
        variant: 'shelf',
        detail: `${store.data.shelves.find((s) => s.id === folder.shelf_id)?.name ?? 'projects'} · folder · ${store.data.projects.filter((p) => p.folder_id === folder.id).length}`,
      },
    );
  return { menu, edit, drop };
}
