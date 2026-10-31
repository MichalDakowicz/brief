import { useEffect, useEffectEvent, useState } from 'react';
import type { Attachment } from '@brief/core';
import { useStore } from '../../data/Store';
import { getRecord } from '../../data/persistence';
import { supabase, checked } from '../../lib/supabase';
import { useUI } from '../../ui/UI';
export function useAttachmentURL(file: Attachment) {
  const store = useStore(),
    ui = useUI(),
    [url, setUrl] = useState({ id: '', url: '' }),
    report = useEffectEvent(ui.report);
  useEffect(() => {
    let active = true,
      objectUrl = '';
    void (async () => {
      const sourceId = file.storage_path.split('/').at(-2);
      const local =
        (await getRecord<Blob>('brief-web:' + store.userId + ':file:' + file.id)) ??
        (sourceId && sourceId !== file.id
          ? await getRecord<Blob>('brief-web:' + store.userId + ':file:' + sourceId)
          : undefined);
      if (!active) return;
      if (local) {
        objectUrl = URL.createObjectURL(local);
        if (active) setUrl({ id: file.id, url: objectUrl });
        return;
      }
      if (store.preview) return;
      const result = await checked(supabase.storage.from('brief-files').createSignedUrl(file.storage_path, 3600));
      if (active) setUrl({ id: file.id, url: result?.signedUrl ?? '' });
    })().catch(report);
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id, file.storage_path, store.userId, store.preview]);
  return url.id === file.id ? url.url : '';
}
