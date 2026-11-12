import type { Brief } from '@brief/core';

// Reserve the first slots for this drop while retaining the existing manual order.
export function briefInsertion(briefs: Brief[], count: number) {
  return briefs
    .slice()
    .sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at))
    .flatMap((brief, index) => {
      const position = index + count;
      return brief.position === position ? [] : [{ id: brief.id, position }];
    });
}
