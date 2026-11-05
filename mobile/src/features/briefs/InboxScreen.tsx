import { InboxEmptyState } from '@brief/ui';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { BriefList } from './BriefList';
import { useData } from '../data/DataProvider';
import { kinds } from '../../lib/model';

export function InboxScreen({ sort }: { sort: number }) {
  const { data } = useData();
  const order = data.user_settings[0]?.kind_order ?? [...kinds];
  const briefs = data.briefs.filter(b => !b.archived && (b.state === 'blocked' || !b.project_id)).sort((a, b) => sort === 2 ? order.indexOf(a.kind) - order.indexOf(b.kind) : sort === 1 ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at));
  return <Page title="inbox" count={briefs.length} action={<Text mono muted size={12}>{['newest first','oldest first','by type'][sort]}</Text>}><BriefList briefs={briefs} filing filingSort={sort} /><InboxEmptyState count={briefs.length} render={({ title, detail }) => <Text mono muted size={13} style={{ paddingTop: 120, textAlign: 'center' }}>{title} · {detail}</Text>} /></Page>;
}
