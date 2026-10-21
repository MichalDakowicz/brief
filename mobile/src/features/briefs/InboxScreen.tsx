import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { BriefList } from './BriefList';
import { useData } from '../data/DataProvider';
import { kinds } from '../../lib/model';

export function InboxScreen({ sort }: { sort: number }) {
  const { data } = useData();
  const briefs = data.briefs.filter(b => !b.archived && (b.state === 'blocked' || !b.project_id)).sort((a, b) => sort === 2 ? kinds.indexOf(a.kind) - kinds.indexOf(b.kind) : sort === 1 ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at));
  return <Page title="inbox" subtitle={`${briefs.length} · ${['newest first','oldest first','by type'][sort]}`}><BriefList briefs={briefs} filing />{!briefs.length && <Text mono muted size={13} style={{ paddingTop: 120, textAlign: 'center' }}>nothing needs you · everything is filed</Text>}</Page>;
}
