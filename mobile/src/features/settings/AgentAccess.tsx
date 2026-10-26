import { useCallback, useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { agentConfig, briefMcpEndpoint, type AgentToken, type MintedAgentToken } from '../../../../packages/core/src/agentAccess';
import { supabase } from '../../lib/supabase';
import { Text } from '../../ui/Text';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';
import { SkillInstall } from './SkillInstall';

async function checked<T>(reply: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const result = await reply;
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export function AgentAccess() {
  const ui = useUI();
  const [tokens, setTokens] = useState<AgentToken[]>([]), [label, setLabel] = useState('');
  const [minted, setMinted] = useState<MintedAgentToken | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setTokens(await checked(supabase.rpc('list_agent_tokens')) as AgentToken[]); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'could not load agent access'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => { if (state !== 'active') setMinted(null); });
    return () => listener.remove();
  }, []);
  const mint = async () => {
    setBusy(true); setError(''); setMinted(null);
    try {
      const result = await checked(supabase.rpc('mint_agent_token', { p_label: label.trim() })) as MintedAgentToken;
      setMinted(result); setLabel('');
      setTokens(old => [{ id: result.id, label: result.label, created_at: result.created_at, last_used_at: result.last_used_at, revoked_at: result.revoked_at }, ...old]);
    } catch (err) { setError(err instanceof Error ? err.message : 'could not mint token'); }
    finally { setBusy(false); }
  };
  const revoke = async (item: AgentToken) => {
    if (!await ui.confirm({ title: 'revoke agent access?', body: `${item.label} will lose access on its next call.`, keep: 'keep access', action: 'revoke' })) return;
    setBusy(true); setError('');
    try {
      await checked(supabase.rpc('revoke_agent_token', { p_id: item.id }));
      if (minted?.id === item.id) setMinted(null);
      setTokens(old => old.map(t => t.id === item.id ? { ...t, revoked_at: new Date().toISOString() } : t));
    } catch (err) { setError(err instanceof Error ? err.message : 'could not revoke token'); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 12 }}>
    <Text mono muted size={12}>MCP · agent access</Text>
    <Text muted>Connect an agent to your briefs, pictures, questions and projects. It can claim work and report findings. It cannot delete briefs or change settings.</Text>
    <Text mono muted size={11} selectable>{briefMcpEndpoint}</Text>
    <Field accessibilityLabel="agent token label" placeholder="codex on this pc" maxLength={80} value={label} onChangeText={setLabel} editable={!busy} />
    <Button label="mint a token" disabled={busy || !label.trim()} busy={busy} onPress={() => { void mint(); }} />
    {!!error && <Text accessibilityRole="alert">{error}</Text>}
    {minted && <View style={{ gap: 12 }}>
      <Text>Shown once. Copy this config into your agent’s MCP settings; keep it private.</Text>
      <Text mono size={12} selectable>{agentConfig(minted.token, minted.label.slice(0, 40))}</Text>
      <Button label="copy config" onPress={() => { void Clipboard.setStringAsync(agentConfig(minted.token, minted.label.slice(0, 40))).then(() => ui.toast({ text: 'MCP config copied' })).catch(() => ui.toast({ text: 'could not copy; select the config above', tone: 'error' })); }} />
      <Button label="hide token" tone="ghost" onPress={() => setMinted(null)} />
    </View>}
    <SkillInstall token={minted?.token} />
    {loading ? <Text muted>loading agent access…</Text> : !tokens.length ? <Text muted>no agent tokens yet</Text> : null}
    {tokens.map(item => <View key={item.id} style={{ gap: 7, paddingVertical: 8 }}>
      <Text weight="medium">{item.label}{item.revoked_at ? ' · revoked' : ''}</Text>
      <Text mono muted size={11}>minted {new Date(item.created_at).toLocaleString()}</Text>
      <Text mono muted size={11}>last used {item.last_used_at ? new Date(item.last_used_at).toLocaleString() : 'never'}</Text>
      {!item.revoked_at && <Button label={`revoke ${item.label}`} disabled={busy} tone="outline" onPress={() => { void revoke(item); }} />}
    </View>)}
    <Button label={error ? 'retry loading' : 'refresh last use'} disabled={busy || loading} tone="ghost" onPress={() => { void load(); }} />
  </View>;
}
