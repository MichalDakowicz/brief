import { useEffect } from 'react';
import { useData } from '../data/DataProvider';
import { useEntryDestination } from '../navigation/useEntryDestination';
import { briefSystem } from '../../../modules/brief-system';

export function useOutsideCapture(navigationReady: boolean) {
  const store = useData(); const destination = useEntryDestination(navigationReady);
  useEffect(() => {
    if (!store.ready) return;
    const waiting = store.data.questions.filter(q => !q.answered_at && !q.dismissed_at);
    void briefSystem?.updateWidget({ unfiled: store.data.briefs.filter(b => !b.project_id && !b.archived).length, waiting: waiting.length, titles: store.data.briefs.slice().sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,3).map(b => b.text), questionId: waiting[0]?.id ?? '', signedIn: true, syncedAt: store.syncedAt, questionTitle: store.data.briefs.find(brief => brief.id === waiting[0]?.brief_id)?.text ?? '', questionProject: store.data.projects.find(project => project.id === store.data.briefs.find(brief => brief.id === waiting[0]?.brief_id)?.project_id)?.name ?? 'to brief' });
  }, [store.ready, store.data.briefs, store.data.questions, store.data.projects, store.syncedAt]);
  useEffect(() => () => { void briefSystem?.updateWidget({ unfiled: 0, waiting: 0, titles: [], questionId: '' }); }, []);
  return destination;
}
