import { Image } from 'react-native';
import { useEffect, useRef } from 'react';
import { File } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { usePicturePicker } from '../briefs/PictureProvider';
import { draftPhoto, type DraftPhoto } from '../../lib/draftPicture';
import { normalizeProjectSVG } from '../../lib/projectSVG';
import { useUI } from '../../ui/UIProvider';

export function useProjectArtwork(setIcon: (value: string) => void, setPicture: (value: DraftPhoto) => void) {
  const crop = usePicturePicker(); const ui = useUI();
  const busy = useRef(false); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  return async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      // Some providers exclude SVGs from their image-only collection.
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: true, base64: true });
      const asset = result.assets?.[0]; if (!asset) return;
      if (asset.mimeType === 'image/svg+xml' || /\.svg$/i.test(asset.name)) {
        if ((asset.size ?? 0) > 200000) throw new Error('choose an SVG smaller than 200 KB');
        const xml = asset.file ? await asset.file.text() : await new File(asset.uri).text();
        const icon = normalizeProjectSVG(xml, false); if (mounted.current) setIcon(icon); return;
      }
      if (!asset.mimeType?.startsWith('image/')) throw new Error('choose an SVG, PNG or JPG');
      const base64 = asset.base64?.split(',').at(-1) ?? await new File(asset.uri).base64();
      const size = await Image.getSize(asset.uri);
      const picture = await crop({ uri: asset.uri, ...size, base64, mimeType: asset.mimeType, fileName: asset.name });
      if (picture?.base64 && mounted.current) setPicture(draftPhoto(picture));
    } catch (error) { if (mounted.current) ui.toast({ text: String(error), tone: 'error' }); }
    finally { busy.current = false; }
  };
}
