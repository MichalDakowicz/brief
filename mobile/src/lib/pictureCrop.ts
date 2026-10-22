export type CropRect = { x: number; y: number; width: number; height: number };
export type CropCorner = 'nw' | 'ne' | 'sw' | 'se';
export const cropRatios = { free: null, square: 1, '4:3': 4 / 3, '3:2': 3 / 2, '16:9': 16 / 9 } as const;
export type CropRatio = keyof typeof cropRatios;
export type PixelCrop = { originX: number; originY: number; width: number; height: number };
export type PictureCrop = { rotation: number; ratio: CropRatio; region: PixelCrop };

export function cropFrame(region: PixelCrop, bounds: CropRect, image: { width: number; height: number }): CropRect {
  return { x: bounds.x + region.originX / image.width * bounds.width, y: bounds.y + region.originY / image.height * bounds.height, width: region.width / image.width * bounds.width, height: region.height / image.height * bounds.height };
}

export function cropCornerAt(rect: CropRect, point: { x: number; y: number }): CropCorner | undefined {
  const corners: [CropCorner, number, number][] = [['nw', rect.x, rect.y], ['ne', rect.x + rect.width, rect.y], ['sw', rect.x, rect.y + rect.height], ['se', rect.x + rect.width, rect.y + rect.height]];
  return corners.filter(([, x, y]) => Math.abs(point.x - x) <= 48 && Math.abs(point.y - y) <= 48)
    .sort((a, b) => Math.hypot(point.x - a[1], point.y - a[2]) - Math.hypot(point.x - b[1], point.y - b[2]))[0]?.[0];
}

export function fitPicture(width: number, height: number, size: number): CropRect {
  const scale = Math.min(size / width, size / height);
  return { x: (size - width * scale) / 2, y: (size - height * scale) / 2, width: width * scale, height: height * scale };
}

export function centeredCrop(bounds: CropRect, ratio: number | null): CropRect {
  if (ratio === null) return { ...bounds };
  const width = Math.min(bounds.width - Math.min(40, bounds.width * .15), (bounds.height - Math.min(60, bounds.height * .2)) * (ratio ?? bounds.width / bounds.height));
  const height = width / (ratio ?? bounds.width / bounds.height);
  return { x: bounds.x + (bounds.width - width) / 2, y: bounds.y + (bounds.height - height) / 2, width, height };
}

export function rotatedPicture(image: { width: number; height: number }, rotation: number) {
  return Math.abs(rotation % 180) === 90 ? { width: image.height, height: image.width } : { width: image.width, height: image.height };
}

export function moveCrop(rect: CropRect, bounds: CropRect, dx: number, dy: number): CropRect {
  return { ...rect, x: Math.max(bounds.x, Math.min(bounds.x + bounds.width - rect.width, rect.x + dx)), y: Math.max(bounds.y, Math.min(bounds.y + bounds.height - rect.height, rect.y + dy)) };
}

export function resizeCrop(rect: CropRect, bounds: CropRect, corner: CropCorner, dx: number, dy: number, ratio: number | null): CropRect {
  const west = corner.includes('w'); const north = corner.includes('n');
  const anchorX = west ? rect.x + rect.width : rect.x;
  const anchorY = north ? rect.y + rect.height : rect.y;
  const maxWidth = west ? anchorX - bounds.x : bounds.x + bounds.width - anchorX;
  const maxHeight = north ? anchorY - bounds.y : bounds.y + bounds.height - anchorY;
  const minWidth = Math.min(48, maxWidth, ratio ? maxHeight * ratio : maxWidth);
  let width = Math.max(minWidth, Math.min(maxWidth, rect.width + (west ? -dx : dx)));
  let height = Math.max(Math.min(48, maxHeight), Math.min(maxHeight, rect.height + (north ? -dy : dy)));
  if (ratio) {
    width = Math.max(minWidth, Math.min(maxWidth, maxHeight * ratio, Math.abs(dx) >= Math.abs(dy) ? width : height * ratio));
    height = width / ratio;
  }
  return { x: west ? anchorX - width : anchorX, y: north ? anchorY - height : anchorY, width, height };
}

export function cropPixels(rect: CropRect, bounds: CropRect, image: { width: number; height: number }) {
  const originX = Math.max(0, Math.round((rect.x - bounds.x) / bounds.width * image.width));
  const originY = Math.max(0, Math.round((rect.y - bounds.y) / bounds.height * image.height));
  return { originX, originY, width: Math.max(1, Math.min(image.width - originX, Math.round(rect.width / bounds.width * image.width))), height: Math.max(1, Math.min(image.height - originY, Math.round(rect.height / bounds.height * image.height))) };
}
