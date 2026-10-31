import type { Brief, Snapshot } from '@brief/core';

export function briefCopyText(briefs: Brief[], data: Snapshot) {
  return briefs
    .map((brief) =>
      [
        brief.text,
        ...data.brief_lines
          .filter((line) => line.brief_id === brief.id)
          .sort((a, b) => a.position - b.position)
          .map((line) => '  ' + line.text),
      ].join('\n'),
    )
    .join('\n\n');
}
