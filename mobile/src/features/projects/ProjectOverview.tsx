import { Pressable, View } from 'react-native';
import type { Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';

export function ProjectOverview({ project, editOverview }: {
  project: Project;
  editOverview: () => void;
}) {
  return (
    <View style={{ gap: 4 }}>
      {!!project.overview && <Text color={colors.secondary}>{project.overview}</Text>}
      <Pressable accessibilityRole="button" onPress={editOverview} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
        <Text muted size={13} style={{ textDecorationLine: 'underline' }}>{project.overview ? 'Edit overview' : 'Add overview'}</Text>
      </Pressable>
    </View>
  );
}
