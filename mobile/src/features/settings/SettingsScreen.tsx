import { AgentAccess } from './AgentAccess';
import { dumpSettings } from '@brief/ui';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { kinds, type Kind } from '../../lib/model';
import { supabase } from '../../lib/supabase';
import * as Crypto from 'expo-crypto';
import { notificationPermission } from './useNotifications';
import { TimeField } from './TimeField';
import { SettingsIndex } from './SettingsIndex';
import { Segmented } from '../../ui/Segmented';
import { AccountScreen } from './AccountScreen';
import { DeviceCode } from '../auth/DeviceCode';
import { briefSystem } from '../../../modules/brief-system';
import { projectOpeningView } from '../projects/projectView';
import { UsbAwakeControls } from './UsbAwakeControls';

export function SettingsScreen({ section }: { section?: string }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const settings = store.data.user_settings[0]; const prefs = settings?.preferences ?? {};
  const [rule, setRule] = useState(''); const [recipe, setRecipe] = useState<Kind>('idea'); const [instruction, setInstruction] = useState('');
  const save = async (patch: Record<string, unknown>) => {
    if (!settings) await store.mutate('user_settings', 'upsert', { user_id: store.userId }, 'user_id');
    await store.mutate('user_settings', 'update', { user_id: store.userId, ...patch }, 'user_id');
  };
  const preference = (key: string, value: unknown) => { void save({ preferences: { ...prefs, [key]: value } }); };
  const toggle = (label: string, key: string, defaultValue = false, help?: string) => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.plate }}><View style={{ flex: 1, gap: 4 }}><Text>{label}</Text>{help && <Text muted size={12}>{help}</Text>}</View><Switch accessibilityLabel={label} value={Boolean(prefs[key] ?? defaultValue)} onValueChange={value => { if (key === 'notifications' && value) void notificationPermission().then(granted => { preference(key, granted); if (!granted) ui.toast({ text: 'android is blocking notifications for brief — open its settings', tone: 'waiting' }); }); else preference(key, value); }} trackColor={{ false: colors.selected, true: colors.live }} thumbColor={colors.text} /></View>;
  const signout = async () => { if (await ui.confirm({ title: 'sign out?', body: 'your briefs stay in your account; sign back in any time.', keep: 'stay', action: 'sign out', signout: true })) { const result = await supabase.auth.signOut(); if (result.error) ui.toast({ text: result.error.message, tone: 'error' }); } };
  const pc = store.data.pcs.find(p => p.id === settings?.selected_pc_id) ?? store.data.pcs[0];
  if (section === 'account') return <AccountScreen />;
  if (section === 'agents') return <Page title="agents" back noNav>
    <AgentAccess />
    {toggle('allow agents to test on my phone', 'agentPhoneTesting')}
    <UsbAwakeControls />
    <Text mono muted size={12}>default agent and access</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(['claude','codex','antigravity'] as const).map(agent => <Chip key={agent} label={agent} selected={(settings?.default_agent ?? 'claude') === agent} onPress={() => { void save({ default_agent: agent }); }} />)}</View>
    <View style={{ flexDirection: 'row', gap: 7 }}>{(['ask','edit','full'] as const).map(access => <Chip key={access} label={access} selected={(settings?.default_access ?? 'edit') === access} onPress={() => { void save({ default_access: access }); }} />)}</View>
  </Page>;
  return <Page title={section ?? 'you'} subtitle={section === 'dump' ? dumpSettings.description : section ? undefined : 'brief, your pc and your account'} back noNav>
    {!section && <SettingsIndex signout={() => { void signout(); }} />}
    {section === 'dump' && <>
      {toggle(dumpSettings.raw.label, 'raw', false, dumpSettings.raw.help)}
      {toggle(dumpSettings.keepProject.label, 'keepProject', true, dumpSettings.keepProject.help)}
      <View style={{ gap: 6 }}>
        <Text size={16}>{dumpSettings.projectView.label}</Text>
        <Text muted size={12}>{dumpSettings.projectView.help}</Text>
        <Segmented height={42} options={['state', 'kind', 'days'] as const} value={projectOpeningView(prefs.projectView)} onChange={value => preference('projectView', value)} />
        <Text mono muted size={11.5}>board lives on web and desktop</Text>
      </View>
      <Text mono muted size={12}>{dumpSettings.defaultKind}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{kinds.map(kind => <Chip key={kind} label={kind} kind={kind} selected={(settings?.default_kind ?? 'idea') === kind} onPress={() => { void save({ default_kind: kind }); }} />)}</View>
      <Text mono muted size={12}>outside the app</Text>
      <Button label="pin a widget" disabled={!briefSystem} onPress={() => { void briefSystem?.pinWidget(); }} />
      <Button label="add quick tile" disabled={!briefSystem} onPress={() => { void briefSystem?.addQuickTile(); }} />
    </>}
    {section === 'display' && <><Text mono muted size={12}>rows</Text><Text size={16}>row density</Text><Segmented height={42} options={['roomy','compact'] as const} value={prefs.rowDensity === 'compact' ? 'compact' : 'roomy'} onChange={value => preference('rowDensity',value)} /><Text size={16}>text size</Text><Segmented height={42} options={['small','normal','large'] as const} value={prefs.textSize === 'small' || prefs.textSize === 'large' ? prefs.textSize : 'normal'} onChange={value => preference('textSize',value)} />{toggle('haptics','haptics',true)}{toggle('kind glyphs in the gutter','kindGlyphs',true)}<Text mono muted size={12}>inside a project</Text><Text size={16}>order inside a section</Text><Segmented height={42} options={['newest','oldest','yours'] as const} value={prefs.rowOrder === 'oldest' || prefs.rowOrder === 'yours' ? prefs.rowOrder : 'newest'} onChange={value => preference('rowOrder',value)} />{toggle('fold finished','foldFinished')}<Text muted size={13}>done, parked and archive start folded under finished, one tap from open</Text><Text mono muted size={12}>opens on</Text><Button label={String(prefs.opensOn ?? 'dump')} onPress={() => ui.menu('opens on', ['dump','projects','inbox','chats','desk'].map(screen => ({ label: screen, action: () => preference('opensOn',screen) })))} /><Text muted size={13}>a share, a ping or a link still opens where it points</Text><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text mono muted size={12}>kind order</Text><Text mono size={12} onPress={() => { void save({ kind_order: [...kinds] }); }}>reset</Text></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(settings?.kind_order ?? [...kinds]).map((kind, i) => <Chip key={kind} label={kind} leading={<Text mono muted size={11}>{i + 1}</Text>} onPress={() => { const old = settings?.kind_order ?? [...kinds]; void save({ kind_order: [kind, ...old.filter(k => k !== kind)] }); ui.toast({ text: 'kind order, changed', icon: 'sortKind', tone: 'undo', undo: () => { void save({ kind_order: old }); } }); }} />)}</View><Text muted size={13}>tap a kind to put it first; dump’s chips, a project’s kind groups and the board follow</Text></>}
    {section === 'notifications' && <>{toggle('pings on this phone','notifications',true)}{toggle('desk banners','deskBanners',true)}{['approvals','questions','run finished','checks failed','plan ran out','crash filed','every turn'].map(label => toggle(label,`ping:${label}`,label !== 'every turn'))}<Text mono muted size={12}>quiet hours</Text><TimeField key={String(prefs.quietStart)} label="quiet hours start" value={String(prefs.quietStart ?? '23:00')} save={value => preference('quietStart',value)} /><TimeField key={String(prefs.quietEnd)} label="quiet hours end" value={String(prefs.quietEnd ?? '07:00')} save={value => preference('quietEnd',value)} /><Text muted size={13}>approvals and questions still reach the phone; the rest waits for morning.</Text>{toggle('nudge me about old briefs','nudges')}<View style={{ flexDirection: 'row', gap: 7 }}>{[3,7,14,30].map(days => <Chip key={days} label={`${days}d`} selected={(prefs.nudgeDays ?? 7) === days} onPress={() => preference('nudgeDays',days)} />)}</View></>}
    {section === 'recipes and rules' && <><Text mono muted size={12}>recipes</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{kinds.map(kind => <Chip key={kind} label={kind} selected={recipe === kind} onPress={() => { setRecipe(kind); setInstruction(String(store.data.recipes.find(r => r.kind === kind)?.instruction ?? '')); }} />)}</View><Field accessibilityLabel="recipe instruction" placeholder="what an agent does with this kind" multiline value={instruction} onChangeText={setInstruction} style={{ minHeight: 120 }} /><Button label="save recipe" tone="live" onPress={() => { const old = store.data.recipes.find(r => r.kind === recipe); void store.mutate('recipes', old ? 'update' : 'upsert', { id: old?.id ?? Crypto.randomUUID(), kind: recipe, instruction }); }} /><Text mono muted size={12}>rules</Text>{store.data.rules.map(r => <Text key={String(r.id)}>{String(r.text)}</Text>)}<Field accessibilityLabel="new rule" placeholder="new rule" multiline value={rule} onChangeText={setRule} /><Button label="review rule" disabled={!rule.trim()} onPress={() => { void ui.confirm({ title: 'add this rule?', body: `+ ${rule.trim()}`, keep: 'keep editing', action: 'add rule' }).then(ok => { if (ok) { void store.mutate('rules', 'upsert', { id: Crypto.randomUUID(), text: rule.trim() }); setRule(''); } }); }} /></>}
    {section === 'devices and pairing' && <><Button label="sign in a device" onPress={() => nav.go({ screen: 'settings', section: 'sign in a device' })} /><Text>{pc?.name ?? 'no pc paired'}</Text><Button label="open desk" tone="live" onPress={() => nav.root({ screen: 'desk' })} /></>}
    {section === 'keys' && <><Text mono muted size={12}>@ files · $ commands · / skills</Text><Text muted>set on the pc · read here</Text>{store.data.trusted_folders.filter(f => f.pc_id === pc?.id).map(f => <Text key={String(f.id)} mono size={12}>@{String(f.path)}</Text>)}</>}
    {section === 'sign in a device' && <DeviceCode />}{section === 'night shift' && <><Text mono muted size={12}>{pc?.name ?? 'no pc paired'}</Text><Text muted>{pc ? 'each queue’s window, run cap and reserve are set on the night queue. the pc has to stay awake and signed in.' : 'runs on a paired pc'}</Text><Text mono size={12}>{pc?.settings.nightWindow ? String(pc.settings.nightWindow) : ''}</Text></>}
    {section === 'usage and accounts' && <>{['claude','codex','antigravity'].map(agent => <View key={agent} style={{ gap: 7, paddingVertical: 16 }}><Text weight="medium">{agent} · your plan</Text><Text muted>{pc ? `numbers show once ${agent} reports them on ${pc.name}.` : 'comes from the agents on a paired pc'}</Text></View>)}</>}
  </Page>;
}
