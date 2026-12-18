const test = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./app');
const { page, Element } = require('./element');

test('Manuelle Mathe-Stufe und Rechenart bleiben im Spiellink erhalten', () => {
  for (const mode of ['plus','minus','gemischt']) {
    const { scope, load } = browser('?art='+mode);
    const ui = page(scope,['#math-menu-title','.back','#math-levels','#math-operations','.math-menu .sound']);
    const links = ['einfach','mittel','schwer'].map(level => {
      const link = new Element('a');
      link.dataset.level=level;
      return link;
    });
    ui['#math-levels'].querySelectorAll = () => links;
    load('vorlesen','vorlesen');
    load('mathe-auswahl','mathMode');
    assert.equal(ui['#math-operations'].hidden,true);
    for (const link of links) {
      assert.equal(link.href,'mathe.html?art='+mode+'&stufe='+link.dataset.level);
    }
  }
});

test('Logik: Wiederholen übergibt letzte Aufgabe und Rücksprungziel', () => {
  const { scope, load } = browser('?aufgabe=folge&von=logik');
  const ui = page(scope,['#order-replay','#order-exit']);
  load('reihenfolge-erfolg','replayQuery');
  assert.equal(ui['#order-replay'].href,'reihenfolge.html?vorher=folge&von=logik');
  assert.match(require('node:fs').readFileSync('reihenfolge-erfolg.html', 'utf8'),
    /href="logik-auswahl.html"[^>]*id="order-exit"/);
});

test('Logik-Auswahl verhindert doppelte Navigation während der Animation', async () => {
  const { scope, window, location, load } = browser();
  const link = new Element('a');
  link.href = 'passt-nicht.html';
  const visits = [];
  location.assign = href => visits.push(href);
  link.animate = () => ({finished:Promise.resolve()});
  window.matchMedia = () => ({matches:false});
  page(scope,[]);
  scope.document.querySelectorAll = () => [link];
  load('logik-auswahl','gameLinks');
  const click = () => link.dispatchEvent(Object.assign(new Event('click',{cancelable:true}),{button:0}));
  click();
  click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(visits,['passt-nicht.html']);
});
