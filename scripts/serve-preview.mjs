import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.env.PREVIEW_ROOT ?? 'mobile/dist');
const types = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.ttf':'font/ttf', '.png':'image/png', '.svg':'image/svg+xml', '.json':'application/json' };
http.createServer(async (request, response) => {
  const file = path.resolve(root, `.${decodeURIComponent(new URL(request.url,'http://localhost').pathname)}`);
  if (!file.startsWith(root + path.sep) && file !== root) { response.writeHead(403); response.end(); return; }
  let target = file === root ? path.join(root,'index.html') : file;
  try { await fs.access(target); } catch { target = path.join(root,'index.html'); }
  try { response.setHeader('Content-Type', types[path.extname(target)] ?? 'application/octet-stream'); response.end(await fs.readFile(target)); }
  catch { response.writeHead(404); response.end('not found'); }
}).listen(Number(process.env.PORT ?? 8092),'127.0.0.1', () => console.log(`brief production preview: http://localhost:${process.env.PORT ?? 8092}`));
