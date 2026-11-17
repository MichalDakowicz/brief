import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '../../design/tokens';
import type { Brief, Chat, Project } from '../../lib/model';
import { kinds } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { KindIcon } from '../../ui/KindIcon';
import { useTextScale } from '../../ui/DisplayPreferences';
import { useData } from '../data/DataProvider';
import { useBriefActions } from '../briefs/useBriefActions';
import { AnswerSheet } from '../briefs/AnswerSheet';
import { ProjectBriefRow } from './ProjectBriefRow';
import { ProjectGlyph, type ProjectGlyphName } from './ProjectGlyph';
import { projectDay, projectGroups } from './projectView';

export function ProjectBriefList({ briefs, project, chatFor, onFold, onItLayout, held, toggleHeld }: { briefs: Brief[]; project: Project; chatFor: (brief: Brief) => Chat | undefined; onFold: (folds: string[]) => void; onItLayout: (y: number) => void; held: string[]; toggleHeld: (id: string) => void }) {
  const scale = useTextScale(); const { data } = useData(); const actions = useBriefActions();
  const [answer, setAnswer] = useState<string>();
  const groups = projectGroups(briefs, project.view, chatFor, data.user_settings[0]?.kind_order);
  const folds = project.folded_sections;
  const folded = (label: string) => label === 'finished' ? !folds.includes('expanded:finished') : folds.includes(label);
  const toggle = (label: string) => {
    if (label === 'finished') { const open = folded(label); onFold([...folds.filter(f => f !== 'expanded:finished' && f !== 'finished'), ...(open ? ['expanded:finished'] : [])]); }
    else onFold(folds.includes(label) ? folds.filter(f => f !== label) : [...folds, label]);
  };
  const row = (brief: Brief) => <ProjectBriefRow key={brief.id} brief={brief} view={project.view} chat={chatFor(brief)} question={data.questions.find(question => question.brief_id === brief.id && !question.answered_at && !question.dismissed_at)} questionCount={data.questions.filter(question => question.brief_id === brief.id && !question.answered_at && !question.dismissed_at).length} held={held.includes(brief.id)} selecting={!!held.length} hold={() => toggleHeld(brief.id)} menu={() => actions.menu(brief)} answer={() => setAnswer(brief.id)} />;
  return <View style={{ gap: 6 }}>{groups.filter(group => group.items.length).map(group => <View key={group.label} onLayout={group.label === 'on it' ? event => onItLayout(event.nativeEvent.layout.y) : undefined}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${group.label}, ${group.items.length}, ${folded(group.label) ? 'expand' : 'collapse'}`} accessibilityState={{ expanded: !folded(group.label) }} onPress={() => toggle(group.label)} style={{ minHeight: group.label === 'finished' ? 54 : 38, flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: group.label === 'finished' ? 4 : 0 }}>
      {project.view === 'kind' && group.label !== 'finished' ? <KindIcon kind={group.label as typeof kinds[number]} size={15} /> : <ProjectGlyph name={project.view === 'days' && group.label !== 'finished' ? 'days' : group.label as ProjectGlyphName} size={15} color={group.label === 'needs you' ? colors.amber : group.label === 'on it' || group.label === 'back' ? colors.live : colors.secondary} />}
      {group.label === 'finished' ? <View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" size={scale > 1 ? 18 / scale : 15} weight="semibold" muted>finished</Text><Text mono size={11.5} color={colors.quiet}>done {group.items.filter(b => b.state === 'done' && !b.archived).length} · parked {group.items.filter(b => b.state === 'parked' && !b.archived).length} · archive {group.items.filter(b => b.archived).length}</Text></View> : <><Text accessibilityRole="header" size={scale > 1 ? 18 / scale : 15} weight="semibold" color={group.label === 'needs you' ? colors.amber : colors.text}>{project.view === 'days' ? projectDay(group.label) : group.label}</Text><Text mono muted size={12} style={{ flex: 1 }}>{group.items.length}</Text></>}<Icon name={folded(group.label) ? 'next' : 'down'} size={15} color={group.label === 'finished' ? colors.quiet : colors.muted} />
    </Pressable>
    {!folded(group.label) && (group.label === 'finished' ? ['done', 'parked', 'archive'].map(status => {
      const items = group.items.filter(brief => status === 'archive' ? brief.archived : !brief.archived && brief.state === status);
      return items.length ? <View key={status}><View style={{ minHeight: 30, paddingTop: 8, paddingBottom: 2, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Icon name={status === 'archive' ? 'archive' : status === 'done' ? 'check' : 'clock'} size={14} /><Text mono muted size={12}>{status} {items.length}</Text></View>{items.map(row)}</View> : null;
    }) : group.items.map(row))}
  </View>)}

    {answer && <AnswerSheet questions={data.questions.filter(q => q.brief_id === answer && !q.answered_at && !q.dismissed_at)} onClose={() => setAnswer(undefined)} />}
  </View>;
}
