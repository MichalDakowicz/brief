import * as Clipboard from 'expo-clipboard';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { useNavigation } from '../navigation/Navigation';
import type { Brief, State } from '../../lib/model';
import { stateLabels } from '../../lib/model';

export function useBriefActions() {
  const store = useData(); const ui = useUI(); const nav = useNavigation();
  const copy = async (briefs: Brief[]) => {
    await Clipboard.setStringAsync(briefs.map(b => [b.text, ...store.data.brief_lines.filter(l => l.brief_id === b.id).map(l => `  ${l.text}`)].join('\n')).join('\n\n')); ui.toast({ text: 'copied' });
  };
  const drop = async (briefs: Brief[]) => {
    const answer = await ui.confirm({ title: briefs.length === 1 ? 'drop this brief?' : `drop ${briefs.length} briefs?`, body: briefs.length === 1 ? `“${briefs[0]!.text}” goes for good once the undo runs out.` : 'these briefs go for good once the undo runs out.' });
    if (!answer) return;
    ui.toast({ text: 'dropped', tone: 'undo', undo: () => ui.toast({ text: 'restored' }), commit: () => { briefs.forEach(b => { void store.mutate('briefs', 'delete', { id: b.id }); }); } });
  };
  const setState = (briefs: Brief[]) => {
    const waiting = store.data.questions.some(q => briefs.some(b => b.id === q.brief_id) && !q.answered_at && !q.dismissed_at);
    ui.menu('set state', (['open', 'doing', 'done', 'parked'] as State[]).map(state => ({ label: stateLabels[state], disabled: waiting, detail: waiting ? 'answer questions first' : undefined, action: () => { briefs.forEach(b => { void store.mutate('briefs', 'update', { id: b.id, state, agent: null }); }); } })));
  };
  const menu = (brief: Brief) => ui.menu(brief.text, [
    { label: 'send to agent', icon: 'send', action: () => nav.go({ screen: 'new-chat', briefIds: [brief.id] }) },
    { label: 'copy with notes', icon: 'copy', action: () => { void copy([brief]); } },
    { label: 'set state', icon: 'check', action: () => setState([brief]) },
    { label: brief.archived ? 'bring back' : 'archive', icon: 'archive', action: () => { void store.mutate('briefs', 'update', { id: brief.id, archived: !brief.archived }); ui.toast({ text: brief.archived ? 'brought back' : 'archived', tone: 'undo', undo: () => { void store.mutate('briefs', 'update', { id: brief.id, archived: brief.archived }); } }); } },
    { label: 'drop', icon: 'drop', destructive: true, action: () => { void drop([brief]); } },
  ]);
  return { copy, drop, setState, menu };
}
