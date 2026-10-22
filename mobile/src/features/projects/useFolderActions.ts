import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import type { Folder } from '../../lib/model';

export function useFolderActions(toggle: (id: string) => void) {
  const store = useData(); const ui = useUI();
  const [renaming, setRenaming] = useState<Folder>();
  const [name, setName] = useState('');
  const rename = async () => {
    if (!renaming || !name.trim()) return;
    await store.mutate('folders', 'update', { id: renaming.id, name: name.trim() });
    setRenaming(undefined); ui.toast({ text: 'folder renamed' });
  };
  const menu = (folder: Folder) => {
    const projects = store.data.projects.filter(p => p.folder_id === folder.id);
    ui.menu(folder.name, [
      { label: 'open', icon: 'projects', action: () => toggle(folder.id) },
      { label: 'rename', icon: 'edit', action: () => { setName(folder.name); setRenaming(folder); } },
      { label: 'move to a shelf', icon: 'right', detail: store.data.shelves.find(s => s.id === folder.shelf_id)?.name, action: () => ui.menu('move to a shelf', store.data.shelves.map(s => ({ label: s.name, detail: s.id === folder.shelf_id ? 'here now' : undefined, action: () => {
        void store.mutate('folders', 'update', { id: folder.id, shelf_id: s.id }).then(() => ui.toast({ text: `moved to ${s.name}` })).catch(error => ui.toast({ text: String(error), tone: 'error' }));
      } }))) },
      { label: 'take a project out', icon: 'back', disabled: !projects.length, detail: !projects.length ? 'folder is empty' : undefined, action: () => ui.menu('take a project out', projects.map(p => ({ label: p.name, action: () => { void store.mutate('projects', 'update', { id: p.id, folder_id: null }); ui.toast({ text: `${p.name} moved out`, tone: 'undo', undo: () => { void store.mutate('projects', 'update', { id: p.id, folder_id: folder.id }); } }); } }))) },
      { label: 'ungroup', icon: 'drop', detail: 'projects stay', destructive: true, action: () => { void ui.confirm({ title: `ungroup ${folder.name}?`, body: 'its projects stay on the shelf.', action: 'ungroup' }).then(async yes => { if (yes) { await store.defer([{ table: 'folders', verb: 'delete', row: { id: folder.id } }], 'ungrouped'); } }); } },
    ]);
  };
  return { menu, renaming, name, setName, rename, close: () => setRenaming(undefined) };
}
