import { useEffect, useState } from 'react';
import { View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { colors } from '../../design/tokens';
import { useUI } from '../../ui/UIProvider';
import { ToolBox } from './ToolBox';
import { VoiceButton } from './VoiceButton';
import { AnswerSheet } from '../briefs/AnswerSheet';

export function ChatScreen({ id }: { id: string }) {
  const store = useData(); const ui = useUI(); const chat = store.data.chats.find(c => c.id === id); const [draft, setDraft] = useDraft(`chat:${id}`, { text: '' }); const [questions, setQuestions] = useState(false);
  const mutate = store.mutate;
  const [sending, setSending] = useState(false);
  useEffect(() => { if (chat?.debrief && !chat.debrief_read_at) void mutate('chats', 'update', { id, debrief_read_at: new Date().toISOString() }); }, [id, chat?.debrief, chat?.debrief_read_at, mutate]);
  if (!chat) return <Page title="chat" back noNav><Text muted>this chat is gone</Text></Page>;
  const messages = store.data.chat_messages.filter(m => m.chat_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)); const approvals = store.data.approvals.filter(a => a.chat_id === id && a.state === 'waiting');
  const briefIds = messages.flatMap(m => Array.isArray(m.payload.brief_ids) ? m.payload.brief_ids as string[] : []); const waiting = store.data.questions.filter(q => briefIds.includes(q.brief_id) && !q.answered_at && !q.dismissed_at);
  const stop = async () => { if (await ui.confirm({ title: 'stop the agent?', body: 'it stops after the step it is on.', keep: 'keep running', action: 'stop' })) await store.mutate('chats', 'update', { id, stop_requested_at: new Date().toISOString() }); };
  const send = async () => {
    const text = draft.text;
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const now = new Date().toISOString();
      await store.transact([{ table: 'chat_messages', verb: 'upsert', row: { id: Crypto.randomUUID(), chat_id: id, role: 'user', text: text.trim(), payload: {}, created_at: now } }, ...(['done','stopped','failed'].includes(chat.state) ? [{ table: 'chats' as const, verb: 'update' as const, row: { id, state: 'queued', stop_requested_at: null } }] : [])]);
      setDraft(current => current.text === text ? { text: '' } : current);
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
    finally { setSending(false); }
  };
  return <Page title={chat.title} subtitle={`${chat.agent} · ${chat.folder_path} · ${chat.state}`} back noNav action={['running','queued','needs_you'].includes(chat.state) && <IconButton name="removal" color={colors.rose} label="stop the agent" onPress={() => { void stop(); }} />}>
    {messages.map(m => m.role === 'tool' ? <ToolBox key={m.id} message={m} /> : <View key={m.id} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'stretch', maxWidth: m.role === 'user' ? '84%' : '100%', padding: m.role === 'user' ? 14 : 0, borderRadius: 18, backgroundColor: m.role === 'user' ? colors.plate : 'transparent', gap: 6 }}><Text selectable style={{ lineHeight: 23 }}>{m.text}</Text></View>)}
    {chat.step && <Text mono muted size={12}>{chat.step}</Text>}{chat.state === 'queued' && <Text mono muted size={12}>queued · waits for the pc</Text>}{chat.debrief && <View style={{ borderLeftWidth: 2, borderLeftColor: colors.live, paddingLeft: 14 }}><Text mono muted size={12}>debrief · {chat.agent}</Text><Text selectable style={{ lineHeight: 23 }}>{chat.debrief}</Text></View>}
    {approvals.map(a => <View key={a.id} style={{ backgroundColor: colors.panel, borderRadius: 20, borderWidth: 1, borderColor: colors.amber, padding: 16, gap: 12 }}><Text color={colors.amber}>wants to run a command</Text><Text mono selectable size={12}>{a.command}</Text><View style={{ flexDirection: 'row', gap: 8 }}><Button label="deny" onPress={() => { void store.mutate('approvals', 'update', { id: a.id, state: 'denied', answered_at: new Date().toISOString() }); }} /><Button label="allow once" tone="live" onPress={() => { void store.mutate('approvals', 'update', { id: a.id, state: 'allowed', answered_at: new Date().toISOString() }); }} /></View></View>)}
    {!!waiting.length && <Button label={`${waiting.length} questions need you`} onPress={() => setQuestions(true)} />}
    <View style={{ backgroundColor: colors.panel, borderRadius: 24, padding: 12, gap: 8 }}><Field accessibilityLabel="reply to the agent" placeholder="reply to the agent" multiline value={draft.text} onChangeText={text => setDraft({ text })} style={{ minHeight: 80, borderWidth: 0, paddingHorizontal: 6 }} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text mono muted size={12} onPress={() => ui.menu('access', (['ask','edit','full'] as const).map(access => ({ label: access, action: () => { void store.mutate('chats', 'update', { id, access }); } })))}>{chat.access} ›</Text><Text mono muted size={12}>{chat.model ?? chat.agent}</Text><VoiceButton text={draft.text} onText={text => setDraft({ text })} /><IconButton name="send" label="send reply" disabled={sending || !draft.text.trim()} color={draft.text.trim() ? colors.live : colors.quiet} onPress={() => { void send(); }} /></View></View>
    {questions && <AnswerSheet questions={waiting} onClose={() => setQuestions(false)} />}
  </Page>;
}
