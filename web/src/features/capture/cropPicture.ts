import type { CropBox } from '../../data/pictureCrop';

export async function cropPicture(source: HTMLCanvasElement, file: File, box: CropBox): Promise<File> {
  const output = document.createElement('canvas');
  output.width = Math.max(1, Math.round(source.width * box.width));
  output.height = Math.max(1, Math.round(source.height * box.height));
  const context = output.getContext('2d');
  if (!context) throw new Error('the picture could not be cropped');
  context.drawImage(
    source,
    source.width * box.x,
    source.height * box.y,
    source.width * box.width,
    source.height * box.height,
    0,
    0,
    output.width,
    output.height,
  );
  const blob = await new Promise<Blob>((resolve, reject) => {
    output.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('the picture could not be cropped'))),
      'image/png',
    );
  });
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' });
}
