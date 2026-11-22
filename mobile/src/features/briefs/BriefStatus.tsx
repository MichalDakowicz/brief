import { BriefAnswerChip } from './BriefAnswerChip';
import { View } from 'react-native';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { colors } from '../../design/tokens';
import type { Brief } from '../../lib/model';

export function BriefStatus({ brief, answer }: { brief: Brief; answer: () => void }) {
  const { data } = useData(); const nav = useNavigation();
  const ids = data.chat_messages.filter(message => Array.isArray(message.payload.brief_ids) && message.payload.brief_ids.includes(brief.id)).map(message => message.chat_id);
  const chat = data.chats.find(item => ids.includes(item.id));
  const waiting = data.questions.filter(question => question.brief_id === brief.id && !question.answered_at && !question.dismissed_at);
  const label = brief.archived ? 'archived · only in search' : brief.state === 'blocked' ? `${brief.agent ?? 'agent'} · needs you` : brief.state === 'doing' ? `${brief.agent ?? 'you'} · ${chat?.step ?? 'on it'}` : brief.state === 'done' ? `${brief.agent ?? 'you'} · done` : 'parked';
  return <View style={{ minHeight: 50, borderRadius: 16, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.panel, borderWidth: 1, borderColor: waiting.length ? '#FBBF2473' : colors.line }}><Text mono size={12} color={waiting.length ? colors.amber : colors.secondary} style={{ flex: 1 }}>{label}</Text>{waiting.length ? <BriefAnswerChip optionCount={waiting[0]!.options.length} questionCount={waiting.length} onPress={answer} /> : chat && <Button label={chat.debrief ? 'debrief' : 'chat'} onPress={() => nav.go({ screen: 'chat', id: chat.id })} style={{ minHeight: 38, paddingVertical: 6, paddingHorizontal: 12 }} />}</View>;
}
