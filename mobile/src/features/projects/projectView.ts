import type { Brief, Chat, Kind, Project, State } from '../../lib/model';
import { kinds, stateLabels } from '../../lib/model';

export type ProjectFilters = { kinds: Kind[]; states: (State | 'back' | 'archive')[]; agents: string[] };
export const emptyProjectFilters: ProjectFilters = { kinds: [], states: [], agents: [] };
export function projectOpeningView(preference: unknown, fallback: unknown = 'state'): Project['view'] {
  const supported = (value: unknown): value is Project['view'] => value === 'state' || value === 'kind' || value === 'days';
  return supported(preference) ? preference : supported(fallback) ? fallback : 'state';
}
export function newProjectPosition(projects: Pick<Project, 'shelf_id' | 'folder_id' | 'pinned' | 'position'>[], shelfId: string) {
  return Math.min(0, ...projects.filter(project => project.shelf_id === shelfId && !project.folder_id && !project.pinned).map(project => project.position)) - 1;
}
export function projectBriefChat(brief: Brief, chats: Chat[], links: { chat_id?: unknown; brief_id?: unknown }[]) {
  return chats.filter(chat => links.some(link => link.chat_id === chat.id && link.brief_id === brief.id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
}
export function isBack(chat?: Chat): chat is Chat & { state: 'done'; debrief: string; debrief_read_at: null } { return chat?.state === 'done' && !!chat.debrief && !chat.debrief_read_at; }
export function filterProjectBriefs(briefs: Brief[], filters: ProjectFilters, chatFor: (brief: Brief) => Chat | undefined) {
  return briefs.filter(brief => {
    const chat = chatFor(brief);
    return (!filters.kinds.length || filters.kinds.includes(brief.kind)) &&
      (!filters.states.length || filters.states.includes(brief.archived ? 'archive' : isBack(chat) && !['doing', 'blocked'].includes(brief.state) ? 'back' : brief.state)) &&
      (!filters.agents.length || filters.agents.includes(chat?.agent ?? brief.agent ?? ''));
  });
}
export function projectGroups(briefs: Brief[], view: Project['view'], chatFor: (brief: Brief) => Chat | undefined, kindOrder: readonly Kind[] = kinds) {
  const sorted = [...briefs].sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at));
  const finished = { label: 'finished', items: sorted.filter(b => b.archived || (b.state === 'done' || b.state === 'parked') && !isBack(chatFor(b))) };
  const finishedIds = new Set(finished.items.map(b => b.id));
  const active = sorted.filter(b => !finishedIds.has(b.id));
  if (view === 'kind') return [...kindOrder.map(kind => ({ label: kind, items: active.filter(b => b.kind === kind) })), finished];
  if (view === 'days') return [...[...new Set(active.map(b => b.created_at.slice(0, 10)))].sort().reverse().map(day => ({ label: day, items: active.filter(b => b.created_at.startsWith(day)) })), finished];
  return [
    { label: 'needs you', items: sorted.filter(b => !b.archived && b.state === 'blocked') },
    { label: 'on it', items: sorted.filter(b => !b.archived && b.state === 'doing') },
    { label: 'back', items: sorted.filter(b => !b.archived && b.state !== 'blocked' && b.state !== 'doing' && isBack(chatFor(b))) },
    { label: 'up next', items: sorted.filter(b => !b.archived && b.state === 'open' && !isBack(chatFor(b))) },
    finished,
  ];
}
export const projectStateOptions = [...(['blocked', 'doing'] as const).map(value => ({ value, label: stateLabels[value] })), { value: 'back', label: 'back' } as const, ...(['open', 'done', 'parked'] as const).map(value => ({ value, label: stateLabels[value] })), { value: 'archive', label: 'archive' } as const];
export function projectDay(iso: string) {
  const date = new Date(iso); const today = new Date(); const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  return date.toDateString() === today.toDateString() ? 'today' : date.toDateString() === yesterday.toDateString() ? 'yesterday' : date.toLocaleDateString('en', { day: 'numeric', month: 'short' });
}
