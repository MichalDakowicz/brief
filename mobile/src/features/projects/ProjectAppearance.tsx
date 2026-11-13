import { useState } from 'react';
import { Image, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ProjectOption } from './ProjectOption';
import { usePicturePicker } from '../briefs/PictureProvider';
import { draftPhoto, originalPictureSource, type DraftPhoto } from '../../lib/draftPicture';
import { useUI } from '../../ui/UIProvider';
import { ProjectArt } from './ProjectArt';
import { ProjectColourSheet } from './ProjectColourSheet';
import { ProjectIconSheet } from './ProjectIconSheet';
import { useProjectArtwork } from './useProjectArtwork';
import { useData } from '../data/DataProvider';
import type { Project } from '../../lib/model';
import { Segmented } from '../../ui/Segmented';

export function ProjectAppearance({ icon, color, monochrome, setMonochrome, picture, saved, setColor, setIcon, setPicture }: { icon: string; color: string; monochrome: boolean; setMonochrome: (value: boolean) => void; picture: DraftPhoto | null; saved: Pick<Project, 'art_kind' | 'art_path'> | null; setColor: (value: string) => void; setIcon: (value: string) => void; setPicture: (value: DraftPhoto) => void }) {
  const pick = usePicturePicker(); const ui = useUI(); const [panel, setPanel] = useState<'colour' | 'icon'>();
  const store = useData(); const customColours = store.data.user_settings[0]?.project_colours ?? [];
  const addColour = (value: string) => {
    const settings = store.data.user_settings[0]; const next = [...new Set([...customColours, value.toUpperCase()])].slice(-12);
    void store.mutate('user_settings', settings ? 'update' : 'upsert', { user_id: store.userId, project_colours: next }, 'user_id');
  };
  const photo = icon.startsWith('data:image/'); const filled = photo || !!saved?.art_path;
  const uploaded = useProjectArtwork(value => { setIcon(value); setPanel(undefined); }, value => { setPicture(value); setPanel(undefined); });
  const choosePicture = async (recrop: boolean) => {
    try {
      let source;
      if (recrop) {
        const saved = picture && icon === `data:${picture.mime};base64,${picture.base64}` ? originalPictureSource(picture) : { uri: icon, base64: icon.split(',')[1], mimeType: icon.slice(5, icon.indexOf(';')) };
        source = { ...saved, ...await Image.getSize(saved.uri) };
      }
      const asset = await pick(source);
      if (asset?.base64) setPicture(draftPhoto(asset));
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
  };
  return <>
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}><ProjectArt project={{ icon, color, ...saved, art_monochrome: monochrome }} size={88} radius={24} glyphSize={42} /><Text mono muted size={12}>{photo || saved?.art_kind === 'picture' ? 'picture' : icon.startsWith('svg:') || saved?.art_kind === 'svg' ? 'custom svg' : icon === 'terminal' ? 'term' : icon} · {color.toUpperCase()}</Text></View>
    {(icon.startsWith('svg:') || saved?.art_kind === 'svg') && <View style={{ gap: 8 }}><Text mono muted size={12}>SVG colours</Text><Segmented options={['original colours', 'monochrome'] as const} value={monochrome ? 'monochrome' : 'original colours'} onChange={value => setMonochrome(value === 'monochrome')} /><Text muted size={12}>for older monochrome uploads, add the original SVG again</Text></View>}
    <ProjectOption label="colour" icon="design" onPress={() => setPanel('colour')} />
    <ProjectOption label="icon" icon="projects" onPress={() => setPanel('icon')} />
    <ProjectOption label="choose a picture" icon="picture" onPress={() => { void choosePicture(false); }} />
    {photo && <ProjectOption label="crop picture" icon="picture" onPress={() => { void choosePicture(true); }} />}
    {filled && <ProjectOption label="remove picture" icon="close" onPress={() => setIcon('term')} />}
    {panel === 'colour' && <ProjectColourSheet color={color} customColours={customColours} onCustom={addColour} choose={value => { setColor(value); if (filled) setIcon('term'); }} close={() => setPanel(undefined)} />}
    {panel === 'icon' && <ProjectIconSheet icon={icon} choose={setIcon} upload={() => { void uploaded(); }} close={() => setPanel(undefined)} />}
  </>;
}
