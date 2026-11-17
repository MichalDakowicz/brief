import { BriefAnswerAction, ProjectDebriefAction } from '@brief/ui';
import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { age, isOnline, type Brief, type Chat, type Question } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { KindIcon } from '../../ui/KindIcon';
import { MarkdownText } from '../../ui/MarkdownText';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { usePictureURL } from '../briefs/useMedia';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { useTextScale } from '../../ui/DisplayPreferences';
import { ProjectGlyph, ProjectSpinner } from './ProjectGlyph';
import { ProjectRunProgress } from './ProjectRunProgress';
import { isBack, projectDay } from './projectView';

export function ProjectBriefRow({ brief, chat, question, questionCount = 0, view = 'state', held, selecting, hold, menu, answer }: { brief: Brief; chat?: Chat; question?: Question; questionCount?: number; view?: 'state' | 'kind' | 'days'; held: boolean; selecting: boolean; hold: () => void; menu: () => void; answer: () => void }) {
  const { data } = useData(); const nav = useNavigation(); const reduced = useReducedMotion(); const scale = useTextScale();
  const picture = data.attachments.find(a => a.brief_id === brief.id && a.mime_type.startsWith('image/')); const pictureURL = usePictureURL(picture?.storage_path);
  const notes = data.brief_lines.filter(line => line.brief_id === brief.id).length;
  const [fresh, setFresh] = useState(() => Date.now() - Date.parse(brief.created_at) < 1500);
  const [arrival] = useState(() => new Animated.Value(fresh ? 0 : 1));
  useEffect(() => { Animated.timing(arrival, { toValue: 1, duration: reduced !== false ? 0 : 240, useNativeDriver: false }).start(); if (!fresh) return; const timer = setTimeout(() => setFresh(false), 1200); return () => clearTimeout(timer); }, [arrival, fresh, reduced]);
  const back = !brief.archived && !['doing', 'blocked'].includes(brief.state) && isBack(chat); const doing = brief.state === 'doing' && !brief.archived; const pc = data.pcs.find(p => p.id === chat?.pc_id); const paused = doing && !isOnline(pc);
  const finished = !back && (brief.archived || brief.state === 'done' || brief.state === 'parked');
  const ago = projectDay(brief.created_at) === 'yesterday' ? 'yesterday' : age(brief.created_at);
  const metadata = back ? `${chat.agent} · back ${age(chat.updated_at)} ago` : doing ? `${chat?.agent ?? brief.agent ?? ''}${paused ? ` · paused ${age(chat?.updated_at ?? brief.updated_at)}` : ` · ${age(chat?.created_at ?? brief.created_at)}`}` : `${ago}${notes ? ` · ${notes} ${notes === 1 ? 'note' : 'notes'}` : ''}`;
  return <Animated.View style={{ opacity: arrival, transform: [{ translateY: arrival.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
    <View style={{ paddingLeft: 6, paddingRight: 10, paddingTop: 11, paddingBottom: 12, borderRadius: 14, backgroundColor: held || fresh ? colors.panel : 'transparent', overflow: 'hidden' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${brief.text}, ${brief.kind}${held ? ', held' : ''}`} accessibilityState={{ selected: held }} onPress={() => selecting ? hold() : question && brief.state === 'blocked' ? answer() : chat && (doing || back) ? nav.go({ screen: 'chat', id: chat.id }) : nav.go({ screen: 'brief', id: brief.id })} onLongPress={hold} delayLongPress={400} accessibilityActions={[{ name: 'longpress', label: 'brief options' }]} onAccessibilityAction={event => { if (event.nativeEvent.actionName === 'longpress') menu(); }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={{ width: 24, paddingTop: 2 }}>{held ? <View style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: colors.live, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={14} color={colors.ground} /></View> : data.user_settings[0]?.preferences.kindGlyphs === false ? null : <KindIcon kind={brief.kind} size={18} />}</View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <MarkdownText size={scale > 1 ? 20 / scale : 16} weight="medium" numberOfLines={scale > 1 ? undefined : 1} style={{ color: finished ? brief.archived ? colors.quiet : brief.state === 'done' ? colors.secondary : colors.muted : colors.text }}>{brief.text}</MarkdownText>
          {question && brief.state === 'blocked' ? <Text mono size={12.5} color={colors.amber} numberOfLines={scale > 1 ? undefined : 2} style={{ marginTop: 5, lineHeight: 18.125 * scale }}>{question.agent ? `${question.agent} asks: ` : ''}{question.question}</Text> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 3 }}><Text mono muted size={12}>{brief.importance !== 'normal' ? `${brief.importance === 'high' ? '↑ ' : '↓ '}${brief.importance} · ` : ''}</Text>{doing && !paused && <ProjectSpinner size={11} />}<Text mono muted size={12}>{doing && !paused ? <Text mono size={12} color={colors.live}>{chat?.agent ?? brief.agent}</Text> : null}{doing && !paused ? metadata.slice((chat?.agent ?? brief.agent ?? '').length) : metadata}</Text></View>}
          {doing && <Text mono size={11.5} color={paused ? colors.muted : colors.secondary} style={{ marginTop: 5 }}>› {paused ? `waiting for ${pc?.name ?? 'your pc'}` : chat?.step ?? 'on it'}</Text>}
        </View>
        {back ? <ProjectDebriefAction available render={({ label, accessibleLabel }) => <Pressable accessibilityRole="button" accessibilityLabel={accessibleLabel} onPress={event => { event.stopPropagation(); nav.go({ screen: 'chat', id: chat.id }); }} style={{ borderRadius: 99, backgroundColor: colors.live, paddingVertical: 4, paddingHorizontal: 10 }}><Text mono size={12} color={colors.ground}>{label}</Text></Pressable>} /> : pictureURL ? <Image source={{ uri: pictureURL }} accessibilityLabel={picture?.name} style={{ width: 40, height: 40, borderRadius: 9 }} /> : null}
      </Pressable>
      {question && brief.state === 'blocked' && <BriefAnswerAction optionCount={question.options.length} questionCount={questionCount} onPress={answer} render={({ label, accessibleLabel, onPress }) => <Pressable accessibilityRole="button" accessibilityLabel={accessibleLabel} onPress={onPress} style={{ alignSelf: 'flex-start', marginLeft: 34, marginTop: 10, minHeight: 32, paddingLeft: 12, paddingRight: 9, borderRadius: 99, borderWidth: 1, borderColor: '#FBBF2480', flexDirection: 'row', alignItems: 'center', gap: 6 }}><ProjectGlyph name="state" size={14} color={colors.amber} /><Text size={13.5} color={colors.amber}>{label}</Text><Icon name="next" size={13} color={colors.amber} /></Pressable>} />}
      {doing && <ProjectRunProgress paused={paused} />}
      {(held || fresh) && <Svg pointerEvents="none" width={20} height={20} style={{ position: 'absolute', top: 0, right: 0 }}><Path d="M0 0H20V20Z" fill={colors.ground} /><Path d="M0 0V20H20Z" fill={colors.raised} /></Svg>}
    </View>
  </Animated.View>;
}
