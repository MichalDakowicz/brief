import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { PictureAsset } from '../../lib/draftPicture';

export type ProjectPicture = { base64: string; originalBase64: string; originalMime: string; name: string };

// Project icons are square: crop the picked picture to its centre and shrink it.
export async function projectPicture(asset: PictureAsset): Promise<ProjectPicture> {
  const side = Math.min(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  context.crop({ originX: Math.floor((asset.width - side) / 2), originY: Math.floor((asset.height - side) / 2), width: side, height: side });
  if (side > 512) context.resize({ width: 512, height: 512 });
  const output = await (await context.renderAsync()).saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 0.9 });
  if (!output.base64) throw new Error('picture data is missing');
  const original = asset.original ?? { base64: asset.base64 ?? output.base64, mime: asset.mimeType ?? 'image/jpeg' };
  return { base64: output.base64, originalBase64: original.base64, originalMime: original.mime, name: `${(asset.fileName ?? 'icon').replace(/\.[^.]+$/, '')}.jpg` };
}
