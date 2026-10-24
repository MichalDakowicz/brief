import type { Route } from '../../lib/model';

export type EntryTarget = { type: 'capture' } | { type: 'inbox' } | { type: 'question' | 'brief' | 'chat' | 'project'; id: string };
const recordId = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

function isBriefURL(url: URL) {
  if (url.protocol !== 'brief:' || url.port.length > 0) return false;
  if (url.username.length > 0) return false;
  if (url.password.length > 0) return false;
  return true;
}

export function bypassEntryURL(value: string) {
  if (parseEntryURL(value)) return true;
  try {
    const url = new URL(value);
    return isBriefURL(url) && (url.hostname === 'reset' && !url.pathname || url.hostname === 'auth' && url.pathname === '/callback');
  } catch { return false; }
}

export function parseEntryURL(value: string): EntryTarget | undefined {
  try {
    const url = new URL(value);
    if (!isBriefURL(url)) return;
    const parts = [url.hostname, ...url.pathname.split('/').filter(Boolean)];
    const type = parts[0];
    if ((type === 'capture' || type === 'inbox') && parts.length === 1) return { type };
    const id = parts[1];
    if (['question', 'brief', 'chat', 'project'].includes(type ?? '') && parts.length === 2 && id && recordId.test(id)) return { type: type as 'question' | 'brief' | 'chat' | 'project', id };
  } catch { /* External intent text is not trusted navigation state. */ }
}

export function notificationTarget(data: Record<string, unknown>): EntryTarget | undefined {
  if (typeof data.url === 'string') { const target = parseEntryURL(data.url); if (target) return target; }
  for (const type of ['question', 'chat', 'brief', 'project'] as const) {
    const id = data[`${type}Id`];
    if (typeof id === 'string' && recordId.test(id)) return { type, id };
  }
}

export function entryRoute(target: EntryTarget, questions: { id: string; brief_id: string }[]): Route | undefined {
  if (target.type === 'capture' || target.type === 'inbox') return { screen: target.type === 'capture' ? 'dump' : 'inbox' };
  if (target.type === 'question') {
    const question = questions.find(item => item.id === target.id);
    return question ? { screen: 'brief', id: question.brief_id, answer: true } : undefined;
  }
  return { screen: target.type, id: target.id };
}
