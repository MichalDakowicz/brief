import type { Snapshot } from '@brief/core';
import { linePlan } from './threadPlan.ts';

// A note's line and attachment share an ID. Captions stay ordinary searchable
// lines; no new schema or browser-only association is required.
export function pictureNotes(
  data: Snapshot,
  briefId: string,
  files: File[],
  caption: string,
  id: () => string,
  now: string,
) {
  const notes = files
    .filter((file) => file.type.startsWith('image/'))
    .map((file) => ({ file, id: id(), parent: { brief_id: briefId } }));
  if (!notes.length) throw new Error('choose a picture for your lines');
  const changes = notes.flatMap((note, index) =>
    linePlan(data, briefId, index === 0 ? caption : '', note.id, now).map((change) => ({
      ...change,
      row: { ...change.row, position: Number(change.row.position) + index },
    })),
  );
  return { notes, changes };
}
