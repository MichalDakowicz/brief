import { useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import type { Question } from '../../lib/model';
import { colors } from '../../design/tokens';

export function AnswerSheet({ questions, onClose }: { questions: Question[]; onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [index, setIndex] = useState(0); const [picks, setPicks] = useState<string[]>([]); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const question = questions[index]; if (!question) return null;
  const next = () => { if (index + 1 < questions.length) { setIndex(index + 1); setPicks([]); setNote(''); } else onClose(); };
  const answer = async (dismiss = false) => {
    if (dismiss && !await ui.confirm({ title: 'wave this question off?', body: question.question, keep: 'keep it', action: 'wave off' })) return;
    setBusy(true);
    try { await store.mutate('questions', 'update', { id: question.id, ...(dismiss ? { dismissed_at: new Date().toISOString() } : { answer_picks: picks, answer_note: note.trim() || null, answered_at: new Date().toISOString(), answered_via: 'app' }) }); ui.toast({ text: dismiss ? 'waved off' : 'answer saved' }); next(); }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <Sheet title={`question ${index + 1} of ${questions.length}`} onClose={onClose}><Text size={17} weight="medium" style={{ lineHeight: 24 }}>{question.question}</Text>{question.options.map((option, i) => <Chip key={option} label={`${i + 1}  ${option}`} selected={picks.includes(option)} onPress={() => setPicks(old => old.includes(option) ? old.filter(p => p !== option) : [...old, option])} />)}<Field accessibilityLabel="or a note" placeholder="or a note" multiline value={note} onChangeText={setNote} style={{ minHeight: 80, borderRadius: 18 }} /><Text mono size={11.5} color={colors.muted}>pick any · a note alone can be sent</Text><View style={{ flexDirection: 'row', gap: 10 }}><Button label="wave off" onPress={() => { void answer(true); }} /><Button label={index + 1 < questions.length ? 'send · next' : 'send'} tone="live" busy={busy} disabled={!picks.length && !note.trim()} onPress={() => { void answer(); }} style={{ flex: 1 }} /></View></Sheet>;
}
