import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Platform, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { PictureCropScreen } from './PictureCropScreen';
import type { PictureAsset } from '../../lib/draftPicture';

const PictureContext = createContext<((asset?: PictureAsset) => Promise<PictureAsset | null>) | null>(null);

export function PictureProvider({ children }: { children: ReactNode }) {
  const [asset, setAsset] = useState<PictureAsset>();
  const pending = useRef<((asset: PictureAsset | null) => void) | undefined>(undefined);
  const active = useRef(false); const mounted = useRef(true);
  const { width, height } = useWindowDimensions();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; pending.current?.(null); }; }, []);
  const finish = (picture: PictureAsset | null) => {
    setAsset(undefined); active.current = false; pending.current?.(picture ? { ...picture, original: asset?.original } : null); pending.current = undefined;
  };
  const pick = useCallback(async (existing?: PictureAsset) => {
    if (active.current) return null;
    active.current = true; Keyboard.dismiss();
    try {
      const result: PictureAsset | undefined = existing ?? (await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, base64: Platform.OS === 'web', quality: 1 })).assets?.[0];
      if (!result || !mounted.current) { active.current = false; return null; }
      if (!result.original) {
        const base64 = result.base64 ?? await new File(result.uri).base64();
        result.original = { base64, width: result.width, height: result.height, mime: result.mimeType ?? 'image/jpeg', name: result.fileName ?? 'picture.jpg' };
      }
      if (!mounted.current) { active.current = false; return null; }
      return await new Promise<PictureAsset | null>(resolve => { pending.current = resolve; setAsset(result); });
    } catch (error) { active.current = false; throw error; }
  }, []);
  return <PictureContext.Provider value={pick}>{children}{asset && <PictureCropScreen key={`${width}:${height}`} asset={asset} onCancel={() => finish(null)} onUse={finish} />}</PictureContext.Provider>;
}

export function usePicturePicker() {
  const picker = useContext(PictureContext);
  if (!picker) throw new Error('PictureProvider is required');
  return picker;
}
