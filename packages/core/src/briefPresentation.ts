import { kinds, stateLabels, type Attachment, type Brief, type Kind, type Line, type Question, type State } from './model.ts';

export const briefCountLabel = (count: number) => count + (count === 1 ? ' brief' : ' briefs');

export function isActiveBrief(brief: Pick<Brief, 'archived' | 'state'>) {
  return !brief.archived && ['open', 'doing', 'blocked'].includes(brief.state);
}

export function accountBriefCounts(briefs: readonly Pick<Brief, 'archived' | 'state'>[]) {
  const open = briefs.filter(isActiveBrief).length;
  const archived = briefs.filter(brief => brief.archived).length;
  return { total: briefs.length, open, archived };
}

export function briefStateLabel(brief: Pick<Brief, 'archived' | 'state'>, lane: State | 'back' = brief.state) {
  return brief.archived ? 'archive' : lane === 'back' ? 'back' : stateLabels[lane];
}

export function orderedBriefLines(lines: readonly Line[], briefId: string) {
  return lines
    .filter(line => line.brief_id === briefId)
    .sort((a, b) => linePosition(a) - linePosition(b) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function newBriefLine(lines: readonly Line[], briefId: string, text: string, id: string, createdAt: string): Line {
  const position = lines.reduce((last, line) => line.brief_id === briefId ? Math.max(last, linePosition(line)) : last, -1) + 1;
  return { id, brief_id: briefId, text: text.trim(), source: 'user', agent: null, position, created_at: createdAt };
}

function linePosition(line: Line) {
  return Number.isFinite(line.position) ? line.position : 0;
}

export function waitingBriefQuestions(questions: readonly Question[], briefId: string) {
  return questions.filter(question => question.brief_id === briefId && !question.answered_at && !question.dismissed_at);
}

export function inboxBriefs<T extends Brief>(
  briefs: readonly T[], questions: readonly Question[], sort: string, kindOrder: readonly Kind[] = kinds, now = new Date(),
) {
  const pending = new Set(questions.filter(question => !question.answered_at && !question.dismissed_at).map(q => q.brief_id));
  const waiting: T[] = [];
  const unfiled: T[] = [];
  for (const brief of briefs) {
    if (brief.archived) continue;
    if (brief.state === 'blocked' || pending.has(brief.id)) waiting.push(brief);
    else if (!brief.project_id) unfiled.push(brief);
  }
  waiting.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  unfiled.sort((a, b) => (sort === 'oldest first' ? 1 : -1) * a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const groups = new Map<string, { id: string; label: string; briefs: T[] }>();
  if (sort === 'by type') {
    for (const kind of new Set([...kindOrder, ...kinds])) groups.set(kind, { id: kind, label: kind, briefs: [] });
    for (const brief of unfiled) groups.get(brief.kind)?.briefs.push(brief);
  } else {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    for (const brief of unfiled) {
      const date = new Date(brief.created_at);
      const key = date.toDateString();
      const existing = groups.get(key);
      if (existing) existing.briefs.push(brief);
      else {
        const label = key === now.toDateString() ? 'today' : key === yesterday.toDateString() ? 'yesterday'
          : date.toLocaleDateString('en-GB', {
            weekday: 'short', day: 'numeric', month: 'short',
            ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
          }).toLowerCase();
        groups.set(key, { id: key, label, briefs: [brief] });
      }
    }
  }
  return { waiting, unfiled, groups: [...groups.values()].filter(group => group.briefs.length) };
}

export function briefPictures(attachments: readonly Attachment[], lines: readonly Line[], briefId: string) {
  const lineIds = new Set(lines.filter(line => line.brief_id === briefId).map(line => line.id));
  const cover: Attachment[] = [];
  const byLine = new Map<string, Attachment>();
  for (const file of attachments) {
    if (file.brief_id !== briefId || !file.mime_type.startsWith('image/')) continue;
    if (lineIds.has(file.id)) byLine.set(file.id, file);
    else cover.push(file);
  }
  return { cover, byLine };
}
