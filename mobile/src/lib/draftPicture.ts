import type { PictureCrop } from './pictureCrop';

export type OriginalPicture = { base64: string; mime: string; name: string; width: number; height: number };
export type PictureAsset = { uri: string; width: number; height: number; base64?: string | null; mimeType?: string | null; fileName?: string | null; fileSize?: number; original?: OriginalPicture; crop?: PictureCrop };
export type DraftPhoto = { base64: string; mime: string; name: string; original?: OriginalPicture; crop?: PictureCrop };

export function draftPhoto(asset: PictureAsset): DraftPhoto {
  if (!asset.base64) throw new Error('picture data is missing');
  return { base64: asset.base64, mime: asset.mimeType ?? 'image/jpeg', name: asset.fileName ?? 'picture.jpg', original: asset.original, crop: asset.crop };
}

export function originalPictureSource(picture: DraftPhoto) {
  const source = picture.original ?? picture;
  return { uri: `data:${source.mime};base64,${source.base64}`, base64: source.base64, mimeType: source.mime, fileName: source.name, original: picture.original, crop: picture.crop };
}
