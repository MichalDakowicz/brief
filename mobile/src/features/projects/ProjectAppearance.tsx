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
import { useDraft } from '../data/useDraft';

export function ProjectAppearance({ icon, color, picture, setColor, setIcon, setPicture }: { icon: string; color: string; picture: DraftPhoto | null; setColor: (value: string) => void; setIcon: (value: string) => void; setPicture: (value: DraftPhoto) => void }) {
  const pick = usePicturePicker(); const ui = useUI(); const [panel, setPanel] = useState<'colour' | 'icon'>();
  const [customColours, setCustomColours] = useDraft('project-custom-colours', { values: [] as string[] });
  const photo = icon.startsWith('data:image/');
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
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}><ProjectArt project={{ icon, color }} size={88} radius={24} glyphSize={42} /><Text mono muted size={12}>{photo ? 'picture' : icon.startsWith('svg:') ? 'custom svg' : icon === 'terminal' ? 'term' : icon} · {color.toUpperCase()}</Text></View>
    <ProjectOption label="colour" icon="design" onPress={() => setPanel('colour')} />
    <ProjectOption label="icon" icon="projects" onPress={() => setPanel('icon')} />
    <ProjectOption label="choose a picture" icon="picture" onPress={() => { void choosePicture(false); }} />
    {photo && <><ProjectOption label="crop picture" icon="picture" onPress={() => { void choosePicture(true); }} /><ProjectOption label="remove picture" icon="close" onPress={() => setIcon('term')} /></>}
    {panel === 'colour' && <ProjectColourSheet color={color} customColours={customColours.values} onCustom={value => setCustomColours(old => ({ values: [...new Set([...old.values, value])].slice(-16) }))} choose={value => { setColor(value); if (photo) setIcon('term'); }} close={() => setPanel(undefined)} />}
    {panel === 'icon' && <ProjectIconSheet icon={icon} choose={setIcon} upload={() => { void uploaded(); }} close={() => setPanel(undefined)} />}
  </>;
}
