import { briefStateLabel, briefPictures } from '@brief/core/briefPresentation';
import { noteCountLabel } from '@brief/ui';
import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Brief } from '../../lib/model';
import { age } from '../../lib/model';
import { colors } from '../../design/tokens';
import { KindIcon } from '../../ui/KindIcon';
import { Icon } from '../../ui/Icon';
import { Text } from '../../ui/Text';
import { MatchText } from '../../ui/MatchText';
import { MarkdownText } from '../../ui/MarkdownText';
import { Button } from '../../ui/Button';
import { useNavigation } from '../navigation/Navigation';
import { useData } from '../data/DataProvider';
import { usePictureURL } from './useMedia';
import { useReducedMotion } from '../../ui/useReducedMotion';

type Props = { highlight?: string; brief: Brief; held?: boolean; selecting?: boolean; onHold?: () => void; onMenu?: () => void; lately?: boolean; inbox?: boolean; file?: () => void };
export function BriefRow({ brief, held, selecting, onHold, onMenu, lately = false, inbox = false, file, highlight = '' }: Props) {
  const nav = useNavigation(); const { data, pendingBriefIds } = useData(); const project = data.projects.find(p => p.id === brief.project_id); const reduced = useReducedMotion();
  const question = data.questions.find(q => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at);
  const stateLabel = briefStateLabel(brief);
  const notes = data.brief_lines.filter(line => line.brief_id === brief.id).length;
  const location = project?.name ?? 'to brief';
  const metadata = lately ? [location, age(brief.created_at)] : inbox && question ? [location]
    : [inbox ? '' : stateLabel, brief.importance !== 'normal' ? brief.importance : '', brief.agent ?? (brief.state === 'doing' ? 'you' : ''), age(brief.created_at), notes ? noteCountLabel(notes) : ''].filter(Boolean);
  const picture = briefPictures(data.attachments, data.brief_lines, brief.id).cover[0]; const pictureURL = usePictureURL(picture?.storage_path);
  const [fresh, setFresh] = useState(() => Date.now() - new Date(brief.created_at).getTime() < 1500); const [arrival] = useState(() => new Animated.Value(fresh ? 0 : 1));
  useEffect(() => { Animated.timing(arrival, { toValue: 1, duration: reduced ? 0 : 240, useNativeDriver: false }).start(); if (!fresh) return; const timer = setTimeout(() => setFresh(false), 1200); return () => clearTimeout(timer); }, [arrival, reduced, fresh]);
  return <Animated.View style={{ opacity: arrival, transform: [{ translateY: arrival.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}><View style={{ borderRadius: 14, backgroundColor: held || fresh || !lately && brief.state === 'blocked' ? colors.panel : 'transparent', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${brief.text}, ${brief.kind}, ${project?.name ?? 'to brief'}${lately ? '' : `, ${stateLabel}`}${held ? ', held' : ''}`} aria-pressed={held} accessibilityState={{ selected: held }} onPress={() => selecting || held ? onHold?.() : nav.go({ screen: 'brief', id: brief.id })} onLongPress={onHold ?? onMenu} accessibilityActions={onMenu ? [{ name: 'activate', label: 'open brief' }, { name: 'longpress', label: 'brief options' }] : undefined} onAccessibilityAction={event => { if (event.nativeEvent.actionName === 'longpress') onMenu?.(); }} delayLongPress={400} style={({ pressed }) => ({ flex: 1, minHeight: 60, flexDirection: 'row', gap: 8, paddingVertical: 12, backgroundColor: pressed ? colors.plate : 'transparent' })}>
      <View style={{ width: 24, paddingTop: 2 }}>{held ? <Icon name="check" size={18} color={colors.live} /> : data.user_settings[0]?.preferences.kindGlyphs === false ? null : <KindIcon kind={brief.kind} size={18} />}</View><View style={{ flex: 1, minWidth: 0, gap: 4 }}>{highlight ? <MatchText query={highlight} size={16} weight="medium" numberOfLines={2} style={{ lineHeight: 21 }}>{brief.text}</MatchText> : <MarkdownText size={16} weight="medium" numberOfLines={lately ? undefined : 2} style={{ lineHeight: 21 }}>{brief.text}</MarkdownText>}<Text mono size={12} muted>{metadata.join(' · ')}</Text>{lately && pendingBriefIds.includes(brief.id) && <Text mono muted size={11} style={{ borderBottomWidth: 1, borderStyle: 'dashed', borderColor: colors.quiet, alignSelf: 'flex-start' }}>waiting to sync</Text>}{!lately && question && <Text mono size={12.5} color={colors.amber} numberOfLines={2}>{question.agent ? question.agent + ' asks: ' : ''}{question.question}</Text>}</View>
      {pictureURL && <Image source={{ uri: pictureURL }} accessibilityLabel={picture?.name} style={{ width: 40, height: 40, borderRadius: 10 }} />}
    </Pressable>
    {file && <Button label="file" icon="projects" onPress={file} style={{ minHeight: 32, paddingVertical: 5, paddingHorizontal: 10 }} />}
    {(fresh || held) && <Svg pointerEvents="none" width={14} height={14} style={{ position: 'absolute', top: 0, right: 0 }}><Path d="M0 0H14V14Z" fill={colors.ground} /><Path d="M0 0V14H14Z" fill={colors.selected} /></Svg>}
  </View></Animated.View>;
}
