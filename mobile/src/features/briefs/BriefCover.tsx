import { useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import type { Attachment } from '../../lib/model';
import { usePictureURL } from './useMedia';
import { IconButton } from '../../ui/IconButton';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';

export function BriefCover({ pictures, selected, onSelect, open }: { pictures: Attachment[]; selected: number; onSelect: (index: number) => void; open: (id: string) => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); const [width, setWidth] = useState(292);
  if (!pictures.length) return null;
  const step = (index: number) => { onSelect(index); scroll.current?.scrollTo({ x: index * 300, animated: true }); };
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ gap: 8 }}><ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} snapToInterval={300} decelerationRate="fast" onMomentumScrollEnd={event => onSelect(Math.max(0, Math.min(pictures.length - 1, Math.round(event.nativeEvent.contentOffset.x / 300))))} contentContainerStyle={{ gap: 8 }}>
    {pictures.map((picture, index) => <Cover key={picture.id} picture={picture} width={pictures.length === 1 ? width : 292} open={() => { onSelect(index); open(picture.id); }} />)}
  </ScrollView>{pictures.length > 1 && <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}><IconButton name="back" label="previous picture" disabled={selected === 0} onPress={() => step(selected - 1)} style={{ minHeight: 36, minWidth: 36 }} />{pictures.map((picture, i) => <Pressable key={picture.id} accessibilityRole="button" accessibilityLabel={`picture ${i + 1} of ${pictures.length}`} aria-pressed={selected === i} accessibilityState={{ selected: selected === i }} onPress={() => step(i)} hitSlop={10} style={{ width: selected === i ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: selected === i ? colors.live : colors.quiet }} />)}<IconButton name="right" label="next picture" disabled={selected === pictures.length - 1} onPress={() => step(selected + 1)} style={{ minHeight: 36, minWidth: 36 }} /><Text mono muted size={11}>{selected + 1} / {pictures.length}</Text></View>}</View>;
}
function Cover({ picture, width, open }: { picture: Attachment; width: number; open: () => void }) {
  const url = usePictureURL(picture.storage_path);
  return <Pressable accessibilityRole="button" accessibilityLabel={`open ${picture.name}`} onPress={open} style={{ width, height: 150, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.panel }}>{url && <Image source={{ uri: url }} accessibilityLabel={picture.name} style={{ width: '100%', height: 150 }} />}</Pressable>;
}
