const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('../server');

async function start(t) {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return (path, options) => fetch('http://127.0.0.1:' + server.address().port + path, options);
}

test('Die Startseite liefert Schutzheader, komprimiertes HTML und einen ETag', async t => {
  const get = await start(t);
  const response = await get('/');
  assert.equal(response.status,200);
  const headers = response.headers;
  assert.match(headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.doesNotMatch(headers.get('content-security-policy'), /unsafe-inline/);
  assert.equal(headers.get('x-frame-options'),'DENY');
  assert.equal(headers.get('x-content-type-options'),'nosniff');
  assert.equal(headers.get('referrer-policy'),'no-referrer');
  assert.match(headers.get('permissions-policy'), /microphone=\(\)/);
  assert.match(headers.get('strict-transport-security'), /max-age=/);
  assert.equal(headers.get('content-encoding'),'gzip');
  assert.match(await response.text(), /Entdeckerland/);
  const cached = await get('/index.html',{headers:{'If-None-Match':headers.get('etag')}});
  assert.equal(cached.status,304);
});

test('Web-App liefert nur öffentliche Ressourcen und unterstützt Spielparameter', async t => {
  const get = await start(t);
  assert.equal((await get('/tests/app.js')).status,404);
  assert.equal((await get('/server.js')).status,404);
  assert.equal((await get('/index.html',{method:'POST'})).status,405);
  assert.equal((await get('/mathe?art=plus')).status,200);
  assert.equal((await get('/assets/sterntiere.webp')).headers.get('content-type'),'image/webp');
  const icon = await get('/favicon.ico',{method:'HEAD'});
  assert.equal(icon.status,200);
  assert.equal(icon.headers.get('content-type'),'image/png');
  assert.equal(await icon.text(),'');
  assert.equal((await get('/sw.js')).headers.get('cache-control'),'no-cache');
});
