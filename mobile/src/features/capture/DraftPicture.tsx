import { Image, Pressable, View } from 'react-native';
import { colors } from '../../design/tokens';
import { Icon } from '../../ui/Icon';
import { Text } from '../../ui/Text';
import { useUI } from '../../ui/UIProvider';
import { usePicturePicker } from '../briefs/PictureProvider';
import { draftPhoto, originalPictureSource, type DraftPhoto } from '../../lib/draftPicture';

export function DraftPicture({ picture, onChange }: { picture: DraftPhoto; onChange: (picture: DraftPhoto | null) => void }) {
  const pickPicture = usePicturePicker(); const ui = useUI();
  const uri = `data:${picture.mime};base64,${picture.base64}`;
  const crop = async () => {
    try {
      const source = originalPictureSource(picture);
      const dimensions = picture.original ?? await Image.getSize(source.uri);
      const asset = await pickPicture({ ...source, width: dimensions.width, height: dimensions.height });
      if (asset?.base64) onChange(draftPhoto(asset));
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
  };
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View><Pressable accessibilityRole="button" accessibilityLabel="crop draft picture" onPress={() => { void crop(); }}><Image source={{ uri }} style={{ width: 64, height: 64, borderRadius: 14 }} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="remove picture from draft" onPress={() => onChange(null)} hitSlop={11} style={{ position: 'absolute', right: -6, top: -6, width: 22, height: 22, borderRadius: 99, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.edge, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={11} color={colors.text} /></Pressable>
    </View><Text mono muted size={13} onPress={() => { void crop(); }}>picture · tap to crop</Text>
  </View>;
}
