import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'artifacts', 'navigation-review');
fs.mkdirSync(output, { recursive: true });
const build = spawnSync(process.execPath, [path.join(root, 'node_modules/expo/bin/cli'), 'export:embed', '--entry-file', '../scripts/fixtures/navigation.tsx', '--platform', 'web', '--dev', 'false', '--minify', 'true', '--bundle-output', path.join(output, 'bundle.js'), '--assets-dest', output], { cwd: path.join(root, 'mobile'), stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status ?? 1);
fs.writeFileSync(path.join(output, 'index.html'), '<!doctype html><html><head><title>Brief navigation verification</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0}#root{display:flex}</style></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
if (!process.argv.includes('--build-only')) {
  http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(output, relative);
    if (!file.startsWith(output + path.sep)) { response.writeHead(403); response.end(); return; }
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.ttf': 'font/ttf' };
    fs.readFile(file, (error, content) => { response.writeHead(error ? 404 : 200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }); response.end(error ? '' : content); });
  }).listen(8094, '127.0.0.1', () => console.log('Navigation fixture: http://localhost:8094/ (forced reduced motion: /?motion=reduce)'));
}
