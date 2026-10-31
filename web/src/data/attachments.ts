import type { Mutation } from '@brief/core';

// Storage rejects braces, percent signs and non-ASCII keys. Keep the original
// filename in attachment metadata; only the object key needs normalization.
export function attachmentPath(userId: string, id: string, name: string): string {
  const filename = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 180);
  return `${userId}/${id}/${filename || 'file'}`;
}

type AttachmentPorts = {
  readBlob: (id: string) => Promise<Blob | undefined>;
  savePath: (id: string, oldPath: string, path: string) => Promise<void>;
  upload: (path: string, blob: Blob, mime: string) => Promise<void>;
};

export async function syncAttachments(batch: Mutation[], ports: AttachmentPorts): Promise<Mutation[]> {
  const result: Mutation[] = [];
  const repaired = new Map<string, string>();
  for (const mutation of batch) {
    let next = mutation;
    if (mutation.table === 'attachments' && mutation.verb === 'upsert') {
      const blob = await ports.readBlob(String(mutation.row.id));
      if (blob) {
        const oldPath = String(mutation.row.storage_path);
        const path = /^[A-Za-z0-9_/!.*'() &$=@;:+,?-]+$/.test(oldPath)
          ? oldPath
          : attachmentPath(String(mutation.row.user_id), String(mutation.row.id), String(mutation.row.name));
        if (path !== oldPath) {
          // Persist before uploading so reloads retry the same repaired object.
          await ports.savePath(mutation.id, oldPath, path);
          repaired.set(oldPath, path);
          next = { ...mutation, row: { ...mutation.row, storage_path: path } };
        }
        await ports.upload(path, blob, String(mutation.row.mime_type || 'application/octet-stream'));
      }
    }
    result.push(next);
  }
  return result.map((mutation) => {
    const path = mutation.table === 'attachments' && repaired.get(String(mutation.row.storage_path));
    return path ? { ...mutation, row: { ...mutation.row, storage_path: path } } : mutation;
  });
}
