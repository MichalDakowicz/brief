import { projectOverviewLimit } from '@brief/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { useUI } from '../../ui/UIProvider';
import type { Project } from '../../lib/model';
import type { DraftPhoto } from '../../lib/draftPicture';
import { ProjectAppearance } from './ProjectAppearance';
import { ProjectArt } from './ProjectArt';
import { ProjectOption } from './ProjectOption';
import { newProjectPosition } from './projectView';
import { projectArtChange } from './projectArtChange';
import type { Change } from '../data/DataProvider';

export type ProjectEditMode = 'rename' | 'appearance' | 'repo' | 'overview';
export function ProjectEditor({ project, shelfId, mode = 'rename', onClose, onCreated }: { project?: Project; shelfId?: string; mode?: ProjectEditMode; onClose: () => void; onCreated?: (id: string) => void }) {
  const store = useData(); const ui = useUI();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [id] = useState(() => project?.id ?? Crypto.randomUUID());
  const [name, setName] = useState(project?.name ?? ''); const [path, setPath] = useState(project?.repo_path ?? ''); const [repo, setRepo] = useState(project?.repo_url ?? '');
  const [overview, setOverview] = useState(project?.overview ?? '');
  const [shelf, setShelf] = useState(project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? ''); const [color, setColor] = useState(project?.color ?? '#22D3EE');
  const [icon, setIcon] = useState(project?.icon ?? 'spark'); const [panel, setPanel] = useState<ProjectEditMode | 'new'>(project ? mode : 'new');
  const [crop, setCrop] = useDraft(`project-art:${id}`, { picture: null as DraftPhoto | null });
  const [keepArt, setKeepArt] = useState(!!project?.art_path);
  const [monochrome, setMonochrome] = useState(project?.art_monochrome !== false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (busy || !name.trim() || !shelf) return;
    setBusy(true);
    try {
      const fields = panel === 'rename' ? { name: name.trim() } : panel === 'repo' ? { repo_path: path.trim() || null, repo_url: repo.trim() || null } : panel === 'overview' ? { overview: overview.trim() || null } : { color };
      const art = panel === 'rename' || panel === 'repo' || panel === 'overview' ? undefined : projectArtChange({ userId: store.userId, id, icon, picture: crop.picture, keepArt, project, monochrome });
      const row = project ? { id, ...fields, ...art?.fields } : { id, name: name.trim(), ...(overview.trim() ? { overview: overview.trim() } : {}), repo_path: path.trim() || null, repo_url: repo.trim() || null, shelf_id: shelf, color, icon: 'spark', folder_id: null, position: newProjectPosition(store.data.projects, shelf), pinned: false, view: 'state', folded_sections: [], ...art?.fields };
      const changes: Change[] = [{ table: 'projects', verb: project ? 'update' : 'upsert', key: 'id', row, ...(art?.upload ? { upload: art.upload } : {}) }, ...(art?.extra ?? [])];
      await store.transact(changes);
      onClose(); onCreated?.(id); ui.toast({ text: project ? 'project saved' : `made ${name.trim()}` });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const done = () => { if (!project && panel !== 'new') setPanel('new'); else void save(); };
  return <Sheet title={project ? panel === 'rename' ? 'rename project' : panel === 'overview' ? 'edit overview' : project.name : panel === 'new' ? 'new project' : panel === 'repo' ? 'repo & path' : 'icon or picture'} onClose={onClose} initialFocus={panel === 'appearance' ? undefined : input}>
    {(panel === 'new' || panel === 'rename') && <><Text mono muted size={12}>project name</Text><Field ref={input} accessibilityLabel="project name" placeholder="project name" value={name} onChangeText={setName} autoFocus /></>}
    {(panel === 'new' || panel === 'overview') && <><Text mono muted size={12}>overview</Text><Field ref={panel === 'overview' ? input : undefined} accessibilityLabel="project overview" placeholder="a short summary of what this project is" multiline maxLength={projectOverviewLimit} value={overview} onChangeText={setOverview} /></>}
    {panel === 'new' && <>
      <Pressable accessibilityRole="button" accessibilityLabel="icon or picture" onPress={() => setPanel('appearance')} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 52 }}><ProjectArt project={{ icon, color, ...(keepArt ? project : null), art_monochrome: monochrome }} size={32} radius={10} glyphSize={20} /><Text size={17}>icon or picture</Text></Pressable>
      <ProjectOption label="+ repo & path" icon="code" onPress={() => setPanel('repo')} />
      <Text mono muted size={12}>shelf</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{store.data.shelves.map(item => <Chip key={item.id} label={item.name} selected={shelf === item.id} onPress={() => setShelf(item.id)} />)}</View>
    </>}
    {panel === 'appearance' && <ProjectAppearance icon={icon} color={color} monochrome={monochrome} setMonochrome={setMonochrome} picture={crop.picture} saved={keepArt && project ? project : null} setColor={setColor} setIcon={value => { setKeepArt(false); setIcon(value); }} setPicture={picture => { setKeepArt(false); setCrop({ picture }); setIcon(`data:${picture.mime};base64,${picture.base64}`); }} />}
    {panel === 'repo' && <><Text mono muted size={12}>path on your pc</Text><Field ref={input} accessibilityLabel="path on your pc" placeholder="~/dev/project" autoCapitalize="none" value={path} onChangeText={setPath} autoFocus /><Text mono muted size={12}>remote</Text><Field accessibilityLabel="remote" placeholder="github.com/you/project" autoCapitalize="none" value={repo} onChangeText={setRepo} /><Text mono muted size={12}>so an agent can find the code</Text></>}
    <Button label={panel === 'new' ? 'make it' : panel === 'appearance' ? 'done' : 'save'} tone="live" busy={busy} disabled={panel === 'new' || project ? !name.trim() || !shelf : false} onPress={done} />
    {!project && panel !== 'new' && <Button label="back to new project" onPress={() => setPanel('new')} />}
  </Sheet>;
}
