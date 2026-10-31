import { kinds, type Brief, type Snapshot } from '@brief/core';
export const inboxSorts = ['newest first', 'oldest first', 'by type'] as const;
export const pendingQuestion = (data: Snapshot, id: string) =>
  data.questions.some((q) => q.brief_id === id && !q.answered_at && !q.dismissed_at);
const dayKey = (date: Date) => [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
export function inboxGroups(data: Snapshot, sort: string, now = new Date()) {
  const active = data.briefs.filter((b) => !b.archived);
  const waiting = active
    .filter((b) => pendingQuestion(data, b.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const unfiled = active
    .filter((b) => !b.project_id && !pendingQuestion(data, b.id))
    .sort(
      (a, b) =>
        (sort === 'oldest first' ? 1 : -1) * a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
    );
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const label = (date: Date) =>
    dayKey(date) === dayKey(now)
      ? 'today'
      : dayKey(date) === dayKey(yesterday)
        ? 'yesterday'
        : date
            .toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
            })
            .toLowerCase();
  const order = [...new Set([...(data.user_settings[0]?.kind_order ?? kinds), ...kinds])];
  const groups =
    sort === 'by type'
      ? order.map((kind) => ({ id: kind, label: kind, briefs: unfiled.filter((b) => b.kind === kind) }))
      : [...new Set(unfiled.map((b) => dayKey(new Date(b.created_at))))].map((key) => {
          const briefs = unfiled.filter((b) => dayKey(new Date(b.created_at)) === key);
          return { id: key, label: label(new Date(briefs[0].created_at)), briefs };
        });
  return {
    waiting,
    unfiled,
    groups: groups.filter((g) => g.briefs.length),
    approvals: data.approvals.filter((a) => a.state === 'waiting' && data.chats.some((c) => c.id === a.chat_id)),
  };
}
export function inboxFileTargets(data: Snapshot, briefs: Brief[]) {
  const ids = new Set(briefs.map((b) => b.id));
  return data.briefs.filter((b) => ids.has(b.id) && !b.archived && !pendingQuestion(data, b.id));
}
