import { useEffect, useEffectEvent, useState } from 'react';
import type { Attachment } from '@brief/core';
import { useStore } from '../../data/Store';
import { getRecord } from '../../data/persistence';
import { supabase, checked } from '../../lib/supabase';
import { useUI } from '../../ui/UI';
import { IconButton } from '../../ui/Button';
export function Picture({ file }: { file: Attachment }) {
  const store = useStore(),
    ui = useUI(),
    [url, setUrl] = useState(''),
    report = useEffectEvent(ui.report);
  useEffect(() => {
    let active = true,
      objectUrl = '';
    void (async () => {
      const local = await getRecord<Blob>('brief-web:' + store.userId + ':file:' + file.id);
      if (local) {
        objectUrl = URL.createObjectURL(local);
        if (active) setUrl(objectUrl);
        return;
      }
      if (store.preview) return;
      const reply = await checked(supabase.storage.from('brief-files').createSignedUrl(file.storage_path, 3600));
      if (active) setUrl(reply?.signedUrl ?? '');
    })().catch(report);
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.storage_path, file.id, store.preview, store.userId]);
  return (
    <div className="cover">
      <button
        onClick={() =>
          url &&
          ui.dialog({ title: file.name, wide: true, body: <img src={url} alt={file.name} className="full-image" /> })
        }
      >
        {url ? <img src={url} alt={file.name} /> : <span className="mono muted">{file.name}</span>}
      </button>
      <div className="cover-tools">
        <IconButton
          name="fullscreen"
          label="view full picture"
          onClick={() =>
            url &&
            ui.dialog({ title: file.name, wide: true, body: <img src={url} alt={file.name} className="full-image" /> })
          }
        />
        <IconButton
          name="drop"
          label="remove picture"
          onClick={() =>
            void ui
              .confirm('remove this picture?', file.name, 'remove')
              .then(async (ok) => {
                if (ok) {
                  const undo = await store.defer([{ table: 'attachments', verb: 'delete', row: { id: file.id } }]);
                  ui.toast('picture removed', undo);
                }
              })
              .catch(ui.report)
          }
        />
      </div>
    </div>
  );
}
