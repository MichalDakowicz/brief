import { linkedChats, type Change, type Snapshot } from '@brief/core';

export function currentBrief(data: Snapshot, id: string) {
  const brief = data.briefs.find((brief) => brief.id === id);
  if (!brief) throw new Error('this brief is gone');
  return brief;
}

export function wordingPlan(data: Snapshot, id: string, before: string, value: string): Change[] {
  const brief = currentBrief(data, id),
    text = value.trim();
  if (brief.text !== before) throw new Error('wording changed elsewhere · keep your draft and reopen the editor');
  if (!text || text === before) return [];
  return [{ table: 'briefs', verb: 'update', row: { id, text } }];
}

export function linePlan(data: Snapshot, id: string, text: string, lineId: string, now: string): Change[] {
  currentBrief(data, id);
  return [
    {
      table: 'brief_lines',
      verb: 'upsert',
      row: {
        id: lineId,
        brief_id: id,
        text: text.trim(),
        source: 'user',
        agent: null,
        position:
          Math.max(-1, ...data.brief_lines.filter((line) => line.brief_id === id).map((line) => line.position)) + 1,
        created_at: now,
      },
    },
  ];
}

export function removeLinePlan(data: Snapshot, id: string): Change[] {
  const line = data.brief_lines.find((line) => line.id === id);
  if (!line || line.source !== 'user') throw new Error('line is no longer editable');
  currentBrief(data, line.brief_id);
  return [
    { table: 'brief_lines', verb: 'delete', row: { id } },
    ...data.attachments
      .filter((file) => file.id === id && file.brief_id === line.brief_id)
      .map((file): Change => ({ table: 'attachments', verb: 'delete', row: { id: file.id } })),
  ];
}

export function finishBriefPlan(data: Snapshot, id: string, now: string): Change[] {
  currentBrief(data, id);
  if (data.questions.some((q) => q.brief_id === id && !q.answered_at && !q.dismissed_at))
    throw new Error('answer questions first');
  return [
    { table: 'briefs', verb: 'update', row: { id, state: 'done', agent: null } },
    ...linkedChats(id, data)
      .filter((chat) => chat.debrief && !chat.debrief_read_at)
      .map((chat): Change => ({ table: 'chats', verb: 'update', row: { id: chat.id, debrief_read_at: now } })),
  ];
}
