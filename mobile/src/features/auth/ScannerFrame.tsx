import { useEffect, useState, type ComponentProps } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { Button } from '../../ui/Button';
import { colors } from '../../design/tokens';
import { useReducedMotion } from '../../ui/useReducedMotion';

export function ScannerFrame({ title, subtitle, notice, back, typeCode, scan }: { title: string; subtitle?: string; notice?: string; back: () => void; typeCode?: () => void; scan: ComponentProps<typeof CameraView>['onBarcodeScanned'] }) {
  const insets = useSafeAreaInsets(); const reduced = useReducedMotion(); const [line] = useState(() => new Animated.Value(0));
  useEffect(() => { if (reduced) return; const loop = Animated.loop(Animated.timing(line, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: false })); loop.start(); return () => loop.stop(); }, [line, reduced]);
  return <View style={{ flex: 1, backgroundColor: colors.ground }}><CameraView style={StyleSheet.absoluteFill} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scan} /><View style={{ position: 'absolute', top: insets.top + 12, left: 12, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}><IconButton name="back" label="back" onPress={back} color={colors.text} /><View style={{ flex: 1, gap: 6 }}><Text size={17} weight="medium">{title}</Text>{subtitle && <Text mono muted size={12}>{subtitle}</Text>}</View></View><View pointerEvents="none" style={{ position: 'absolute', top: '50%', alignSelf: 'center', width: 240, height: 240, marginTop: -120 }}>{[0,1,2,3].map(corner => <View key={corner} style={{ position: 'absolute', width: 38, height: 38, ...(corner % 2 ? { right: 0, borderRightWidth: 4 } : { left: 0, borderLeftWidth: 4 }), ...(corner < 2 ? { top: 0, borderTopWidth: 4 } : { bottom: 0, borderBottomWidth: 4 }), borderColor: colors.live, borderTopLeftRadius: corner === 0 ? 26 : 0, borderTopRightRadius: corner === 1 ? 26 : 0, borderBottomLeftRadius: corner === 2 ? 26 : 0, borderBottomRightRadius: corner === 3 ? 26 : 0 }} />)}<Animated.View style={{ position: 'absolute', left: 8, right: 8, top: 8, height: 1, backgroundColor: colors.live, opacity: .65, transform: [{ translateY: line.interpolate({ inputRange: [0, 1], outputRange: [0, 224] }) }] }} /></View>{notice && <Text size={14} color={colors.amber} style={{ position: "absolute", bottom: insets.bottom + 90, left: 24, right: 24, textAlign: "center" }}>{notice}</Text>}{typeCode && <View style={{ position: 'absolute', bottom: insets.bottom + 24, left: 24, right: 24 }}><Button label="type the code instead" onPress={typeCode} /></View>}</View>;
}
