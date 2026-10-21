import { Pressable, View } from 'react-native';
import type { Brief } from '../../lib/model';
import { age, stateLabels } from '../../lib/model';
import { colors } from '../../design/tokens';
import { KindIcon } from '../../ui/KindIcon';
import { Icon } from '../../ui/Icon';
import { Text } from '../../ui/Text';
import { MarkdownText } from '../../ui/MarkdownText';
import { IconButton } from '../../ui/IconButton';
import { useNavigation } from '../navigation/Navigation';
import { useData } from '../data/DataProvider';

export function BriefRow({ brief, held, onHold, onMenu, lately = false, file }: { brief: Brief; held?: boolean; onHold?: () => void; onMenu?: () => void; lately?: boolean; file?: () => void }) {
  const nav = useNavigation(); const { data } = useData(); const project = data.projects.find(p => p.id === brief.project_id);
  const question = data.questions.find(q => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at);
  return <View style={{ borderRadius: 14, backgroundColor: held || brief.state === 'blocked' ? colors.panel : 'transparent', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${brief.text}, ${brief.kind}, ${project?.name ?? 'to brief'}, ${stateLabels[brief.state]}${held ? ', held' : ''}`} accessibilityState={{ selected: held }} onPress={() => held ? onHold?.() : nav.go({ screen: 'brief', id: brief.id })} onLongPress={onHold ?? onMenu} delayLongPress={400} style={{ flex: 1, minHeight: 60, flexDirection: 'row', gap: 8, paddingVertical: 12 }}><View style={{ width: 24, paddingTop: 2 }}>{held ? <Icon name="check" size={18} color={colors.live} /> : <KindIcon kind={brief.kind} size={18} />}</View><View style={{ flex: 1, gap: 4 }}><MarkdownText size={16} weight="medium" style={{ lineHeight: 21 }}>{brief.text}</MarkdownText><Text mono size={12} muted>{lately ? project?.name ?? 'to brief' : `${brief.importance === 'high' ? 'high · ' : ''}${brief.agent ? `${brief.agent} · ` : ''}${stateLabels[brief.state]}`} · {age(brief.created_at)}</Text>{!lately && question && <Text mono size={12.5} color={colors.amber} numberOfLines={2}>{question.question}</Text>}</View></Pressable>
    {file ? <IconButton name="projects" label={`file ${brief.text}`} onPress={file} /> : <IconButton name="more" label={`options for ${brief.text}`} onPress={onMenu ?? (() => nav.go({ screen: 'brief', id: brief.id }))} />}
  </View>;
}
