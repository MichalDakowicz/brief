import { Switch, View } from 'react-native';
import { useUsbAwake } from './useUsbAwake';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';

export function UsbAwakeControls() {
  const awake = useUsbAwake();
  if (!awake.supported) return null;
  return <View style={{ gap: 8 }}>
    <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ flex: 1 }}>keep awake on USB</Text>
      <Switch accessibilityLabel="keep awake on USB" value={awake.enabled} onValueChange={awake.enable} trackColor={{ false: colors.selected, true: colors.live }} thumbColor={colors.text} />
    </View>
    <Text muted size={13}>only while brief is open and USB-connected · normal sleep after unplugging</Text>
  </View>;
}
