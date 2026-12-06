const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const files = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const pathname = (req.url || '/').split('?')[0];
  const name = pathname === '/' ? '/index.html' : pathname;
  const type = files[path.extname(name)];
  const allowed = name === '/index.html'
    || /^\/(?:assets|js|css)\/(?:[\w-]+\/)*[\w.-]+$/.test(name);
  if (!type || !allowed) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(__dirname, name), (error, data) => {
    if (error) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.listen(8000, '127.0.0.1', () => console.log('http://127.0.0.1:8000'));
