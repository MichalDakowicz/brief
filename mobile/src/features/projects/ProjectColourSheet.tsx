import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { colors } from '../../design/tokens';
import { ProjectOption } from './ProjectOption';
import { CustomColourSheet } from './CustomColourSheet';

const palette = [['lime', '#A3E635'], ['purple', '#8B5CF6'], ['blue', '#3B82F6'], ['green', '#10B981'], ['cyan', '#22D3EE'], ['amber', '#F59E0B'], ['rose', '#F43F5E'], ['orange', '#F97316'], ['slate', '#64748B']] as const;
export function ProjectColourSheet({ color, customColours, onCustom, choose, close }: { color: string; customColours: string[]; onCustom: (value: string) => void; choose: (value: string) => void; close: () => void }) {
  const [custom, setCustom] = useState(false);
  const swatch = (name: string, value: string) => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${name} colour ${value}`} accessibilityState={{ selected: color.toUpperCase() === value }} onPress={() => { choose(value); close(); }} style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: value, borderWidth: color.toUpperCase() === value ? 2 : 0, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>{color.toUpperCase() === value && <Icon name="check" size={18} color={colors.ground} />}</Pressable>;
  return <Sheet title="colour" onClose={close}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{palette.map(([name, value]) => swatch(name, value))}</View>
    {!!customColours.length && <><Text mono muted size={12}>yours</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{customColours.filter(value => /^#[\dA-F]{6}$/.test(value)).map(value => swatch('custom', value))}</View></>}
    <ProjectOption label="a colour of your own" icon="design" onPress={() => setCustom(true)} />
    {custom && <CustomColourSheet initial={color} close={() => setCustom(false)} onChoose={value => { onCustom(value); choose(value); setCustom(false); close(); }} />}
  </Sheet>;
}
