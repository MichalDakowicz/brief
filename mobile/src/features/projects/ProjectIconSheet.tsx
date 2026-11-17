import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { colors } from '../../design/tokens';
import { ProjectOption } from './ProjectOption';

const icons = ['sun', 'term', 'radar', 'pulse', 'globe', 'house', 'note', 'cube', 'spark', 'layers', 'server', 'sigma', 'cap', 'lidar', 'sonar'];
export function ProjectIconSheet({ icon, choose, upload, close }: { icon: string; choose: (value: string) => void; upload: () => void; close: () => void }) {
  const [width, setWidth] = useState(350);
  return <Sheet title="icon" onClose={close}>
    <Text mono muted size={12}>an svg keeps its colours or uses one colour · a png or jpg becomes a picture, cropped</Text>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {[...icons, ...(icon.startsWith('svg:') ? [icon] : [])].map(name => <Pressable key={name} accessibilityRole="button" accessibilityLabel={name.startsWith('svg:') ? 'uploaded SVG icon' : `${name} icon`} accessibilityState={{ selected: icon === name || icon === 'terminal' && name === 'term' }} onPress={() => { choose(name); close(); }} style={{ width: (width - 24) / 5, minHeight: 46, borderRadius: 12, backgroundColor: icon === name ? colors.selected : colors.plate, borderWidth: 1.5, borderColor: icon === name ? '#A3E63573' : 'transparent', alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={name} size={26} color={colors.secondary} /></Pressable>)}
    </View>
    <ProjectOption label="upload SVG or picture" icon="up" onPress={upload} />
  </Sheet>;
}
