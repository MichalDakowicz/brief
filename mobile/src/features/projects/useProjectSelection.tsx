import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { useBriefActions } from '../briefs/useBriefActions';
import { useUI } from '../../ui/UIProvider';
import type { Brief } from '../../lib/model';
import { ProjectHoldBar } from './ProjectHoldBar';
import { ProjectMoveSheet } from './ProjectMoveSheet';

export function useProjectSelection(briefs: Brief[]) {
  const store = useData(); const ui = useUI(); const nav = useNavigation(); const actions = useBriefActions();
  const [held, setHeld] = useState<string[]>([]); const [moving, setMoving] = useState(false);
  const selected = briefs.filter(brief => held.includes(brief.id)); const ids = selected.map(brief => brief.id);
  const clear = () => setHeld([]);
  const toggle = (id: string) => setHeld(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id]);
  const waiting = store.data.questions.some(question => ids.includes(question.brief_id) && !question.answered_at && !question.dismissed_at);
  const update = async (row: object, label: string) => {
    try { await store.defer(ids.map(id => ({ table: 'briefs', verb: 'update', row: { id, ...row } })), label); clear(); }
    catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
  };
  const state = () => ui.menu(`set ${ids.length} briefs to`, [
    ...([{ label: 'up next', value: 'open' }, { label: 'needs you', value: 'blocked' }, { label: 'done', value: 'done' }, { label: 'parked', value: 'parked' }] as const).map(item => ({ label: item.label, disabled: waiting, detail: waiting ? 'answer questions first' : undefined, action: () => { void update({ state: item.value, agent: null }, `set to ${item.label}`); } })),
    { label: 'archive', disabled: waiting, action: () => { void update({ archived: true }, 'archived'); } },
  ], { subtitle: 'on it and back come from sending to an agent' });
  return { held: ids, toggle,
    footer: ids.length ? <ProjectHoldBar count={ids.length} clear={clear} send={() => nav.go({ screen: 'new-chat', briefIds: ids })} state={state} move={() => setMoving(true)} copy={() => { void actions.copyPrompt(selected).catch(error => ui.toast({ text: String(error), tone: 'error' })); }} drop={() => { void actions.drop(selected).then(dropped => { if (dropped) clear(); }).catch(error => ui.toast({ text: String(error), tone: 'error' })); }} /> : undefined,
    dialogs: moving && <ProjectMoveSheet ids={ids} close={moved => { setMoving(false); if (moved) clear(); }} />,
  };
}
