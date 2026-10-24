import { useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { hexToHSV, hsvToHex, normalizeHex, type HSV } from '../../lib/projectColour';

export function CustomColourSheet({ initial, onChoose, close }: { initial: string; onChoose: (value: string) => void; close: () => void }) {
  const [hsv, setHSV] = useState(() => hexToHSV(initial)); const [hex, setHex] = useState(initial); const [width, setWidth] = useState(320);
  const change = (value: HSV) => { setHSV(value); setHex(hsvToHex(value)); };
  const update = (x: number, y?: number) => change(y === undefined ? { ...hsv, h: Math.max(0, Math.min(1, x / width)) * 360 } : { ...hsv, s: Math.max(0, Math.min(1, x / width)), v: 1 - Math.max(0, Math.min(1, y / 180)) });
  const gesture = (hue: boolean) => PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: event => update(event.nativeEvent.locationX, hue ? undefined : event.nativeEvent.locationY), onPanResponderMove: event => update(event.nativeEvent.locationX, hue ? undefined : event.nativeEvent.locationY) }).panHandlers;
  const valid = normalizeHex(hex);
  return <Sheet title="your colour" onClose={close}>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ gap: 18 }}>
      <View {...gesture(false)} accessible accessibilityRole="adjustable" accessibilityLabel="colour saturation and brightness" accessibilityValue={{ min: 0, max: 100, now: Math.round(hsv.v * 100), text: `saturation ${Math.round(hsv.s * 100)} percent, brightness ${Math.round(hsv.v * 100)} percent` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'moreSaturation', label: 'more saturation' }, { name: 'lessSaturation', label: 'less saturation' }]} onAccessibilityAction={event => { const name = event.nativeEvent.actionName; change(name.includes('Saturation') ? { ...hsv, s: Math.max(0, Math.min(1, hsv.s + (name === 'moreSaturation' ? .05 : -.05))) } : { ...hsv, v: Math.max(0, Math.min(1, hsv.v + (name === 'increment' ? .05 : -.05))) }); }} style={{ height: 180, borderRadius: 14, overflow: 'hidden', backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }}>
        <Svg pointerEvents="none" width="100%" height="100%"><Defs><LinearGradient id="colour-white"><Stop offset={0} stopColor="white" /><Stop offset={1} stopColor="white" stopOpacity={0} /></LinearGradient><LinearGradient id="colour-black" x1={0} y1={0} x2={0} y2={1}><Stop offset={0} stopColor="black" stopOpacity={0} /><Stop offset={1} stopColor="black" /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#colour-white)" /><Rect width="100%" height="100%" fill="url(#colour-black)" /></Svg>
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(width - 16, hsv.s * width - 8)), top: Math.max(0, Math.min(164, (1 - hsv.v) * 180 - 8)), width: 16, height: 16, borderRadius: 99, borderWidth: 2, borderColor: 'white', boxShadow: '0 0 0 1px #00000080' }} />
      </View>
      <View {...gesture(true)} accessible accessibilityRole="adjustable" accessibilityLabel="hue" accessibilityValue={{ min: 0, max: 360, now: Math.round(hsv.h) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={event => change({ ...hsv, h: (hsv.h + (event.nativeEvent.actionName === 'increment' ? 5 : 355)) % 360 })} style={{ height: 30, justifyContent: 'center' }}>
        <Svg pointerEvents="none" width="100%" height={14}><Defs><LinearGradient id="colour-hue">{['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'].map((color, index) => <Stop key={index} offset={index / 6} stopColor={color} />)}</LinearGradient></Defs><Rect width="100%" height={14} rx={7} fill="url(#colour-hue)" /></Svg>
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(width - 22, hsv.h / 360 * width - 11)), width: 22, height: 22, borderRadius: 99, borderWidth: 2, borderColor: 'white', backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }} />
      </View>
    </View>
    <Text mono muted size={12}>hex colour</Text><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Field accessibilityLabel="hex colour" value={hex} autoCapitalize="characters" maxLength={7} invalid={!valid} onChangeText={value => { setHex(value); const normalized = normalizeHex(value); if (normalized) setHSV(hexToHSV(normalized)); }} style={{ flex: 1 }} /><View accessibilityLabel={`preview ${valid ?? hsvToHex(hsv)}`} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: valid ?? hsvToHex(hsv) }} /></View>
    {!valid && <Text mono size={12}>use a hex colour like #A3E635</Text>}
    <Button label="use colour" tone="live" disabled={!valid} onPress={() => { if (valid) onChoose(valid); }} />
  </Sheet>;
}
