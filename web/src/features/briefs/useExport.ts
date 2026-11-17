import { useRef } from 'react';
import { exportArchive, type ExportFormat, type ExportScope } from '@brief/core';
import { useStore } from '../../data/Store';
import { getRecord } from '../../data/persistence';
import { supabase, checked } from '../../lib/supabase';
import { useUI } from '../../ui/UI';

export function useExport() {
  const store = useStore(), ui = useUI(), busy = useRef(false);
  const save = async (scope: ExportScope, format: ExportFormat) => {
    if (busy.current) return;
    busy.current = true;
    ui.toast('preparing export…');
    try {
      const result = await exportArchive(store.data, scope, format, async file => {
        const local = await getRecord<Blob>(`brief-web:${store.userId}:file:${file.id}`);
        if (local) return new Uint8Array(await local.arrayBuffer());
        if (store.preview) throw new Error('file not here');
        const blob = await checked(supabase.storage.from('brief-files').download(file.storage_path));
        if (!blob) throw new Error('file not here');
        return new Uint8Array(await blob.arrayBuffer());
      });
      const href = URL.createObjectURL(new Blob([new Uint8Array(result.bytes)], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = href; link.download = result.name; link.click();
      setTimeout(() => URL.revokeObjectURL(href), 60000);
      ui.toast('export ready');
    } catch (error) { ui.report(error); }
    finally { busy.current = false; }
  };
  return (scope: ExportScope) => ui.menu('export · ZIP with attachments', [
    { label: 'JSON', action: () => save(scope, 'json') },
    { label: 'text', action: () => save(scope, 'txt') },
    { label: 'Markdown', action: () => save(scope, 'md') },
  ]);
}
