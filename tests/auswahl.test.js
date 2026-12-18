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
  const ui = page(scope,['.logic-menu']);
  ui['.logic-menu'].append(Object.assign(new Element('button'), { className:'sound' }));
  scope.document.querySelectorAll = () => [link];
  load('vorlesen','vorlesen');
  load('logik-auswahl','gameLinks');
  const click = () => link.dispatchEvent(Object.assign(new Event('click',{cancelable:true}),{button:0}));
  click();
  click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(visits,['passt-nicht.html']);
});

test('Logik-Auswahl liest beide Spiele vor und hebt die gerade genannte Karte hervor', () => {
  const { scope, window, load } = browser();
  const ui = page(scope,['.logic-menu']);
  const menu = ui['.logic-menu'];
  const sound = Object.assign(new Element('button'), { className:'sound' });
  const cards = ['Reihenfolge', 'Was passt nicht dazu?'].map(name => {
    const card = new Element('a');
    card.append(Object.assign(new Element('strong'), { textContent:name }));
    return card;
  });
  const question = { textContent:'Was möchtest du spielen?' };
  menu.querySelector = selector => selector === '.sound' ? sound : question;
  menu.querySelectorAll = () => cards;
  scope.document.querySelectorAll = () => cards;
  scope.family = { selected: () => ({ id:'kind' }) };
  window.matchMedia = () => ({ matches:false });
  let spoken;
  window.speechSynthesis = { speak: speech => { spoken = speech; }, cancel() {} };
  window.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  load('vorlesen','vorlesen');
  load('logik-auswahl','gameLinks');
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(sound.hidden, false);
  assert.equal(spoken.text, question.textContent);
  for (const card of cards) {
    spoken.onend();
    assert.equal(spoken.text, card.querySelector('strong').textContent);
    spoken.onstart();
    assert.deepEqual(cards.filter(item => item.hasAttribute('data-speaking')), [card]);
  }
  sound.dispatchEvent(new Event('click'));
  assert.ok(cards.every(card => !card.hasAttribute('data-speaking')));
});
