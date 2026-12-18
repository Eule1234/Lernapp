const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { createHash } = require('node:crypto');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'
};

const headers = {
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self'", "style-src 'self'",
    "script-src-attr 'none'", "style-src-attr 'none'", "object-src 'none'",
    "base-uri 'none'", "form-action 'none'", "frame-src 'none'", "frame-ancestors 'none'"
  ].join('; '),
  'Strict-Transport-Security': 'max-age=31536000',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin'
};

// Nur öffentliche App-Dateien ausliefern. Anfragen greifen nie auf Dateipfade zu.
function publicFiles() {
  const files = new Map();
  function add(name) {
    const type = types[path.extname(name)];
    if (!type) return;
    const body = fs.readFileSync(path.join(__dirname, name));
    const image = type.startsWith('image/');
    const gzip = image ? null : gzipSync(body);
    const tag = 'W/"' + createHash('sha256').update(body).digest('hex') + '"';
    files.set('/' + name, { type, body, gzip, tag, image });
  }
  function directory(name) {
    for (const entry of fs.readdirSync(path.join(__dirname, name), {withFileTypes:true})) {
      const file = name + '/' + entry.name;
      if (entry.isDirectory()) directory(file);
      else if (entry.isFile()) add(file);
    }
  }
  for (const name of fs.readdirSync(__dirname)) {
    if (name.endsWith('.html') || name === 'sw.js' || name === 'app.webmanifest') add(name);
  }
  for (const dir of ['css', 'js', 'assets']) directory(dir);
  files.set('/', files.get('/index.html'));
  files.set('/favicon.ico', files.get('/assets/icon-192.png'));
  return files;
}

function createServer() {
  const files = publicFiles();
  return http.createServer((req, res) => {
    for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, {Allow:'GET, HEAD'}).end();
      return;
    }
    const route = req.url.split('?')[0];
    const file = files.get(route) || files.get(route + '.html');
    if (!file) return res.writeHead(404).end();
    res.setHeader('Content-Type', file.type);
    res.setHeader('Cache-Control', file.image ? 'public, max-age=604800' : 'no-cache');
    res.setHeader('ETag', file.tag);
    if (file.gzip) res.setHeader('Vary', 'Accept-Encoding');
    if (req.headers['if-none-match'] === file.tag) return res.writeHead(304).end();
    const gzip = file.gzip && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '');
    const contents = gzip ? file.gzip : file.body;
    if (gzip) res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Length', contents.length);
    res.end(req.method === 'HEAD' ? undefined : contents);
  });
}

if (require.main === module) {
  createServer().listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
module.exports = { createServer };
