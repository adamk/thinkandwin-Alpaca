/** Local, credential-free web preview; no broker proxy and no trade endpoints. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const types = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8'};
const pages = new Map([
  ['/','ui/index.html'], ['/ui/main.js','ui/main.js'], ['/ui/style.css','ui/style.css'],
  ['/src/market.mjs','src/market.mjs'], ['/src/workbench.mjs','src/workbench.mjs'],
  ['/src/paper.mjs','src/paper.mjs'],
  ['/examples/demo.json','examples/demo.json'],
]);
export function createPreviewServer() {
  return http.createServer(async (req,res)=>{
    const host = req.headers.host || '';
    if (!/^((localhost|127\.0\.0\.1)(:\d{1,5})?)$/.test(host)) {res.writeHead(403).end('Forbidden');return;}
    if (req.method !== 'GET') {res.writeHead(405).end('Read-only preview');return;}
    const file = pages.get(new URL(req.url,'http://localhost').pathname);
    if (!file) {res.writeHead(404).end('Not found');return;}
    try {
      const body = await readFile(resolve(root,file));
      res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]||'text/plain',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'", 'Referrer-Policy':'no-referrer'});
      res.end(body);
    } catch {res.writeHead(500).end('Preview unavailable');}
  });
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  createPreviewServer().listen(0,'127.0.0.1',function () {
    console.log(`thinkandwin-Alpaca local Paper preview: http://127.0.0.1:${this.address().port}/`);
  });
}
