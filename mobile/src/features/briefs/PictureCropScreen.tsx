import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { RotateCcw, RotateCw } from 'lucide-react-native';
import { colors } from '../../design/tokens';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { Text } from '../../ui/Text';
import { centeredCrop, cropFrame, cropPixels, cropRatios, fitPicture, rotatedPicture, type CropCorner, type CropRatio, type CropRect } from '../../lib/pictureCrop';
import { useCropGesture } from './useCropGesture';
import type { PictureAsset } from '../../lib/draftPicture';

type Props = { asset: PictureAsset; onCancel: () => void; onUse: (asset: PictureAsset) => void };

export function PictureCropScreen(props: Props) {
  return <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={props.onCancel}><CropEditor {...props} /></Modal>;
}

function CropEditor({ asset, onCancel, onUse }: Props) {
  const window = useWindowDimensions(); const insets = useSafeAreaInsets();
  const width = Math.min(window.width, 430); const size = width - 60;
  const [rotation, setRotation] = useState(asset.crop?.rotation ?? 0);
  const dimensions = rotatedPicture(asset, rotation);
  const bounds = fitPicture(dimensions.width, dimensions.height, size);
  const [ratio, setRatio] = useState<CropRatio>(asset.crop?.ratio ?? 'free');
  const [rect, setRect] = useState(() => asset.crop ? cropFrame(asset.crop.region, bounds, dimensions) : { ...bounds });
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string>();
  const aspect = cropRatios[ratio];
  const drag = useCropGesture(rect, bounds, aspect, busy, setRect);
  const changeRatio = (next: CropRatio) => {
    setRatio(next); setRect(centeredCrop(bounds, cropRatios[next]));
  };
  const rotate = (degrees: number) => {
    const next = (rotation + degrees + 360) % 360;
    const image = rotatedPicture(asset, next);
    setRotation(next); setRect(centeredCrop(fitPicture(image.width, image.height, size), aspect));
  };
  const applyCrop = async () => {
    setBusy(true); setError(undefined);
    try {
      const context = ImageManipulator.manipulate(asset.uri);
      if (rotation) context.rotate(rotation);
      const region = cropPixels(rect, bounds, dimensions);
      context.crop(region);
      const image = await context.renderAsync();
      const output = await image.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 1 });
      onUse({ ...output, fileName: `${(asset.fileName ?? 'picture').replace(/\.[^.]+$/, '')}.jpg`, mimeType: 'image/jpeg', crop: { rotation, ratio, region } });
    } catch (err) { setError(String(err)); setBusy(false); }
  };
  return <View style={styles.screen}><ScrollView contentContainerStyle={{ alignItems: 'center', paddingBottom: insets.bottom + 24 }} bounces={false}>
    <View style={{ width, paddingTop: Math.max(52, insets.top + 12) }}>
      <Pressable accessibilityRole="button" accessibilityLabel="cancel crop" disabled={busy} onPress={onCancel} hitSlop={8} style={styles.close}><Icon name="close" size={15} color={colors.text} /></Pressable>
      <View {...drag} collapsable={false} style={{ width, height: size + 44 }}><View pointerEvents="none" style={{ marginTop: 22, marginHorizontal: 30, width: size, height: size }}>
        <Image pointerEvents="none" source={{ uri: asset.uri }} resizeMode="contain" style={{ width: size, height: size, borderRadius: 6, transform: [{ rotate: `${rotation}deg` }] }} />
        <View pointerEvents="none" style={[styles.shade, { left: 0, right: 0, top: 0, height: rect.y }]} />
        <View pointerEvents="none" style={[styles.shade, { left: 0, right: 0, top: rect.y + rect.height, bottom: 0 }]} />
        <View pointerEvents="none" style={[styles.shade, { left: 0, width: rect.x, top: rect.y, height: rect.height }]} />
        <View pointerEvents="none" style={[styles.shade, { left: rect.x + rect.width, right: 0, top: rect.y, height: rect.height }]} />
        <View pointerEvents="none" accessibilityLabel="move crop" style={[styles.frame, { left: rect.x, top: rect.y, width: rect.width, height: rect.height }]}>
          {[1, 2].map(n => <View key={`v${n}`} pointerEvents="none" style={{ position: 'absolute', left: `${n * 100 / 3}%`, top: 0, bottom: 0, width: 1, backgroundColor: '#F1F2F359' }} />)}
          {[1, 2].map(n => <View key={`h${n}`} pointerEvents="none" style={{ position: 'absolute', top: `${n * 100 / 3}%`, left: 0, right: 0, height: 1, backgroundColor: '#F1F2F359' }} />)}
        </View>
        {(['nw', 'ne', 'sw', 'se'] as const).map(corner => <CropHandle key={corner} corner={corner} rect={rect} />)}
      </View></View>
      <View style={styles.ratios}>{(Object.keys(cropRatios) as CropRatio[]).map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} crop`} accessibilityState={{ selected: ratio === value }} disabled={busy} onPress={() => changeRatio(value)} style={[styles.chip, ratio === value && styles.selected]}><Text size={14} color={ratio === value ? colors.text : colors.secondary}>{value}</Text></Pressable>)}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 7 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="rotate left" disabled={busy} onPress={() => rotate(-90)} style={[styles.chip, styles.rotate]}><RotateCcw size={20} color={colors.secondary} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="rotate right" disabled={busy} onPress={() => rotate(90)} style={[styles.chip, styles.rotate]}><RotateCw size={20} color={colors.secondary} /></Pressable>
      </View>
      <Button label="use it" tone="live" busy={busy} onPress={() => { void applyCrop(); }} style={{ marginHorizontal: 20, marginTop: 16, minHeight: 50 }} />
      {error && <Text color={colors.rose} size={13} style={{ margin: 20 }}>{error}</Text>}
    </View>
  </ScrollView></View>;
}
function CropHandle({ corner, rect }: { corner: CropCorner; rect: CropRect }) {
  return <View pointerEvents="none" accessibilityLabel={`resize crop ${corner}`} style={{ position: 'absolute', left: rect.x + (corner.includes('w') ? 0 : rect.width) - 22, top: rect.y + (corner.includes('n') ? 0 : rect.height) - 22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
    <View pointerEvents="none" style={{ position: 'absolute', width: 18, height: 18, left: corner.includes('w') ? 20 : 6, top: corner.includes('n') ? 20 : 6, borderColor: colors.text, borderTopWidth: corner.includes('n') ? 4 : 0, borderBottomWidth: corner.includes('s') ? 4 : 0, borderLeftWidth: corner.includes('w') ? 4 : 0, borderRightWidth: corner.includes('e') ? 4 : 0 }} />
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B0C0E' },
  close: { marginLeft: 18, width: 36, height: 36, borderRadius: 99, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', backgroundColor: 'rgba(11,12,14,.72)' },
  frame: { position: 'absolute', borderWidth: 2, borderColor: colors.text },
  ratios: { paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'center', gap: 7 },
  chip: { minHeight: 32, paddingHorizontal: 13, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.selected, borderColor: '#A3E63573' },
  rotate: { minWidth: 44, minHeight: 36, paddingHorizontal: 12 },
});
