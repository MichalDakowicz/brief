export function replaceCaptureTitle(value: string, title: string): string {
  const separator = value.indexOf('\n');
  return title + (separator < 0 ? '' : value.slice(separator));
}

export function joinCaptureTitle(value: string): string {
  const separator = value.indexOf('\n');
  return separator < 0 ? value : value.slice(0, separator) + value.slice(separator + 1);
}

export function hasMultilineInsertion(previous: string, next: string): boolean {
  let start = 0; let end = 0;
  while (start < previous.length && previous[start] === next[start]) start++;
  while (end < previous.length - start && previous[previous.length - end - 1] === next[next.length - end - 1]) end++;
  const inserted = next.slice(start, next.length - end);
  return inserted.length > 1 && inserted.includes('\n');
}

export function capturePasteCount(previous: string, next: string, clipboard: string): number {
  if (!hasMultilineInsertion(previous, next)) return 0;
  const count = clipboard.split('\n').filter(line => line.trim()).length;
  if (count < 2) return 0;
  let start = next.indexOf(clipboard);
  while (start >= 0) {
    const prefix = next.slice(0, start); const suffix = next.slice(start + clipboard.length);
    if (prefix.length + suffix.length <= previous.length && previous.startsWith(prefix) && previous.endsWith(suffix)) return next.split('\n').filter(line => line.trim()).length;
    start = next.indexOf(clipboard, start + 1);
  }
  return 0;
}
