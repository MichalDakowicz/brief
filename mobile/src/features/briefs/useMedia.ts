import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { supabase } from '../../lib/supabase';
import { useEffect, useState } from 'react';

export async function pickPicture() {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, base64: true, quality: 1 });
  return result.canceled ? null : result.assets[0] ?? null;
}
export function useMedia() {
  const store = useData(); const ui = useUI();
  const attach = async (briefId: string) => {
    try {
      const asset = await pickPicture(); if (!asset?.base64) return;
      const id = Crypto.randomUUID(); const path = `${store.userId}/${id}.jpg`;
      await store.transact([{ table: 'attachments', verb: 'upsert', row: { id, brief_id: briefId, chat_id: null, storage_path: path, name: asset.fileName ?? 'picture.jpg', mime_type: asset.mimeType ?? 'image/jpeg', size_bytes: asset.fileSize ?? Math.ceil(asset.base64.length * .75) }, upload: { base64: asset.base64, path, mime: asset.mimeType ?? 'image/jpeg' } }]);
      ui.toast({ text: 'picture added' });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
  };
  return { attach };
}
export function usePictureURL(path: string | undefined) {
  const [url, setURL] = useState<string>();
  useEffect(() => {
    let active = true;
    if (path) void supabase.storage.from('brief-files').createSignedUrl(path, 3600).then(({ data }) => { if (active) setURL(data?.signedUrl); });
    return () => { active = false; };
  }, [path]);
  return url;
}
