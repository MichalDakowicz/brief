import type { Attachment } from '@brief/core';
import { getRecord } from '../../data/persistence';
import { supabase, checked } from '../../lib/supabase';
export async function downloadAttachment(file: Attachment, userId: string, preview: boolean) {
  const local = await getRecord<Blob>('brief-web:' + userId + ':file:' + file.id);
  let href = '';
  if (local) href = URL.createObjectURL(local);
  else {
    if (preview) throw new Error('file not here');
    const result = await checked(
      supabase.storage.from('brief-files').createSignedUrl(file.storage_path, 60, { download: file.name }),
    );
    if (!result?.signedUrl) throw new Error('file not here');
    href = result.signedUrl;
  }
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = file.name;
  anchor.rel = 'noopener';
  anchor.click();
  if (local) setTimeout(() => URL.revokeObjectURL(href), 60000);
}
