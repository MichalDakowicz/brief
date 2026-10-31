export type ComposerReference = {
  kind: 'brief' | 'file' | 'command';
  id: string;
  token: string;
  start: number;
  end: number;
};
export type ChatDraft = {
  text: string;
  references: ComposerReference[];
  editingId?: string;
  retainedAttachments?: string[];
};
export function readChatDraft(value: string | ChatDraft): ChatDraft {
  return typeof value === 'string' ? { text: value, references: [] } : value;
}
export function rebaseReferences(before: string, after: string, references: ComposerReference[]) {
  let start = 0,
    suffix = 0;
  while (start < Math.min(before.length, after.length) && before[start] === after[start]) start++;
  while (
    suffix < Math.min(before.length, after.length) - start &&
    before[before.length - suffix - 1] === after[after.length - suffix - 1]
  )
    suffix++;
  const oldEnd = before.length - suffix,
    delta = after.length - before.length;
  return references.flatMap((ref) => {
    const next =
      ref.end <= start ? ref : ref.start >= oldEnd ? { ...ref, start: ref.start + delta, end: ref.end + delta } : null;
    return next && after.slice(next.start, next.end) === next.token ? [next] : [];
  });
}
export function tokenAt(text: string, caret: number) {
  const match = text.slice(0, caret).match(/(?:^|\s)([$@/])([^\s$@]*)$/);
  return match
    ? { kind: match[1], query: match[2].toLowerCase(), start: caret - match[1].length - match[2].length, end: caret }
    : null;
}
