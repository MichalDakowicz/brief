import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  source = path.join(root, 'extension'),
  output = path.join(root, '.tmp', 'extension');
await fs.mkdir(path.join(output, 'fonts'), { recursive: true });
for (const name of await fs.readdir(source)) {
  if (name.endsWith('.md')) continue;
  await fs.copyFile(path.join(source, name), path.join(output, name));
}
await fs.copyFile(path.join(root, 'public', 'mark.svg'), path.join(output, 'mark.svg'));
for (const name of ['Geist-Regular.ttf', 'GeistMono-Regular.ttf'])
  await fs.copyFile(path.join(root, 'public', 'fonts', name), path.join(output, 'fonts', name));
if (process.env.BRIEF_WEB_ORIGIN) {
  const origin = new URL(process.env.BRIEF_WEB_ORIGIN);
  if (!['https:', 'http:'].includes(origin.protocol)) throw new Error('web origin must be http or https');
  await fs.writeFile(path.join(output, 'config.js'), 'export const appOrigin=' + JSON.stringify(origin.origin) + ';\n');
  const manifest = JSON.parse(await fs.readFile(path.join(output, 'manifest.json'), 'utf8'));
  const match = origin.origin + '/*';
  manifest.host_permissions = [match];
  manifest.content_scripts[0].matches = [match];
  await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2));
}
console.log('Unpacked Chrome/Edge extension: ' + output);
