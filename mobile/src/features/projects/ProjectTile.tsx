import { useEffect, useState } from 'react';
import { briefCountLabel, projectTileLabel, ProjectTileIndicators, visual } from '@brief/ui';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Project } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { colors } from '../../design/tokens';
import { ProjectArt } from './ProjectArt';
import { useTextScale } from '../../ui/DisplayPreferences';

export function ProjectTile({ project, width, count, glitches, hidden, fresh = false, open, menu }: { project: Project; width: number; count: number; glitches: number; hidden: boolean; fresh?: boolean; open: () => void; menu: () => void }) {
  const scale = useTextScale();
  const [seen, setSeen] = useState(fresh); const [expired, setExpired] = useState(false);
  if (seen !== fresh) { setSeen(fresh); setExpired(false); }
  const corner = fresh && !expired;
  useEffect(() => { if (!fresh) return; const timer = setTimeout(() => setExpired(true), 1200); return () => clearTimeout(timer); }, [fresh]);
  return <View style={{ width, gap: 6 }}>
    <Pressable disabled={hidden} accessibilityRole="button" accessibilityLabel={projectTileLabel(project.name, count, glitches, project.pinned)} onPress={open} onLongPress={menu} delayLongPress={400} style={{ width, height: width, borderRadius: 20, overflow: 'hidden' }}>
      <ProjectArt project={project} size={width} glyphSize={scale > 1 ? 46 : 32} />
      <ProjectTileIndicators
        pinned={project.pinned}
        glitches={glitches}
        renderPin={() => <View style={{ position: 'absolute', top: 7, left: 7, width: visual.tileBadgeSize, height: visual.tileBadgeSize, borderRadius: visual.pillRadius, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }}><Icon name="pin" size={visual.tileBadgeIcon} color={colors.text} /></View>}
        renderGlitches={(count) => <View style={{ position: 'absolute', top: 6, right: 6, minWidth: visual.tileBadgeSize, height: visual.tileBadgeSize, paddingHorizontal: 5, flexDirection: 'row', gap: 3, borderRadius: visual.pillRadius, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }}><Icon name="glitch" size={visual.tileBadgeIcon} color={colors.rose} /><Text mono size={visual.tileBadgeText} color={colors.rose}>{count}</Text></View>}
      />
      {corner && <Svg pointerEvents="none" width={20} height={20} style={{ position: 'absolute', right: 0, top: 0 }}><Path d="M0 0H20V20Z" fill={colors.ground} /><Path d="M0 0V20H20Z" fill={colors.raised} /></Svg>}
    </Pressable>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text size={scale > 1 ? 18 / scale : 14} weight="medium" style={{ flex: 1 }}>{project.name}</Text><IconButton disabled={hidden} name="more" size={16} label={`options for ${project.name}`} onPress={menu} style={{ minWidth: 26, minHeight: 26 }} /></View>
    <Text mono muted size={11}>{corner ? 'new' : briefCountLabel(count)}</Text>
  </View>;
}
