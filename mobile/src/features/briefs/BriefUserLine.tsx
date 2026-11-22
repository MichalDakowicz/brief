import { View } from 'react-native';
import type { Attachment, Line } from '../../lib/model';
import { age } from '../../lib/model';
import { MarkdownText } from '../../ui/MarkdownText';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { useData } from '../data/DataProvider';
import { LinePicture } from './LinePicture';

export function BriefUserLine({ line, picture, openLink, openPicture }: {
  line: Line;
  picture?: Attachment;
  openLink: (url: string) => void;
  openPicture: (id: string) => void;
}) {
  const store = useData();
  const ui = useUI();
  const remove = async () => {
    if (!await ui.confirm({ title: 'remove this line?', body: line.text || 'picture note', keep: 'keep it', action: 'remove' })) return;
    await store.defer([
      { table: 'brief_lines', verb: 'delete', row: { id: line.id } },
      ...(picture ? [{ table: 'attachments', verb: 'delete', row: { id: picture.id } } as const] : []),
    ], 'line removed');
  };
  return <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
    <View style={{ flex: 1, gap: 5 }}>
      {picture && <LinePicture picture={picture} open={() => openPicture(picture.id)} />}
      {!!line.text && <MarkdownText onLinkPress={openLink} size={15} style={{ lineHeight: 22 }}>{line.text}</MarkdownText>}
      <Text mono muted size={11}>{age(line.created_at)}</Text>
    </View>
    <IconButton name="more" label="line options" onPress={() => ui.menu(line.text || 'picture note', [
      { label: 'copy', icon: 'copy', action: () => { void import('expo-clipboard').then(clipboard => clipboard.setStringAsync(line.text)); } },
      { label: 'remove', icon: 'drop', destructive: true, action: () => { void remove().catch(error => ui.toast({ text: String(error), tone: 'error' })); } },
    ])} />
  </View>;
}
