import type { Change } from '../data/DataProvider';
import type { CaptureDraft } from './captureDraft';

export function captureChanges(parsed: { text: string; notes: string[] }[], draft: CaptureDraft, userId: string, uuid: () => string, now: string): Change[] {
  const targets = draft.projectIds.length ? draft.projectIds : [null];
  const count = parsed.reduce((total, item) => total + targets.length * (1 + item.notes.length + Number(!!draft.picture)), 0);
  if (count > 100) throw new Error('drop fewer lines at once');
  const changes: Change[] = [];
  for (const item of parsed) for (const project_id of targets) {
    const id = uuid();
    changes.push({ table: 'briefs', verb: 'upsert', row: { id, text: item.text, kind: draft.kind, project_id, state: 'open', importance: 'normal', archived: false, position: 0, agent: null, created_at: now, updated_at: now } });
    item.notes.forEach((text, position) => changes.push({ table: 'brief_lines', verb: 'upsert', row: { id: uuid(), brief_id: id, text, source: 'user', position, created_at: now } }));
    if (draft.picture) {
      const mediaId = uuid(); const path = `${userId}/${mediaId}`;
      changes.push({ table: 'attachments', verb: 'upsert', row: { id: mediaId, brief_id: id, chat_id: null, storage_path: path, name: draft.picture.name, mime_type: draft.picture.mime, size_bytes: Math.ceil(draft.picture.base64.length * .75) }, upload: { base64: draft.picture.base64, path, mime: draft.picture.mime } });
    }
  }
  return changes;
}
