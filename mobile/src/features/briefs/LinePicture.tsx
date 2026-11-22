import { Image, Pressable } from 'react-native';
import { colors } from '../../design/tokens';
import type { Attachment } from '../../lib/model';
import { Text } from '../../ui/Text';
import { usePictureURL } from './useMedia';

export function LinePicture({ picture, open }: { picture: Attachment; open: () => void }) {
  const url = usePictureURL(picture.storage_path);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'view ' + picture.name} disabled={!url} onPress={open}
      style={{ maxWidth: 280, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.panel }}>
      {url
        ? <Image source={{ uri: url }} resizeMode="contain" style={{ width: '100%', height: 132 }} />
        : <Text muted size={13} style={{ padding: 10 }}>{picture.name}</Text>}
    </Pressable>
  );
}
