import type { Kind } from './model';
export function parseDump(text: string, raw: boolean) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return raw ? lines.map(title => ({ text: title, notes: [] as string[] })) : lines[0] ? [{ text: lines[0], notes: lines.slice(1) }] : [];
}
export function guessKind(text: string): Kind {
  const first = text.trim().toLowerCase();
  if (/^(fix|bug|crash|broken|error)\b/.test(first)) return 'glitch';
  if (/^(remove|drop|delete|stop using)\b/.test(first)) return 'removal';
  if (/^(how|why|what|which|can|should)\b/.test(first) && first.endsWith('?')) return 'question';
  if (/^(research|investigate|compare|look into)\b/.test(first)) return 'research';
  return 'idea';
}
