import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '../../design/tokens';
import type { Brief, Chat, Project } from '../../lib/model';
import { kinds } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { KindIcon } from '../../ui/KindIcon';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { useTextScale } from '../../ui/DisplayPreferences';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { useBriefActions } from '../briefs/useBriefActions';
import { AnswerSheet } from '../briefs/AnswerSheet';
import { FileSheet } from '../briefs/FileSheet';
import { ProjectBriefRow } from './ProjectBriefRow';
import { ProjectGlyph, type ProjectGlyphName } from './ProjectGlyph';
import { projectDay, projectGroups } from './projectView';

export function ProjectBriefList({ briefs, project, chatFor, onFold, onItLayout }: { briefs: Brief[]; project: Project; chatFor: (brief: Brief) => Chat | undefined; onFold: (folds: string[]) => void; onItLayout: (y: number) => void }) {
  const scale = useTextScale(); const { data } = useData(); const nav = useNavigation(); const actions = useBriefActions();
  const [held, setHeld] = useState<string[]>([]); const [answer, setAnswer] = useState<string>(); const [file, setFile] = useState<string[]>();
  const groups = projectGroups(briefs, project.view, chatFor, data.user_settings[0]?.kind_order);
  const folds = project.folded_sections;
  const folded = (label: string) => label === 'finished' ? !folds.includes('expanded:finished') : folds.includes(label);
  const toggle = (label: string) => {
    if (label === 'finished') { const open = folded(label); onFold([...folds.filter(f => f !== 'expanded:finished' && f !== 'finished'), ...(open ? ['expanded:finished'] : [])]); }
    else onFold(folds.includes(label) ? folds.filter(f => f !== label) : [...folds, label]);
  };
  return <View style={{ gap: 6 }}>{groups.filter(group => group.items.length).map(group => <View key={group.label} onLayout={group.label === 'on it' ? event => onItLayout(event.nativeEvent.layout.y) : undefined}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${group.label}, ${group.items.length}, ${folded(group.label) ? 'expand' : 'collapse'}`} accessibilityState={{ expanded: !folded(group.label) }} onPress={() => toggle(group.label)} style={{ minHeight: group.label === 'finished' ? 54 : 38, flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: group.label === 'finished' ? 4 : 0 }}>
      {project.view === 'kind' ? <KindIcon kind={group.label as typeof kinds[number]} size={15} /> : <ProjectGlyph name={project.view === 'days' ? 'days' : group.label as ProjectGlyphName} size={15} color={group.label === 'needs you' ? colors.amber : group.label === 'on it' ? colors.live : colors.secondary} />}
      {group.label === 'finished' ? <View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" size={scale > 1 ? 18 / scale : 15} weight="semibold" muted>finished</Text><Text mono size={11.5} color={colors.quiet}>done {group.items.filter(b => b.state === 'done' && !b.archived).length} · parked {group.items.filter(b => b.state === 'parked' && !b.archived).length} · archive {group.items.filter(b => b.archived).length}</Text></View> : <><Text accessibilityRole="header" size={scale > 1 ? 18 / scale : 15} weight="semibold" color={group.label === 'needs you' ? colors.amber : colors.text}>{project.view === 'days' ? projectDay(group.label) : group.label}</Text><Text mono muted size={12} style={{ flex: 1 }}>{group.items.length}</Text></>}<Icon name={folded(group.label) ? 'next' : 'down'} size={15} color={group.label === 'finished' ? colors.quiet : colors.muted} />
    </Pressable>
    {!folded(group.label) && group.items.map(brief => <ProjectBriefRow key={brief.id} brief={brief} chat={chatFor(brief)} question={data.questions.find(q => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at)} held={held.includes(brief.id)} selecting={!!held.length} hold={() => setHeld(old => old.includes(brief.id) ? old.filter(id => id !== brief.id) : [...old, brief.id])} menu={() => actions.menu(brief)} answer={() => setAnswer(brief.id)} />)}
  </View>)}
    {!!held.length && <View style={{ padding: 8, gap: 8, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.panel, borderRadius: 20 }}><Text mono muted size={12}>{held.length} held</Text><Button label="file" tone="live" onPress={() => setFile(held)} /><Button label="send" onPress={() => nav.go({ screen: 'new-chat', briefIds: held })} /><Button label="copy prompt" onPress={() => { void actions.copyPrompt(briefs.filter(b => held.includes(b.id))); }} /><Button label="set state" onPress={() => actions.setState(briefs.filter(b => held.includes(b.id)))} /><Button label="drop" tone="rose" onPress={() => { void actions.drop(briefs.filter(b => held.includes(b.id))); setHeld([]); }} /><IconButton name="close" label="clear held" onPress={() => setHeld([])} /></View>}
    {answer && <AnswerSheet questions={data.questions.filter(q => q.brief_id === answer && !q.answered_at && !q.dismissed_at)} onClose={() => setAnswer(undefined)} />}
    {file && <FileSheet ids={file} onClose={() => { setFile(undefined); setHeld([]); }} />}
  </View>;
}
