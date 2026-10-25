export function sampleFiles() {
  return [
    { name: 'login-cut-off.png', type: 'image/png', sizeLabel: '412 kB', size: 412 * 1024 },
    { name: 'login-ok.png', type: 'image/png', sizeLabel: '388 kB', size: 388 * 1024 },
    { name: 'notes.md', type: 'text/markdown', sizeLabel: '2 kB', size: 2048 },
  ];
}
export async function samplePicture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 900;
  const context = canvas.getContext('2d'),
    gradient = context.createLinearGradient(0, 0, 1440, 900);
  gradient.addColorStop(0, '#1B2333');
  gradient.addColorStop(0.6, '#141922');
  gradient.addColorStop(1, '#1E1A2B');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1440, 900);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  return new File([blob], 'screenshot 14:02.png', { type: 'image/png' });
}
