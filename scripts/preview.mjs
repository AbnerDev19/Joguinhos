import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.webmanifest': 'application/manifest+json',
  '.zip': 'application/zip',
};

const index = resolve(root, 'index.html');
await stat(index).catch(() => {
  throw new Error('Gere a versão web com npm run build:web antes de iniciar a prévia.');
});

createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const url = new URL(request.url ?? '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    const filename = resolve(root, '.' + pathname);
    if (filename !== resolve(root) && !filename.startsWith(resolve(root) + sep)) {
      response.writeHead(404).end();
      return;
    }
    const file = await stat(filename).catch(() => null);
    const fallback = !extname(pathname) && (pathname === '/' || request.headers.accept?.includes('text/html'));
    if (!file?.isFile() && !fallback) {
      response.writeHead(404).end();
      return;
    }
    const asset = file?.isFile() ? filename : index;
    response.setHeader('Content-Type', types[extname(asset)] ?? 'application/octet-stream');
    response.setHeader('Cache-Control', asset === index ? 'no-cache' : 'public, max-age=3600');
    if (extname(asset) === '.zip') response.setHeader('Content-Disposition', 'attachment; filename="projeto-caos.zip"');
    if (request.method === 'HEAD') response.end();
    else createReadStream(asset).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, host, () => process.stdout.write(`CAOS em http://${host}:${port}\n`));
