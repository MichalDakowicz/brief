import type { Row, Snapshot } from '@brief/core';
export type Ping = { id: string; kind: string; title: string; body: string; path: string };
export function pings(data: Snapshot): Ping[] {
  return [
    ...data.approvals
      .filter((a) => a.state === 'waiting')
      .map((a) => ({
        id: 'approval:' + a.id,
        kind: 'approvals',
        title: 'command needs you',
        body: a.command,
        path: '/chats/' + a.chat_id,
      })),
    ...data.questions
      .filter((q) => !q.answered_at && !q.dismissed_at)
      .map((q) => ({
        id: 'question:' + q.id,
        kind: 'questions',
        title: 'question needs you',
        body: q.question,
        path: '/brief/' + q.brief_id,
      })),
    ...data.chats
      .filter((c) => ['done', 'failed'].includes(c.state))
      .map((c) => ({
        id: 'chat:' + c.id + ':' + c.state,
        kind: c.state === 'failed' ? 'checks failed' : 'run finished',
        title: c.title,
        body: c.debrief ?? c.step ?? c.state,
        path: '/chats/' + c.id,
      })),
  ];
}
export function quietNow(prefs: Row, now = new Date()) {
  const minute = (value: unknown) =>
    typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)
      ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
      : null;
  const start = minute(prefs.quietStart ?? '23:00'),
    end = minute(prefs.quietEnd ?? '07:00'),
    time = now.getHours() * 60 + now.getMinutes();
  if (start === null || end === null || start === end) return false;
  return start < end ? time >= start && time < end : time >= start || time < end;
}
export function holdPing(ping: Ping, prefs: Row, chatOpen: boolean, now = new Date()) {
  return quietNow(prefs, now) || (prefs.holdPings !== false && chatOpen && ping.kind !== 'approvals');
}
