import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { projectOverviewGroups } from '@brief/ui';
import { stateLabels, type Brief, type Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';

export function ProjectOverview({ project, shelfName, briefs, openBrief }: {
  project: Project;
  shelfName?: string;
  briefs: readonly Brief[];
  openBrief: (brief: Brief) => void;
}) {
  const [section, setSection] = useState<string>();
  const groups = projectOverviewGroups(briefs);
  const active = groups.find((group) => group.label === section);
  const toggle = (label: string) => setSection((current) => current === label ? undefined : label);
  return (
    <View accessibilityLabel="Project overview" style={{ borderWidth: 1, borderColor: colors.edge, borderRadius: 12, padding: 10, gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[{ label: 'About', count: undefined }, ...groups.map((group) => ({ label: group.label, count: group.briefs.length }))].map(({ label, count }) => (
          <Pressable key={label} accessibilityRole="button" accessibilityState={{ expanded: section === label }}
            onPress={() => toggle(label)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
            <Text size={13} weight="medium">{label}{count === undefined ? '' : ' ' + count}</Text>
          </Pressable>
        ))}
      </View>
      {section === 'About' && (
        <View style={{ gap: 5 }}>
          <Text>Project · {project.name}</Text>
          {shelfName && <Text muted>Shelf · {shelfName}</Text>}
          {project.repo_url && <Text muted>Repository · {project.repo_url}</Text>}
        </View>
      )}
      {active && (active.briefs.length ? active.briefs.map((brief) => (
        <Pressable key={brief.id} accessibilityRole="button" onPress={() => openBrief(brief)}
          style={{ minHeight: 44, justifyContent: 'center', paddingVertical: 4 }}>
          <Text numberOfLines={2}>{brief.text}</Text>
          <Text mono muted size={12}>{stateLabels[brief.state]}</Text>
        </Pressable>
      )) : <Text muted>No briefs in this section.</Text>)}
    </View>
  );
}
