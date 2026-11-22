import { inboxBriefs, waitingBriefQuestions, type Brief, type Snapshot } from '@brief/core';

export const pendingQuestion = (data: Snapshot, id: string) => waitingBriefQuestions(data.questions, id).length > 0;

export function inboxGroups(data: Snapshot, sort: string, now = new Date()) {
  return {
    ...inboxBriefs(data.briefs, data.questions, sort, data.user_settings[0]?.kind_order, now),
    approvals: data.approvals.filter(a => a.state === 'waiting' && data.chats.some(c => c.id === a.chat_id)),
  };
}

export function inboxFileTargets(data: Snapshot, briefs: Brief[]) {
  const ids = new Set(briefs.map(b => b.id));
  return data.briefs.filter(b => ids.has(b.id) && !b.archived && !pendingQuestion(data, b.id));
}
