import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { isOnline } from '../../lib/model';
import { useUI } from '../../ui/UIProvider';
import { Text } from '../../ui/Text';
import { Icon, type IconName } from '../../ui/Icon';
import { Button } from '../../ui/Button';
import { colors } from '../../design/tokens';

const groups: { label: string; rows: [string, string, IconName][] }[] = [
  { label: 'on this phone', rows: [['dump', 'raw by default, the last project, the default kind, how a project opens', 'dump'], ['display', 'density, text size, haptics, where brief opens', 'text'], ['notifications', 'what pings you, where, quiet hours, nudges', 'bell']] },
  { label: 'agents', rows: [['agents', 'claude code, codex · the default agent and access · tokens', 'bot'], ['recipes and rules', 'what an agent does with each kind, and what it must follow', 'book'], ['keys', '@ files · $ commands · / skills, and your own', 'key']] },
  { label: 'your pc', rows: [['devices and pairing', 'your pc, this phone, other devices', 'desk'], ['night shift', 'runs on a paired pc', 'clock'], ['usage and accounts', 'comes from the agents on a paired pc', 'list']] },
];
export function SettingsIndex({ signout }: { signout: () => void }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const [identity, setIdentity] = useState({ email: '', provider: '' });
  useEffect(() => { let active = true; void supabase.auth.getSession().then(({ data }) => { if (active && data.session) setIdentity({ email: data.session.user.email ?? '', provider: String(data.session.user.app_metadata.provider ?? 'email') }); }); return () => { active = false; }; }, []);
  const name = String(store.data.profiles[0]?.display_name || 'you'); const pc = store.data.pcs.find(item => item.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0];
  return <View style={{ gap: 24 }}><Pressable accessibilityRole="button" accessibilityLabel="account" onPress={() => nav.go({ screen: 'settings', section: 'account' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' }}><Text>{name[0]?.toLowerCase()}</Text></View><View style={{ flex: 1, gap: 5 }}><Text size={20} weight="semibold">{name}</Text>{!!identity.email && <Text mono muted size={12}>{identity.email} · {identity.provider}</Text>}<Text mono muted size={12}>{store.data.briefs.filter(b => !b.archived).length} briefs · {store.data.briefs.filter(b => !b.archived && b.state === 'open').length} open · {store.data.projects.length} projects</Text></View></Pressable>
    {groups.map((group, index) => <View key={group.label}><Pressable disabled={index !== 2} accessibilityRole={index === 2 ? 'button' : 'header'} onPress={() => ui.menu('your pcs', [...store.data.pcs.map(item => ({ label: item.name, detail: isOnline(item) ? 'online' : 'offline', action: () => { void store.mutate('user_settings', 'update', { user_id: store.userId, selected_pc_id: item.id }, 'user_id'); } })), { label: 'pair another pc', action: () => nav.root({ screen: 'desk' }) }])} style={{ paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text mono muted size={12}>{index === 2 ? pc?.name ?? 'your pc' : group.label}</Text>{index === 2 && pc && <Text mono size={11} color={isOnline(pc) ? colors.live : colors.muted}>{isOnline(pc) ? 'online' : 'offline'}</Text>}</Pressable>
      {group.rows.map(([section, hint, icon]) => <Pressable key={section} accessibilityRole="button" onPress={() => nav.go({ screen: 'settings', section })} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.plate, backgroundColor: pressed ? colors.panel : 'transparent' })}><View style={{ width: 30, alignItems: 'center' }}><Icon name={icon} /></View><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="medium">{section}</Text><Text mono muted size={12}>{section === 'night shift' && pc?.settings.nightWindow ? String(pc.settings.nightWindow) : hint}</Text></View><Icon name="next" size={16} /></Pressable>)}
    </View>)}
    <View style={{ minHeight: 50, justifyContent: 'center' }}><Text mono muted size={12}>brief {Constants.expoConfig?.version ?? '0.1.0'}</Text></View><Button label="sign out" tone="rose" onPress={signout} />
  </View>;
}
