import { useEffect, useState } from 'react';
import { folderCorner } from '@brief/ui';
import { Animated, Platform, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Folder, Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { ProjectArt } from './ProjectArt';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { useTextScale } from '../../ui/DisplayPreferences';

export function FolderTile({ folder, projects, width, open, toggle, menu }: { folder: Folder; projects: Project[]; width: number; open: boolean; toggle: () => void; menu: () => void }) {
  const reduced = useReducedMotion(); const scale = useTextScale();
  const [front] = useState(() => new Animated.Value(open ? 1 : 0));
  const [sheets] = useState(() => new Animated.Value(open ? 0 : 1));
  useEffect(() => {
    if (reduced !== false) { front.setValue(open ? 1 : 0); sheets.setValue(open ? 0 : 1); return; }
    const animation = Animated.parallel([
      Animated.timing(front, { toValue: open ? 1 : 0, duration: 240, delay: open ? 0 : 360 + Math.max(0, projects.length - 1) * 70, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(sheets, { toValue: open ? 0 : 1, duration: 0, delay: open ? 0 : 360 + Math.max(0, projects.length - 1) * 70, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    animation.start(); return () => animation.stop();
  }, [open, reduced, front, sheets, projects.length]);
  return <View style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`${folder.name}, folder, ${projects.length} projects, ${open ? 'close' : 'open'}`} aria-expanded={open} accessibilityState={{ expanded: open }} onPress={toggle} onLongPress={menu} delayLongPress={400} style={{ width, height: width }}>
    <View style={{ position: 'absolute', left: 0, top: 0, width: '48%', height: '22%', borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: colors.plate }} />
    <View style={{ position: 'absolute', left: 0, right: 0, top: '9%', bottom: 0, borderRadius: 20, borderTopLeftRadius: 0, backgroundColor: colors.plate }} />
    {projects.slice(0, 3).map((project, i) => <Animated.View key={project.id} style={{ opacity: sheets, position: 'absolute', top: '14%', left: `${8 + i * 14}%`, width: '58%', aspectRatio: 1, borderRadius: 12, backgroundColor: project.color, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${[-7, 3, -2][i]}deg` }], boxShadow: '0 2px 6px rgba(0,0,0,.3)' }}><ProjectArt project={project} size={width * .58} radius={12} glyphSize={17} /></Animated.View>)}
    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '48%', transformOrigin: 'bottom', transform: [{ scaleY: front.interpolate({ inputRange: [0, 1], outputRange: [1, 40 / 48] }) }], borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 20, backgroundColor: '#2A2E34', boxShadow: '0 -8px 16px rgba(0,0,0,.4)' }}>
      <Svg pointerEvents="none" width={folderCorner.size} height={folderCorner.size} viewBox="0 0 20 20" style={{ position: 'absolute', right: 0, bottom: 0 }}>
        <Path d={folderCorner.cutout} fill={colors.ground} />
        <Path d={folderCorner.flap} fill={folderCorner.flapColor} />
      </Svg>
    </Animated.View>
    <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 10 }}><Text mono size={12} color={colors.secondary}>{projects.length}</Text></View>
    {open && <View style={{ position: 'absolute', right: 8, top: 12 }}><Icon name="close" size={16} /></View>}
  </Pressable><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="projects" size={12} color={colors.secondary} /><Text size={scale > 1 ? 18 / scale : 14} weight="medium" style={{ flexShrink: 1 }} onPress={toggle}>{folder.name}</Text></View><Text mono muted size={11} onPress={menu}>{open ? `close ${folder.name}` : `folder · ${projects.length}`}</Text></View>;
}
