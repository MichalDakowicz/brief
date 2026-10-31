import type { Attachment, Change } from '@brief/core';
import { attachmentPath } from './attachments.ts';
import { readPictureCrop, type PictureCrop } from './pictureCrop.ts';
export type FileWrite = {
  id?: string;
  file: File;
  original?: File;
  crop?: PictureCrop;
  parent: { brief_id?: string; chat_id?: string };
};
type Ports = {
  id: () => string;
  saveBlob: (id: string, file: File) => Promise<void>;
  saveCrop?: (id: string, crop: PictureCrop) => Promise<void>;
  transact: (changes: Change[]) => Promise<void>;
};
export async function saveWithFiles(userId: string, changes: Change[], files: FileWrite[], ports: Ports) {
  // Validate every file before persisting any parent or attachment metadata.
  for (const { file, original, crop, parent } of files) {
    if (file.size > 50 * 1024 * 1024 || (original?.size ?? 0) > 50 * 1024 * 1024)
      throw new Error('files can be up to 50 MB');
    if (!!parent.brief_id === !!parent.chat_id) throw new Error('an attachment needs exactly one parent');
    if (crop && (!original || !readPictureCrop(crop) || !ports.saveCrop))
      throw new Error('picture crop needs valid coordinates, original and durable storage');
  }
  const attachments: Change[] = [];
  const accepted: Attachment[] = [];
  const identities = files.flatMap((file) => (file.id === undefined ? [] : [file.id]));
  if (identities.some((id) => !id) || new Set(identities).size !== identities.length)
    throw new Error('attachments need distinct identities');
  const used = new Set<string>();
  for (const { id: requestedId, file, original, crop, parent } of files) {
    const id = requestedId ?? ports.id();
    if (!id || used.has(id)) throw new Error('attachments need distinct identities');
    used.add(id);
    await ports.saveBlob(id, file);
    if (original) await ports.saveBlob(id + ':original', original);
    if (crop) await ports.saveCrop!(id, crop);
    const row: Attachment = {
      id,
      brief_id: parent.brief_id ?? null,
      chat_id: parent.chat_id ?? null,
      storage_path: attachmentPath(userId, id, file.name),
      name: file.name,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
    };
    accepted.push(row);
    attachments.push({
      table: 'attachments',
      verb: 'upsert',
      row,
    });
  }
  // One durable write accepts the send. Network upload/retry happens afterward.
  await ports.transact([...changes, ...attachments]);
  return accepted;
}
