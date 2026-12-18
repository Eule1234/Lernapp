const test = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./app');
const { page } = require('./element');

function setup(device = {}) {
  const { scope, window, load } = browser();
  const standalone = new EventTarget();
  const portrait = new EventTarget();
  scope.matchMedia = query => query.includes('orientation') ? portrait : standalone;
  scope.navigator = device;
  scope.sessionStorage = browser().localStorage;
  const ui = page(scope,['#install-app','#install-help','#install-now','#install-apple','#install-browser']);
  const dialog = ui['#install-help'];
  dialog.querySelector = selector => ui[selector];
  load('pwa','setupInstallation');
  const hint = scope.document.body.children[0];
  return { window, ui, dialog, hint, portrait, standalone, button:ui['#install-app'] };
}

test('Apple-Geräte zeigen die passende Installationshilfe', () => {
  for (const device of [{userAgent:'iPhone'},{platform:'MacIntel',maxTouchPoints:5}]) {
    const { button, dialog, ui } = setup(device);
    button.dispatchEvent(new Event('click'));
    assert.equal(dialog.open,true);
    assert.equal(ui['#install-apple'].hidden,false);
    assert.equal(ui['#install-browser'].hidden,true);
  }
});

test('Installationsangebot ist einmal nutzbar und verschwindet nach Installation', () => {
  const { window, button, dialog } = setup();
  let calls = 0;
  const prompt = Object.assign(new Event('beforeinstallprompt',{cancelable:true}), {
    prompt: async () => { calls++; }
  });
  window.dispatchEvent(prompt);
  assert.equal(prompt.defaultPrevented,true);
  button.dispatchEvent(new Event('click'));
  assert.equal(dialog.open,false);
  button.dispatchEvent(new Event('click'));
  assert.equal(calls,1);
  assert.equal(dialog.open,true);
  window.dispatchEvent(new Event('appinstalled'));
  assert.equal(dialog.open,false);
  assert.equal(button.hidden,true);
});

test('Ein abgelaufener Installationsdialog fällt auf die Anleitung zurück', async () => {
  const { window, button, dialog } = setup();
  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'),{
    prompt: async () => { throw new Error('expired'); }
  }));
  button.dispatchEvent(new Event('click'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(dialog.open,true);
});

test('Im App-Modus ist der Installationsknopf ausgeblendet', () => {
  const { standalone, button } = setup();
  standalone.matches = true;
  standalone.dispatchEvent(new Event('change'));
  assert.equal(button.hidden,true);
  assert.equal(setup({standalone:true}).button.hidden,true);
});

test('Drehhinweis bleibt bis zum nächsten Wechsel ins Hochformat geschlossen', () => {
  const { portrait, hint, window } = setup();
  function turn(value) {
    portrait.matches = value;
    portrait.dispatchEvent(new Event('change'));
  }
  turn(true);
  assert.equal(hint.open,true);
  hint.close();
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(hint.open,false);
  turn(false);
  turn(true);
  assert.equal(hint.open,true);
  turn(false);
  assert.equal(hint.open,false);
});
