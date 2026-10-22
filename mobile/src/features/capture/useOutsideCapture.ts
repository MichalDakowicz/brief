import { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { briefSystem } from '../../../modules/brief-system';

export function useOutsideCapture() {
  const store = useData(); const { go, root } = useNavigation(); const [quick, setQuick] = useState(false); const [pendingURL, setPendingURL] = useState<string | null>(null);
  useEffect(() => {
    if (!store.ready) return;
    const waiting = store.data.questions.filter(q => !q.answered_at && !q.dismissed_at);
    void briefSystem?.updateWidget({ unfiled: store.data.briefs.filter(b => !b.project_id && !b.archived).length, waiting: waiting.length, titles: store.data.briefs.slice().sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,3).map(b => b.text), questionId: waiting[0]?.id ?? '', signedIn: true, syncedAt: store.syncedAt, questionTitle: store.data.briefs.find(brief => brief.id === waiting[0]?.brief_id)?.text ?? '', questionProject: store.data.projects.find(project => project.id === store.data.briefs.find(brief => brief.id === waiting[0]?.brief_id)?.project_id)?.name ?? 'to brief' });
  }, [store.ready, store.data.briefs, store.data.questions, store.data.projects, store.syncedAt]);
  useEffect(() => () => { void briefSystem?.updateWidget({ unfiled: 0, waiting: 0, titles: [], questionId: '' }); }, []);
  useEffect(() => {
    const listener = Linking.addEventListener('url', ({ url }) => setPendingURL(url));
    void Linking.getInitialURL().then(setPendingURL);
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!pendingURL) return;
    // OS deep links wait for this account's synced questions before consumption.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pendingURL === 'brief://capture') setQuick(true);
    else if (pendingURL === 'brief://inbox') root({ screen: 'inbox' });
    else if (pendingURL.startsWith('brief://question/')) {
      const id = pendingURL.slice('brief://question/'.length); const question = store.data.questions.find(q => q.id === id);
      if (!question) return;
      go({ screen: 'brief', id: question.brief_id, answer: true });
    }
    setPendingURL(null);
  }, [pendingURL, go, root, store.data.questions]);
  return { quick, closeQuick: () => setQuick(false) };
}
