import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { useUI } from '../../ui/UIProvider';
import type { Project } from '../../lib/model';
import { ProjectIcon, projectIcons } from '../../ui/ProjectIcon';
import { colors } from '../../design/tokens';
import { usePicturePicker } from '../briefs/PictureProvider';
import { ProjectMark } from './ProjectMark';
import { projectPicture, type ProjectPicture } from './projectPicture';

const palette = ['#A3E635', '#8B5CF6', '#3B82F6', '#10B981', '#22D3EE', '#FBBF24', '#FB7185'];
const hex = /^#[0-9a-f]{6}$/i;
const noArt = { art_kind: null, art_path: null, art_original_path: null, art_name: null, art_crop: null };

export function ProjectEditor({ project, shelfId, onClose, onCreated }: { project?: Project; shelfId?: string; onClose: () => void; onCreated?: (id: string) => void }) {
  const store = useData(); const ui = useUI(); const pickPicture = usePicturePicker();
  const [name, setName] = useState(project?.name ?? ''); const [path, setPath] = useState(project?.repo_path ?? ''); const [repo, setRepo] = useState(project?.repo_url ?? '');
  const [shelf, setShelf] = useState(project?.shelf_id ?? shelfId ?? store.data.shelves[0]?.id ?? ''); const [color, setColor] = useState(project?.color ?? '#A3E635');
  const [icon, setIcon] = useState(project?.icon ?? 'term');
  const [busy, setBusy] = useState(false);
  const [picture, setPicture] = useState<ProjectPicture | 'none'>();
  const saved = (store.data.user_settings[0]?.project_colours ?? []).filter(c => !palette.includes(c));
  const choosePicture = async () => {
    try { const asset = await pickPicture(); if (asset) setPicture(await projectPicture(asset)); }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
  };
  const hasArt = picture ? picture !== 'none' : !!project?.art_path;
  const save = async () => {
    setBusy(true);
    try {
      const id = project?.id ?? Crypto.randomUUID();
      const base = `${store.userId}/project-art/${id}/${Crypto.randomUUID()}`;
      const fresh = picture && picture !== 'none' ? picture : undefined;
      const art = fresh ? { art_kind: 'picture', art_path: base, art_name: fresh.name, art_crop: null } : picture === 'none' ? noArt : {};
      const changes: Change[] = [{ table: 'projects', verb: project ? 'update' : 'upsert', key: 'id', row: { id, name: name.trim(), repo_path: path.trim() || null, repo_url: repo.trim() || null, shelf_id: shelf, color, icon, ...(project ? { folder_id: project.shelf_id === shelf ? project.folder_id : null } : { folder_id: null, position: store.data.projects.length, pinned: false, view: 'state', folded_sections: [] }), ...art }, ...(fresh ? { upload: { base64: fresh.base64, path: base, mime: 'image/jpeg' } } : {}) }];
      if (fresh) changes.push({ table: 'projects', verb: 'update', key: 'id', row: { id, art_original_path: `${base}-original` }, upload: { base64: fresh.originalBase64, path: `${base}-original`, mime: fresh.originalMime } });
      const settings = store.data.user_settings[0];
      if (hex.test(color) && ![...palette, ...(settings?.project_colours ?? [])].some(c => c.toUpperCase() === color.toUpperCase())) changes.push({ table: 'user_settings', verb: settings ? 'update' : 'upsert', key: 'user_id', row: { user_id: store.userId, project_colours: [...(settings?.project_colours ?? []), color.toUpperCase()].slice(-12) } });
      await store.transact(changes);
      onClose(); onCreated?.(id); ui.toast({ text: project ? 'project saved' : 'project made' });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <Sheet title={project ? project.name : 'new project'} onClose={onClose}><Field accessibilityLabel="project name" placeholder="name" value={name} onChangeText={setName} autoFocus /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{store.data.shelves.map(s => <Chip key={s.id} label={s.name} selected={shelf === s.id} onPress={() => setShelf(s.id)} />)}</View><Text mono muted size={12}>colour</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{[...palette, ...saved].map(c => <Chip key={c} label={c} color={c} icon="projects" selected={color.toUpperCase() === c} onPress={() => setColor(c)} />)}</View>
    <Field accessibilityLabel="custom colour" placeholder="#RRGGBB" autoCapitalize="characters" autoCorrect={false} maxLength={7} value={color} onChangeText={text => setColor(`#${text.replace(/[^0-9a-f]/gi, '').slice(0, 6)}`)} />
    <Text mono muted size={12}>icon</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{projectIcons.map(key => <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${key} icon`} aria-pressed={icon === key || icon === 'terminal' && key === 'term'} accessibilityState={{ selected: icon === key || icon === 'terminal' && key === 'term' }} onPress={() => setIcon(key)} style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: color, borderWidth: icon === key || icon === 'terminal' && key === 'term' ? 3 : 0, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={key} size={26} /></Pressable>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}><View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: hex.test(color) ? color : colors.panel, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{picture && picture !== 'none' ? <Image source={{ uri: `data:image/jpeg;base64,${picture.base64}` }} style={{ width: 48, height: 48 }} accessible={false} /> : picture === 'none' || !project ? <ProjectIcon name={icon} size={26} /> : <ProjectMark project={project} size={26} />}</View><Chip label={hasArt ? 'change picture' : 'picture'} icon="picture" onPress={() => { void choosePicture(); }} />{hasArt && <Chip label="remove picture" icon="close" onPress={() => setPicture('none')} />}</View>
    <Field accessibilityLabel="repo" placeholder="repo" autoCapitalize="none" value={repo} onChangeText={setRepo} /><Field accessibilityLabel="path" placeholder="path" autoCapitalize="none" value={path} onChangeText={setPath} /><Button label={project ? 'save' : 'make it'} tone="live" busy={busy} disabled={!name.trim() || !shelf} onPress={() => { void save(); }} /></Sheet>;
}
