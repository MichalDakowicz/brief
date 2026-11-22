import { kinds, briefCountLabel, briefLane, type Snapshot } from '@brief/core';
export type Filters = { project: string[]; kind: string[]; state: string[]; time: string; from: string };
export type SearchItem = {
  id: string;
  type: 'brief' | 'chat' | 'doc' | 'debrief' | 'project';
  title: string;
  detail: string;
  path: string;
  projectId: string | null;
  archived: boolean;
  score: number;
  fuzzy: boolean;
};
type Term = { value: string; exact: boolean; exclude: boolean };
export const emptyFilters: Filters = { project: [], kind: [], state: [], time: '', from: '' };
const normalize = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function parseQuery(query: string) {
  const typed: Record<string, string[]> = {};
  const rest = query.replace(
    /\b(project|in|kind|state|is|from|before|after|made|changed):("[^"]+"|\S+)/g,
    (_, key: string, value: string) => {
      (typed[key] ??= []).push(value.replaceAll('"', '').toLowerCase());
      return '';
    },
  );
  const terms: Term[] = [...rest.matchAll(/(-?)("[^"]+"|[^\s"]+)/g)].map((match) => ({
    value: normalize(match[2].replaceAll('"', '')),
    exact: match[2].startsWith('"'),
    exclude: match[1] === '-',
  }));
  return { typed, terms };
}
function closeWord(a: string, b: string) {
  if (a === b || (a.length > 3 && (a + 's' === b || b + 's' === a))) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const differences = [...a].flatMap((letter, i) => (letter === b[i] ? [] : [i]));
    return (
      differences.length === 1 ||
      (differences.length === 2 &&
        differences[1] === differences[0] + 1 &&
        a[differences[0]] === b[differences[1]] &&
        a[differences[1]] === b[differences[0]])
    );
  }
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  let i = 0,
    j = 0,
    skips = 0;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i++;
      j++;
    } else {
      j++;
      if (++skips > 1) return false;
    }
  }
  return true;
}
function textMatch(text: string, terms: Term[]) {
  const normalized = normalize(text);
  const words = normalized.match(/[\p{L}\p{N}_]+/gu) ?? [];
  let fuzzy = false;
  for (const term of terms) {
    const exact = normalized.includes(term.value);
    if (term.exclude) {
      if (exact) return null;
      continue;
    }
    if (exact) continue;
    if (term.exact || !words.some((word) => closeWord(term.value, word))) return null;
    fuzzy = true;
  }
  return fuzzy;
}
function dateBoundary(value: string, end: boolean) {
  const match = value.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/);
  const date = match
    ? new Date(Number(match[3] ?? new Date().getFullYear()), Number(match[2]) - 1, Number(match[1]))
    : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  date.setHours(end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0);
  return date.getTime();
}
function period(value: string) {
  if (value === 'today') return new Date().setHours(0, 0, 0, 0);
  if (value === 'week' || value === 'this week') return Date.now() - 7 * 86400000;
  if (value === 'month' || value === 'this month') return Date.now() - 30 * 86400000;
  return 0;
}
export function search(data: Snapshot, query: string, filters: Filters): SearchItem[] {
  const { typed, terms } = parseQuery(query),
    projects = [...filters.project, ...(typed.project ?? []), ...(typed.in ?? [])],
    kind = [...filters.kind, ...(typed.kind ?? [])],
    state = [...filters.state, ...(typed.state ?? []), ...(typed.is ?? [])],
    sources = [...(filters.from ? [filters.from] : []), ...(typed.from ?? [])];
  const projectOK = (id: string | null) =>
    !projects.length ||
    projects.some(
      (value) =>
        value === id ||
        (!id && ['to-brief', 'to brief', 'unfiled'].includes(value)) ||
        value === data.projects.find((p) => p.id === id)?.name.toLowerCase(),
    );
  const stateOK = (value: string, archived = false) =>
    !state.length ||
    state.some((s) =>
      s === 'settled'
        ? archived || ['done', 'parked'].includes(value)
        : ({ 'needs-you': 'blocked', 'on-it': 'doing', 'up-next': 'open' }[s] ?? s) === value,
    );
  const timeOK = (made: string, changed = made) => {
    const madeTime = Date.parse(made),
      changedTime = Date.parse(changed);
    if (period(filters.time) && madeTime < period(filters.time)) return false;
    if (typed.made?.some((t) => madeTime < period(t)) || typed.changed?.some((t) => changedTime < period(t)))
      return false;
    if (
      typed.after?.some((t) => {
        const bound = dateBoundary(t, false);
        return bound !== null && madeTime < bound;
      })
    )
      return false;
    if (
      typed.before?.some((t) => {
        const bound = dateBoundary(t, true);
        return bound !== null && madeTime > bound;
      })
    )
      return false;
    return true;
  };
  const from = (source: string) => !sources.length || sources.includes(source);
  const found: SearchItem[] = [];
  const add = (item: Omit<SearchItem, 'score' | 'fuzzy'>, body: string) => {
    const fuzzy = textMatch(body, terms);
    if (fuzzy === null) return;
    found.push({ ...item, fuzzy, score: (fuzzy ? 0 : 4) + (textMatch(item.title, terms) === false ? 2 : 1) });
  };
  if (
    from('projects') &&
    terms.some((term) => !term.exclude) &&
    !kind.length &&
    !state.length &&
    !filters.time &&
    !typed.made &&
    !typed.changed &&
    !typed.before &&
    !typed.after
  )
    for (const project of data.projects) {
      if (!projectOK(project.id)) continue;
      add(
        {
          id: project.id,
          type: 'project',
          title: project.name,
          detail: briefCountLabel(data.briefs.filter((b) => b.project_id === project.id && !b.archived).length),
          path: '/projects/' + project.id,
          projectId: project.id,
          archived: false,
        },
        project.name + ' ' + (project.repo_path ?? '') + ' ' + (project.repo_url ?? ''),
      );
    }
  if (from('briefs'))
    for (const brief of data.briefs) {
      if (
        !projectOK(brief.project_id) ||
        (kind.length && !kind.includes(brief.kind)) ||
        !stateOK(briefLane(brief, data), brief.archived) ||
        !timeOK(brief.created_at, brief.updated_at)
      )
        continue;
      const lines = data.brief_lines.filter((l) => l.brief_id === brief.id);
      add(
        {
          id: brief.id,
          type: 'brief',
          title: brief.text,
          detail: lines
            .filter((l) => terms.some((t) => !t.exclude && normalize(l.text).includes(t.value)))
            .map((l) => l.text)
            .join(' · '),
          path: '/brief/' + brief.id,
          projectId: brief.project_id,
          archived: brief.archived,
        },
        [brief.text, ...lines.map((l) => l.text)].join('\n'),
      );
    }
  if ((from('chats') || from('debriefs')) && !kind.length)
    for (const chat of data.chats) {
      if (!projectOK(chat.project_id) || !stateOK(chat.state) || !timeOK(chat.created_at, chat.updated_at)) continue;
      if (from('chats'))
        add(
          {
            id: chat.id,
            type: 'chat',
            title: chat.title,
            detail: chat.agent + ' · ' + chat.state,
            path: '/chats/' + chat.id,
            projectId: chat.project_id,
            archived: false,
          },
          [
            chat.title,
            ...data.chat_messages.filter((m) => m.chat_id === chat.id && m.role !== 'tool').map((m) => m.text),
          ].join('\n'),
        );
      if (chat.debrief && from('debriefs'))
        add(
          {
            id: chat.id + ':debrief',
            type: 'debrief',
            title: chat.title,
            detail: chat.debrief,
            path: '/chats/' + chat.id,
            projectId: chat.project_id,
            archived: false,
          },
          chat.title + '\n' + chat.debrief,
        );
    }
  if (from('docs'))
    for (const doc of data.brief_docs) {
      const brief = data.briefs.find((b) => b.id === doc.brief_id);
      if (
        !brief ||
        !projectOK(brief.project_id) ||
        (kind.length && !kind.includes(brief.kind)) ||
        !stateOK(briefLane(brief, data), brief.archived) ||
        !timeOK(brief.created_at, brief.updated_at)
      )
        continue;
      add(
        {
          id: doc.id,
          type: 'doc',
          title: doc.label ?? doc.ref,
          detail: doc.ref,
          path: '/brief/' + doc.brief_id,
          projectId: brief.project_id,
          archived: brief.archived,
        },
        (doc.label ?? '') + ' ' + doc.ref,
      );
    }
  return found.sort((a, b) => b.score - a.score);
}
export const filterKinds = [...kinds];
