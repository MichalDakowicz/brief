export type CropBox = { x: number; y: number; width: number; height: number };
export const cropRatios = ['free', 'square', '4:3', '3:2', '16:9'] as const;
export type PictureCrop = {
  box: CropBox;
  rotation: number;
  ratio: (typeof cropRatios)[number];
};
export const fullCrop: CropBox = { x: 0, y: 0, width: 1, height: 1 };

// Coordinates describe the rotated original, independent of preview dimensions.
export function readPictureCrop(value: unknown): PictureCrop | undefined {
  if (!value || typeof value !== 'object') return;
  const crop = value as PictureCrop,
    box = crop.box;
  if (!box || ![box.x, box.y, box.width, box.height].every(Number.isFinite)) return;
  if (
    box.x < 0 ||
    box.y < 0 ||
    box.width <= 0 ||
    box.height <= 0 ||
    box.x + box.width > 1 + 1e-9 ||
    box.y + box.height > 1 + 1e-9
  )
    return;
  if (![0, 90, 180, 270].includes(crop.rotation) || !cropRatios.includes(crop.ratio)) return;
  return { box: { ...box }, rotation: crop.rotation, ratio: crop.ratio };
}
