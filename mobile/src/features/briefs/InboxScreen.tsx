import { InboxEmptyState, inboxSorts, visual } from '@brief/ui';
import { inboxBriefs } from '@brief/core/briefPresentation';
import { View } from 'react-native';
import { Icon } from '../../ui/Icon';
import { colors } from '../../design/tokens';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { BriefList } from './BriefList';
import { useData } from '../data/DataProvider';

export function InboxScreen({ sort }: { sort: number }) {
  const { data } = useData();
  const groups = inboxBriefs(data.briefs, data.questions, inboxSorts[sort] ?? inboxSorts[0], data.user_settings[0]?.kind_order);
  const count = groups.waiting.length + groups.unfiled.length;
  return <Page title="inbox" count={count} action={<Text mono muted size={12}>{inboxSorts[sort]}</Text>}>
    <BriefList {...groups} />
    <InboxEmptyState count={count} render={({ title, detail }) => (
      <View style={{ paddingTop: 104, gap: visual.emptyGap, alignItems: 'center' }}>
        <Icon name="check" size={visual.emptyIcon} color={colors.quiet} />
        <Text accessibilityRole="header" size={visual.emptyTitle} weight="medium" color={colors.secondary}>{title}</Text>
        <Text mono muted size={visual.emptyDetail} style={{ textAlign: 'center' }}>{detail}</Text>
      </View>
    )} />
  </Page>;
}
