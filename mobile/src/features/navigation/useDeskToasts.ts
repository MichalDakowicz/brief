import { useEffect, useRef } from 'react';
import { useData } from '../data/DataProvider';
import { useNavigation } from './Navigation';
import { useUI } from '../../ui/UIProvider';

/** Announce new agent questions, never the initial account snapshot. */
export function useDeskToasts() {
  const store = useData(); const nav = useNavigation(); const { toast } = useUI();
  const seen = useRef<{ userId: string; ids: Set<string>; chats: Set<string> } | null>(null);
  const enabled = store.data.user_settings[0]?.preferences?.deskBanners !== false;
  useEffect(() => {
    if (!store.ready || store.syncing || store.syncedAt === null) return;
    const questions = store.data.questions.filter(question => !question.answered_at && !question.dismissed_at);
    const previous = seen.current?.userId === store.userId ? seen.current.ids : null;
    const previousChats = seen.current?.userId === store.userId ? seen.current.chats : null;
    const chats = store.data.chats.filter(chat => chat.state === 'needs_you');
    seen.current = { userId: store.userId, ids: new Set(questions.map(question => question.id)), chats: new Set(chats.map(chat => chat.id)) };
    if (!previous || !enabled) return;
    const announced = new Set<string>();
    for (const chat of chats) {
      if (previousChats?.has(chat.id)) continue;
      announced.add(chat.id);
      const project = store.data.projects.find(project => project.id === chat.project_id);
      toast({ text: `${project?.name ?? chat.title ?? 'brief'} asks a question`, tone: 'waiting', scope: store.userId, answer: () => nav.go({ screen: 'chat', id: chat.id }) });
    }
    for (const question of questions) {
      if (previous.has(question.id)) continue;
      const brief = store.data.briefs.find(brief => brief.id === question.brief_id);
      const project = store.data.projects.find(project => project.id === brief?.project_id);
      const link = store.data.chat_briefs.find(link => link.brief_id === question.brief_id);
      if (link && announced.has(String(link.chat_id))) continue;
      toast({ text: `${project?.name ?? 'brief'} asks a question`, tone: 'waiting', scope: store.userId, answer: () => nav.go(link ? { screen: 'chat', id: String(link.chat_id) } : { screen: 'brief', id: question.brief_id, answer: true }) });
    }
  }, [store.ready, store.syncing, store.syncedAt, store.userId, store.data.questions, store.data.briefs, store.data.projects, store.data.chat_briefs, store.data.chats, enabled, toast, nav]);
}
