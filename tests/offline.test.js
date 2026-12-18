const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function worker() {
  const origin = 'https://lernapp.example';
  const handlers = {};
  const store = new Map();
  const deleted = [];
  const cache = {
    put: async (path,response) => store.set(path,response),
    delete: async path => store.delete(path),
    match: async path => store.get(path)
  };
  const self = {
    registration:{scope:origin+'/'},
    clients:{ claim() { this.claimed = true; } },
    addEventListener: (name, fn) => { handlers[name] = fn; }
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['entdeckerland-alt','anderes-projekt',version],
    delete: async key => deleted.push(key)
  };
  const scope = vm.createContext({
    self, caches, URL, Response, location:{origin},
    fetch: async () => { throw new Error('Offline'); }
  });
  const filename = join(__dirname,'..','sw.js');
  vm.runInContext(readFileSync(filename,'utf8'),scope,{filename});
  const version = vm.runInContext('version',scope);
  function send(name, request) {
    let response;
    const save = promise => { response = promise; };
    handlers[name]({request, respondWith:save, waitUntil:save});
    return response;
  }
  function get(path, method='GET') {
    return send('fetch',{url:new URL(path,origin).href,mode:'navigate',method});
  }
  return { get, send, self, scope, store, deleted };
}

test('Offline-Liste verweist nur auf vorhandene Dateien', async () => {
  const { scope, send, store } = worker();
  scope.fetch = async file => {
    assert.ok(statSync(join(__dirname,'..',file)).isFile(),file);
    return new Response('OK',{headers:{'Cache-Control':file==='eltern.html'?'no-store':'public'}});
  };
  await send('install');
  assert.ok(store.has('index.html'));
  assert.equal(store.has('eltern.html'),false);
});

test('Aktivierung entfernt nur frühere Entdeckerland-Caches', async () => {
  const { send, deleted, self } = worker();
  await send('activate');
  assert.deepEqual(deleted,['entdeckerland-alt']);
  assert.equal(self.clients.claimed,true);
});

test('Offline-Navigation erkennt Startseite und Spielparameter', async () => {
  const { store, get } = worker();
  store.set('/index.html','Start');
  store.set('/mathe.html','Mathe');
  assert.equal(await get('/'),'Start');
  assert.equal(await get('/mathe?art=minus'),'Mathe');
  assert.equal(await get('/mathe.html?stufe=mittel'),'Mathe');
  assert.equal((await get('/lesen.html')).type,'error');
});

test('Nur lokale statische GET-Anfragen werden verarbeitet', () => {
  const { get } = worker();
  assert.equal(get('https://extern.example/index.html'),undefined);
  assert.equal(get('/index.html','POST'),undefined);
  assert.equal(get('/profil-daten'),undefined);
});

test('Erfolgreiches Laden aktualisiert Cache, Serverfehler behalten die letzte Kopie', async () => {
  const { scope, get } = worker();
  scope.fetch = async () => new Response('Neue Seite');
  assert.equal(await (await get('/lesen.html')).text(),'Neue Seite');
  scope.fetch = async () => new Response('Fehler',{status:503});
  assert.equal(await (await get('/lesen.html')).text(),'Neue Seite');
});

test('Antworten mit no-store bleiben auch nach früherem Cache-Eintrag ungespeichert', async () => {
  const { scope, store, get } = worker();
  store.set('/eltern.html','vorher');
  scope.fetch = async () => new Response('neu',{headers:{'Cache-Control':'private, no-store'}});
  assert.equal(await (await get('/eltern.html')).text(),'neu');
  assert.equal(store.has('/eltern.html'),false);
});

test('Umleitungen ersetzen keine lokal gespeicherte App-Seite', async () => {
  const { scope, store, get } = worker();
  store.set('/index.html','Start');
  scope.fetch = async () => ({redirected:true,ok:true});
  await get('/');
  assert.equal(store.get('/index.html'),'Start');
});
