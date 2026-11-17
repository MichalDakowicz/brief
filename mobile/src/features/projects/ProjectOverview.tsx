import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { projectOverviewGroups } from '@brief/ui';
import { stateLabels, type Brief, type Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';

export function ProjectOverview({ project, briefs, openBrief, editOverview }: {
  project: Project;
  briefs: readonly Brief[];
  openBrief: (brief: Brief) => void;
  editOverview: () => void;
}) {
  const [section, setSection] = useState<string>();
  const groups = projectOverviewGroups(briefs);
  const active = groups.find((group) => group.label === section);
  const toggle = (label: string) => setSection((current) => current === label ? undefined : label);
  return (
    <>
    <View style={{ gap: 4 }}>
      {!!project.overview && <Text color={colors.secondary}>{project.overview}</Text>}
      <Pressable accessibilityRole="button" onPress={editOverview} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
        <Text muted size={13} style={{ textDecorationLine: 'underline' }}>{project.overview ? 'Edit overview' : 'Add overview'}</Text>
      </Pressable>
    </View>
    <View accessibilityLabel="Brief status" style={{ borderWidth: 1, borderColor: colors.edge, borderRadius: 12, padding: 10, gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {groups.map(({ label, briefs: items }) => (
          <Pressable key={label} accessibilityRole="button" accessibilityState={{ expanded: section === label }}
            onPress={() => toggle(label)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
            <Text size={13} weight="medium">{label} {items.length}</Text>
          </Pressable>
        ))}
      </View>
      {active && (active.briefs.length ? active.briefs.map((brief) => (
        <Pressable key={brief.id} accessibilityRole="button" onPress={() => openBrief(brief)}
          style={{ minHeight: 44, justifyContent: 'center', paddingVertical: 4 }}>
          <Text numberOfLines={2}>{brief.text}</Text>
          <Text mono muted size={12}>{stateLabels[brief.state]}</Text>
        </Pressable>
      )) : <Text muted>No briefs in this section.</Text>)}
    </View>
    </>
  );
}
