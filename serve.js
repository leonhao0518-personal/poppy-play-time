import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const types = {
  txt: 'text/plain; charset=utf-8',
  mp3: 'audio/mpeg',
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  webp: 'image/webp',
  woff2: 'font/woff2',
};
createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (/^[a-zA-Z0-9._-]+$/.test(name) && Object.hasOwn(types, name.split('.').at(-1))) {
    try {
      const data = await readFile(new URL('./dist/' + name, import.meta.url));
      res.writeHead(200, {
        'Content-Type': types[name.split('.').at(-1)],
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      return res.end(data);
    } catch {}
  }
  res.writeHead(404);
  res.end();
}).listen(Number(process.env.PORT || 3000), '0.0.0.0');
