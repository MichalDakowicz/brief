import { readPictureCrop, type PictureCrop } from '../../data/pictureCrop.ts';

export type CaptureFile = { file: File; original?: File; crop?: PictureCrop };

// Older drafts stored bare Files. Keep those drafts readable after upgrading.
export function readCaptureFiles(value: unknown): CaptureFile[] {
  if (!Array.isArray(value)) throw new Error('attached draft files could not be restored');
  return value.map((item: unknown) => {
    if (item instanceof File) return { file: item };
    if (!item || typeof item !== 'object' || !('file' in item) || !(item.file instanceof File))
      throw new Error('attached draft file could not be restored');
    const entry = item as CaptureFile;
    const original = entry.original instanceof File ? entry.original : undefined;
    return { file: entry.file, original, crop: original ? readPictureCrop(entry.crop) : undefined };
  });
}

export function cropCaptureFile(entry: CaptureFile, file: File, crop: PictureCrop): CaptureFile {
  return { file, original: entry.original ?? entry.file, crop };
}
