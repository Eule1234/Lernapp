const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

// Die Browser-Skripte teilen globale Bindungen wie auf der Webseite.
// Jeder Test hat seinen eigenen Speicher, seine eigene Uhr und eigene Ereignisse.
function browser(search = '') {
  const data = new Map();
  const localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
  const location = {
    search, reloads: 0,
    reload() { this.reloads++; },
    replace(url) { this.href = url; }
  };
  const window = new EventTarget();
  const scope = vm.createContext({
    crypto: webcrypto, btoa, TextEncoder, URLSearchParams, URL, localStorage,
    location, window, setTimeout, clearTimeout
  });
  function load(file, expression) {
    const filename = join(__dirname, '..', 'js', file + '.js');
    vm.runInContext(readFileSync(filename, 'utf8'), scope, { filename });
    return vm.runInContext(expression, scope);
  }
  return { scope, load, localStorage, window, location };
}

function app(birthday = '2020-06-15') {
  const env = browser();
  const { load, localStorage } = env;
  const family = load('family', 'family');
  family.today = () => '2026-06-15';
  localStorage.setItem('entdeckerland.familie', JSON.stringify({
    username: 'Demo', hash: 'test', salt: 'test', children: []
  }));
  const { id } = family.addChild('Anna', birthday, 'fox');
  family.select(id);
  const learning = load('lernlevel', 'learning');
  const attempts = load('versuche', 'attempts');
  return { ...env, family, id, learning, attempts };
}

module.exports = { browser, app };
