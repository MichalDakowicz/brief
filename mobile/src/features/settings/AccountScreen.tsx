import { useEffect, useState } from 'react';
import { accountBriefCounts } from '@brief/core/briefPresentation';
import { briefCountLabel } from '@brief/ui';
import { View } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { useData } from '../data/DataProvider';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { useUI } from '../../ui/UIProvider';
import { oauth } from '../auth/useAuth';

export function AccountScreen() {
  const store = useData(); const ui = useUI(); const [user, setUser] = useState<User>(); const [password, setPassword] = useState<string>(); const [name, setName] = useState<string>(); const [busy, setBusy] = useState(false);
  const toast = ui.toast;
  useEffect(() => { void supabase.auth.getUser().then(({ data, error }) => { if (error) toast({ text: error.message, tone: 'error' }); else if (data.user) setUser(data.user); }); }, [toast]);
  const linked = new Set(user?.identities?.map(identity => identity.provider));
  const counts = accountBriefCounts(store.data.briefs);
  const savePassword = async () => {
    if (!password || password.length < 8) return;
    setBusy(true); const result = await supabase.auth.updateUser({ password }); setBusy(false);
    if (result.error) ui.toast({ text: result.error.message, tone: 'error' }); else { setPassword(undefined); ui.toast({ text: 'password set' }); }
  };
  const saveName = async () => {
    setBusy(true); const result = await supabase.from('profiles').update({ display_name: name?.trim() }).eq('id', store.userId); setBusy(false);
    if (result.error) ui.toast({ text: result.error.message, tone: 'error' }); else { setName(undefined); await store.refresh(); }
  };
  return <Page title="account" back noNav><Text size={24} weight="semibold">{String(store.data.profiles[0]?.display_name || 'you')}</Text><Text mono muted size={12}>{user?.email}</Text><Button label="name" onPress={() => setName(String(store.data.profiles[0]?.display_name ?? ''))} />
    <Text mono muted size={12}>signed in with</Text>{(['google','github'] as const).map(provider => <View key={provider} style={{ paddingVertical: 12, gap: 8 }}><Text>{provider}</Text>{linked.has(provider) ? <Text mono muted size={12}>{user?.email} · in use</Text> : <Button label={`link ${provider}`} onPress={() => { void oauth(provider, true).catch(err => ui.toast({ text: String(err), tone: 'error' })); }} />}</View>)}
    <Text>email and password</Text><Text mono muted size={12}>agent tools sign in with it</Text><Button label="set a password" onPress={() => setPassword('')} /><Text mono muted size={12}>your briefs</Text><Text>{briefCountLabel(counts.total)} · {counts.open} open</Text><Text mono muted size={12}>{store.data.projects.length} projects · {store.data.folders.length} folders · {counts.archived} archived</Text><Text muted>nothing is ever deleted to make room. archived briefs stay searchable and come back in one tap.</Text>
    {password !== undefined && <Sheet title="a password for agent tools" onClose={() => setPassword(undefined)}><Field accessibilityLabel="new password" placeholder="new password" secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} /><Text muted size={13}>8 or more characters</Text><Button label="set the password" tone="live" busy={busy} disabled={password.length < 8} onPress={() => { void savePassword(); }} /></Sheet>}
    {name !== undefined && <Sheet title="your name" onClose={() => setName(undefined)}><Field accessibilityLabel="your name" value={name} onChangeText={setName} /><Button label="save" tone="live" busy={busy} disabled={!name.trim()} onPress={() => { void saveName(); }} /></Sheet>}
  </Page>;
}
