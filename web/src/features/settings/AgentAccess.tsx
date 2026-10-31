import { useCallback, useEffect, useState } from 'react';
import { agentConfig, briefMcpEndpoint, type AgentToken, type MintedAgentToken } from '@brief/core';
import { supabase, checked } from '../../lib/supabase';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import '../../styles/agent-access.css';
import { SkillInstall } from './SkillInstall';

export function AgentAccess() {
  const { preview } = useStore(), ui = useUI();
  const [tokens, setTokens] = useState<AgentToken[]>([]), [label, setLabel] = useState('');
  const [minted, setMinted] = useState<MintedAgentToken | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (preview) { setLoading(false); return; }
    setLoading(true);
    try { setTokens(await checked(supabase.rpc('list_agent_tokens')) as AgentToken[]); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'could not load agent access'); }
    finally { setLoading(false); }
  }, [preview]);
  useEffect(() => { void load(); }, [load]);
  const mint = async () => {
    setBusy(true); setError(''); setMinted(null);
    try {
      const result = await checked(supabase.rpc('mint_agent_token', { p_label: label.trim() })) as MintedAgentToken;
      setMinted(result); setLabel('');
      // Only metadata enters lists. The raw token stays in this screen's memory.
      setTokens(old => [{ id: result.id, label: result.label, created_at: result.created_at, last_used_at: result.last_used_at, revoked_at: result.revoked_at }, ...old]);
    } catch (err) { setError(err instanceof Error ? err.message : 'could not mint token'); }
    finally { setBusy(false); }
  };
  const revoke = async (item: AgentToken) => {
    if (!await ui.confirm('revoke agent access?', `${item.label} will lose access on its next call.`, 'revoke')) return;
    setBusy(true); setError('');
    try {
      await checked(supabase.rpc('revoke_agent_token', { p_id: item.id }));
      if (minted?.id === item.id) setMinted(null);
      setTokens(old => old.map(t => t.id === item.id ? { ...t, revoked_at: new Date().toISOString() } : t));
    } catch (err) { setError(err instanceof Error ? err.message : 'could not revoke token'); }
    finally { setBusy(false); }
  };
  return <section className="agent-access" aria-labelledby="agent-access-title">
    <h2 id="agent-access-title" className="section-label">MCP · agent access</h2>
    <p className="secondary">Connect an agent to your Brief workspace. It can read briefs and pictures, claim work, append findings, ask questions and arrange projects. It cannot delete briefs or change your settings.</p>
    <p className="mono muted">{briefMcpEndpoint}</p>
    {preview && <p>Sign in to mint or revoke agent tokens.</p>}
    <form onSubmit={e => { e.preventDefault(); void mint(); }}>
      <label>token label<input aria-label="agent token label" maxLength={80} placeholder="codex on this pc" value={label} onChange={e => setLabel(e.target.value)} disabled={busy || preview} /></label>
      <button className="chip" type="submit" disabled={busy || preview || !label.trim()}>mint a token</button>
    </form>
    {error && <p role="alert">{error} <button className="text-button" disabled={busy} onClick={() => void load()}>retry loading</button></p>}
    {minted && <div>
      <p>Shown once. Copy this config into your agent’s MCP settings; keep it private.</p>
      <textarea aria-label="new agent MCP config" readOnly rows={14} value={agentConfig(minted.token, minted.label.slice(0, 40))} spellCheck={false} />
      <button className="chip" onClick={() => void navigator.clipboard.writeText(agentConfig(minted.token, minted.label.slice(0, 40))).then(() => ui.toast('MCP config copied')).catch(ui.report)}>copy config</button>
      <button className="text-button" onClick={() => setMinted(null)}>hide token</button>
    </div>}
    <SkillInstall token={minted?.token} />
    {loading ? <p role="status">loading agent access…</p> : !tokens.length && !preview ? <p className="muted">no agent tokens yet</p> : null}
    {tokens.map(item => <div key={item.id} className="setting-row">
      <div><strong>{item.label}</strong><p className="mono muted">minted {new Date(item.created_at).toLocaleString()} · last used {item.last_used_at ? new Date(item.last_used_at).toLocaleString() : 'never'}{item.revoked_at ? ' · revoked' : ''}</p></div>
      {!item.revoked_at && <button className="chip" disabled={busy} onClick={() => void revoke(item)}>revoke</button>}
    </div>)}
    <button className="text-button" disabled={busy || loading || preview} onClick={() => void load()}>refresh last use</button>
  </section>;
}
