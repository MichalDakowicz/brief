import { useState } from 'react';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { FilingChips } from '../capture/FilingChips';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { ProjectEditor } from '../projects/ProjectEditor';

export function FileSheet({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [picked, setPicked] = useState<string[]>([]); const [create, setCreate] = useState(false); const [shelfId, setShelfId] = useState<string>();
  const file = async (target = picked[0]) => {
    if (!target) return;
    const old = store.data.briefs.filter(b => ids.includes(b.id));
    await store.transact(ids.map(id => ({ table: 'briefs', verb: 'update', row: { id, project_id: target } })));
    onClose(); ui.toast({ text: `filed to ${store.data.projects.find(p => p.id === target)?.name ?? 'project'}`, tone: 'undo', undo: () => { void store.transact(old.map(b => ({ table: 'briefs', verb: 'update', row: { id: b.id, project_id: b.project_id } }))); } });
  };
  if (create) return <ProjectEditor shelfId={shelfId} onClose={() => setCreate(false)} onCreated={id => { void file(id); }} />;
  return <Sheet title="file it" onClose={onClose}><FilingChips projectIds={picked} onProjects={setPicked} onShelfChange={setShelfId} multiple={false} onlyProjects /><Button label="new project" icon="plus" tone="outline" onPress={() => setCreate(true)} /><Button label={picked[0] ? `file to ${store.data.projects.find(p => p.id === picked[0])?.name}` : 'pick a project'} disabled={!picked.length} tone="live" onPress={() => { void file(); }} /></Sheet>;
}
