import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import type { Question } from '../../lib/model';
import { colors } from '../../design/tokens';

export function AnswerSheet({ questions, onClose }: { questions: Question[]; onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [index, setIndex] = useState(0); const [picks, setPicks] = useState<string[]>([]); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const [wave, setWave] = useState(false);
  const question = questions[index]; if (!question) return null;
  const next = () => { if (index + 1 < questions.length) { setIndex(index + 1); setPicks([]); setNote(''); } else onClose(); };
  const answer = async (dismiss = false) => {
    setBusy(true);
    try { await store.mutate('questions', 'update', { id: question.id, ...(dismiss ? { dismissed_at: new Date().toISOString() } : { answer_picks: picks, answer_note: note.trim() || null, answered_at: new Date().toISOString(), answered_via: 'app' }) }); ui.toast({ text: dismiss ? 'waved off' : 'answer saved' }); next(); }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  if (wave) return <Sheet title="wave this question off?" onClose={() => setWave(false)}><Text size={14} color={colors.secondary}>{question.question}</Text><View style={{ flexDirection: 'row', gap: 10 }}><Button label="keep it" onPress={() => setWave(false)} style={{ flex: 1 }} /><Button label="wave off" tone="rose" busy={busy} onPress={() => { void answer(true).then(() => setWave(false)); }} style={{ flex: 1 }} /></View></Sheet>;
  return <Sheet title={`question ${index + 1} of ${questions.length}`} onClose={onClose}><Text size={15} weight="medium" style={{ lineHeight: 21 }}>{question.question}</Text><View accessibilityRole="group" accessibilityLabel={question.question} style={{ gap: 8 }}>{question.options.slice(0, 8).map((option, i) => <Pressable key={option} accessibilityRole="checkbox" accessibilityLabel={option} aria-checked={picks.includes(option)} accessibilityState={{ checked: picks.includes(option) }} onPress={() => setPicks(old => old.includes(option) ? old.filter(p => p !== option) : [...old, option])} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'flex-start', padding: 10, gap: 10, borderRadius: 14, backgroundColor: picks.includes(option) ? colors.selected : colors.plate, borderWidth: 1.5, borderColor: picks.includes(option) ? '#A3E63573' : 'transparent' }}><View style={{ width: 24, height: 24, borderRadius: 5, borderWidth: 1, borderColor: picks.includes(option) ? colors.live : colors.edge, alignItems: 'center', justifyContent: 'center' }}><Text mono size={12} color={picks.includes(option) ? colors.live : colors.muted}>{i + 1}</Text></View><Text size={15} style={{ flex: 1, lineHeight: 21 }}>{option}</Text></Pressable>)}</View><Field accessibilityLabel="or a note" placeholder="or a note" multiline value={note} onChangeText={setNote} /><Text mono size={11.5} color={colors.muted}>pick any · a note alone can be sent</Text><View style={{ flexDirection: 'row', gap: 10 }}><Button label="wave off" disabled={busy} onPress={() => setWave(true)} /><Button label={index + 1 < questions.length ? 'send · next' : 'send'} tone="live" busy={busy} disabled={!picks.length && !note.trim()} onPress={() => { void answer(); }} style={{ flex: 1 }} /></View></Sheet>;
}
