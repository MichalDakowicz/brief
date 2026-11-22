import { BriefAnswerAction, visual } from '@brief/ui';
import { Pressable } from 'react-native';
import { colors } from '../../design/tokens';
import { Icon } from '../../ui/Icon';
import { Text } from '../../ui/Text';

export function BriefAnswerChip({ optionCount, questionCount, onPress }: { optionCount: number; questionCount?: number; onPress: () => void }) {
  return <BriefAnswerAction optionCount={optionCount} questionCount={questionCount} onPress={onPress}
    render={({ label, accessibleLabel, onPress: press }) => (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibleLabel} onPress={press}
        style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: visual.chipHeight, paddingHorizontal: visual.chipPadding,
          paddingVertical: 5, borderRadius: visual.pillRadius, borderWidth: 1, borderColor: '#FBBF2480',
          flexDirection: 'row', alignItems: 'center', gap: visual.chipGap, backgroundColor: pressed ? colors.raised : 'transparent' })}>
        <Text size={visual.chipText} color={colors.amber}>{label}</Text>
        <Icon name="next" size={13} color={colors.amber} />
      </Pressable>
    )} />;
}
