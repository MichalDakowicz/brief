import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capture = process.argv.includes('--capture-recovery');
const folder = process.argv.includes('--folders');
const projects = process.argv.includes('--projects');
const launch = process.argv.includes('--launch');
const visualParity = process.argv.includes('--visual-parity');
const entry = visualParity ? 'visualParity' : launch ? 'launch' : projects ? 'projects' : folder ? 'folders' : capture ? 'capture-recovery' : 'navigation';
const port = visualParity ? 8102 : launch ? 8099 : projects ? 8098 : folder ? 8097 : capture ? 8096 : 8094;
const output = path.join(root, 'artifacts', `${entry}-review`);
fs.mkdirSync(output, { recursive: true });
const build = spawnSync(process.execPath, [path.join(root, 'node_modules/expo/bin/cli'), 'export:embed', '--entry-file', `../scripts/fixtures/${entry}.tsx`, '--platform', 'web', '--dev', 'false', '--minify', 'true', '--bundle-output', path.join(output, 'bundle.js'), '--assets-dest', output], { cwd: path.join(root, 'mobile'), stdio: 'inherit' });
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
  }).listen(port, '127.0.0.1', () => console.log(`${entry} fixture: http://localhost:${port}/`));
}
