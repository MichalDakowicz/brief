import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUsbAwake } from './useUsbAwake';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';

export function UsbAwakeNotice() {
  const awake = useUsbAwake();
  const insets = useSafeAreaInsets();
  if (!awake.active) return null;
  return <View style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 78, backgroundColor: colors.panel, borderColor: colors.edge, borderWidth: 1, borderRadius: 16, padding: 10, gap: 10, flexDirection: 'row', alignItems: 'center' }}>
    <Text mono size={12} style={{ flex: 1 }}>USB · screen stays awake</Text>
    <Button label="turn off keep-awake" onPress={() => awake.enable(false)} style={{ minHeight: 36, paddingVertical: 6, paddingHorizontal: 12 }} />
  </View>;
}
