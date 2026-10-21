import { useState } from 'react';
import { View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { useUI } from '../../ui/UIProvider';
import type { Project } from '../../lib/model';

export function ProjectEditor({ project, shelfId, onClose, onCreated }: { project?: Project; shelfId?: string; onClose: () => void; onCreated?: (id: string) => void }) {
  const store = useData(); const ui = useUI();
  const [name, setName] = useState(project?.name ?? ''); const [path, setPath] = useState(project?.repo_path ?? ''); const [repo, setRepo] = useState(project?.repo_url ?? '');
  const [shelf, setShelf] = useState(project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? ''); const [color, setColor] = useState(project?.color ?? '#A3E635');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const id = project?.id ?? Crypto.randomUUID();
      await store.mutate('projects', project ? 'update' : 'upsert', { id, name: name.trim(), repo_path: path.trim() || null, repo_url: repo.trim() || null, shelf_id: shelf, color, ...(project ? { folder_id: project.shelf_id === shelf ? project.folder_id : null } : { folder_id: null, position: store.data.projects.length, pinned: false, icon: 'terminal', view: 'state', folded_sections: [] }) });
      onClose(); onCreated?.(id); ui.toast({ text: project ? 'project saved' : 'project made' });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <Sheet title={project ? project.name : 'new project'} onClose={onClose}><Field accessibilityLabel="project name" placeholder="name" value={name} onChangeText={setName} autoFocus /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{store.data.shelves.map(s => <Chip key={s.id} label={s.name} selected={shelf === s.id} onPress={() => setShelf(s.id)} />)}</View><Text mono muted size={12}>colour</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['#A3E635','#8B5CF6','#3B82F6','#10B981','#22D3EE','#FBBF24','#FB7185'].map(c => <Chip key={c} label={c} color={c} icon="projects" selected={color === c} onPress={() => setColor(c)} />)}</View><Field accessibilityLabel="repo" placeholder="repo" autoCapitalize="none" value={repo} onChangeText={setRepo} /><Field accessibilityLabel="path" placeholder="path" autoCapitalize="none" value={path} onChangeText={setPath} /><Button label={project ? 'save' : 'make project'} tone="live" busy={busy} disabled={!name.trim() || !shelf} onPress={() => { void save(); }} /></Sheet>;
}
