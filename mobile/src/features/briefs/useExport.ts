import { useRef } from 'react';
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import * as Sharing from 'expo-sharing';
import { exportArchive } from '../../../../packages/core/src/exportArchive';
import type { ExportFormat, ExportScope } from '../../../../packages/core/src/exportDocument';
import { useData, type Mutation } from '../data/DataProvider';
import { durableStorage } from '../../lib/durableStorage';
import { supabase, assertResult } from '../../lib/supabase';
import { useUI } from '../../ui/UIProvider';

export function useExport() {
  const store = useData(), ui = useUI(), busy = useRef(false);
  const save = async (scope: ExportScope, format: ExportFormat) => {
    if (busy.current) return;
    busy.current = true;
    ui.toast({ text: 'preparing export…' });
    try {
      const queue = JSON.parse(await durableStorage.getItem(`brief:${store.userId}:outbox`) ?? '[]') as Mutation[];
      const result = await exportArchive(store.data, scope, format, async file => {
        const pending = queue.find(change => change.table === 'attachments' && change.upload && (change.row.id === file.id || change.upload.path === file.storage_path));
        if (pending?.upload) return Uint8Array.from(atob(pending.upload.base64), char => char.charCodeAt(0));
        const signed = assertResult(await supabase.storage.from('brief-files').createSignedUrl(file.storage_path, 60));
        if (!signed?.signedUrl) throw new Error('file not here');
        const response = await fetch(signed.signedUrl);
        if (!response.ok) throw new Error('file not here');
        return new Uint8Array(await response.arrayBuffer());
      });
      if (Platform.OS === 'web') {
        const href = URL.createObjectURL(new Blob([new Uint8Array(result.bytes)], { type: 'application/zip' }));
        const link = document.createElement('a'); link.href = href; link.download = result.name; link.click();
        setTimeout(() => URL.revokeObjectURL(href), 60000);
      } else {
        if (!await Sharing.isAvailableAsync()) throw new Error('sharing is not available on this device');
        const target = new File(Paths.cache, result.name);
        await target.write(result.bytes);
        await Sharing.shareAsync(target.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive', dialogTitle: 'export' });
      }
    } catch (error) { ui.toast({ text: error instanceof Error ? error.message : String(error), tone: 'error' }); }
    finally { busy.current = false; }
  };
  return (scope: ExportScope) => ui.menu('export · ZIP with attachments', [
    { label: 'JSON', action: () => { void save(scope, 'json'); } },
    { label: 'text', action: () => { void save(scope, 'txt'); } },
    { label: 'Markdown', action: () => { void save(scope, 'md'); } },
  ]);
}
