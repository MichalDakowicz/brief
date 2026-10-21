import { useEffect, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../design/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { useNavigation } from './Navigation';
import { useData } from '../data/DataProvider';
import { isOnline } from '../../lib/model';

export function NavIslands({ raw, action }: { raw: boolean; action: () => void }) {
  const nav = useNavigation(); const { data } = useData(); const insets = useSafeAreaInsets(); const [keyboard, setKeyboard] = useState(false);
  useEffect(() => { const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true)); const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false)); return () => { show.remove(); hide.remove(); }; }, []);
  if (keyboard || ['chat','new-chat','settings','search'].includes(nav.route.screen)) return null;
  const current = nav.route.screen === 'project' ? 'projects' : nav.route.screen;
  const pc = data.pcs.find(p => p.id === data.user_settings[0]?.selected_pc_id) ?? data.pcs[0]; const waiting = data.chats.some(c => c.state === 'needs_you'); const unread = data.chats.some(c => c.debrief && !c.debrief_read_at);
  const activeStyle = { backgroundColor: colors.selected, borderWidth: 1.5, borderColor: '#A3E63573' };
  const slot = { width: 42, height: 42, borderRadius: 99, alignItems: 'center' as const, justifyContent: 'center' as const };
  const actionIcon: IconName = nav.route.screen === 'brief' || nav.route.screen === 'project' ? 'back' : current === 'dump' ? raw ? 'list' : 'note' : current === 'inbox' ? 'sort' : 'plus';
  return <View style={{ position: 'absolute', bottom: insets.bottom + 12, alignSelf: 'center', flexDirection: 'row', gap: 8 }}><Pressable accessibilityRole="button" accessibilityLabel={current === 'dump' ? raw ? 'normal dump mode' : 'raw dump mode' : current === 'inbox' ? 'change sort' : current === 'projects' ? 'new project' : current === 'chats' ? 'new chat' : 'back'} onPress={action} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: actionIcon === 'back' ? colors.plate : colors.live, alignItems: 'center', justifyContent: 'center' }}><Icon name={actionIcon} color={actionIcon === 'back' ? colors.text : colors.ground} /></Pressable><View style={{ padding: 5, height: 54, borderRadius: 27, backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.edge, flexDirection: 'row' }}>{(['dump','projects','inbox','chats'] as const).map(screen => <Pressable key={screen} accessibilityRole="tab" accessibilityLabel={screen} accessibilityState={{ selected: current === screen }} onPress={() => nav.root({ screen })} style={[slot, current === screen && activeStyle]}><Icon name={screen === 'inbox' ? 'dump' : screen} size={20} color={current === screen ? colors.text : colors.secondary} />{((screen === 'inbox' && data.questions.some(q => !q.answered_at && !q.dismissed_at)) || screen === 'chats' && (waiting || unread)) && <View style={{ position: 'absolute', right: 5, top: 5, height: 8, width: 8, borderRadius: 4, backgroundColor: screen === 'inbox' || waiting ? colors.amber : colors.live }} />}</Pressable>)}</View><Pressable accessibilityRole="tab" accessibilityLabel={`desk, ${pc?.name ?? 'no pc'}, ${isOnline(pc) ? 'online' : 'offline'}`} accessibilityState={{ selected: current === 'desk' }} onPress={() => nav.root({ screen: 'desk' })} style={[{ width: 54, height: 54, borderRadius: 27, borderWidth: 1, borderColor: colors.edge, borderStyle: pc && isOnline(pc) ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plate }, current === 'desk' && activeStyle]}><Icon name="desk" /></Pressable></View>;
}
