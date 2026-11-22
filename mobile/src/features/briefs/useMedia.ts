import * as Crypto from 'expo-crypto';
import { newBriefLine } from '@brief/core/briefPresentation';
import type { Change } from '../data/DataProvider';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { supabase } from '../../lib/supabase';
import { useEffect, useRef, useState } from 'react';
import { usePicturePicker } from './PictureProvider';

export function useMedia() {
  const store = useData(); const ui = useUI();
  const latest = useRef(store.data);
  useEffect(() => { latest.current = store.data; }, [store.data]);
  const pickPicture = usePicturePicker();
  const attach = async (briefId: string, caption?: string) => {
    try {
      const asset = await pickPicture(); if (!asset?.base64) return false;
      const id = Crypto.randomUUID(); const path = `${store.userId}/${id}.jpg`;
      const changes: Change[] = [{ table: 'attachments', verb: 'upsert', row: { id, brief_id: briefId, chat_id: null, storage_path: path, name: asset.fileName ?? 'picture.jpg', mime_type: asset.mimeType ?? 'image/jpeg', size_bytes: asset.fileSize ?? Math.ceil(asset.base64.length * .75) }, upload: { base64: asset.base64, path, mime: asset.mimeType ?? 'image/jpeg' } }];
      if (caption !== undefined) changes.push({ table: 'brief_lines', verb: 'upsert', row: newBriefLine(latest.current.brief_lines, briefId, caption, id, new Date().toISOString()) });
      await store.transact(changes);
      ui.toast({ text: 'picture added' });
      return true;
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); return false; }
  };
  return { attach };
}
export function usePictureURL(path: string | undefined) {
  const { syncedAt } = useData();
  const [picture, setPicture] = useState<{ path: string; url?: string }>();
  useEffect(() => {
    if (!path || (picture?.path === path && picture.url)) return;
    let active = true;
    void supabase.storage.from('brief-files').createSignedUrl(path, 3600).then(({ data }) => {
      if (active && data?.signedUrl) setPicture({ path, url: data.signedUrl });
    });
    return () => { active = false; };
  }, [path, picture, syncedAt]);
  return picture?.path === path ? picture?.url : undefined;
}
