const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');

function setup(stage, step = 0, birthday) {
  const { scope, family, id, load, location } = app(birthday);
  const nodes = page(scope,['main','.sound','[role=status]','.daily-stars','.clipboard',
    'header p','header h1','h2','.progress b','.track','.answers, .food','.back',
    '.daily-score','.action','.wood p','p','#reward-text']);
  const board = nodes.main;
  const cards = nodes['.answers, .food'];
  nodes['.answers'] = cards;
  cards.querySelectorAll = () => cards.children;
  cards.closest = () => board;
  board.querySelector = key => nodes[key] || Element.prototype.querySelector.call(board,key);
  board.querySelectorAll = () => [];
  scope.query = new URLSearchParams();
  scope.Image = class extends Element {
    set src(value) { this.path = new URL(value,'https://example.org/').href; }
    get src() { return this.path; }
  };
  const illustration = load('alltagsbilder','illustration');
  const knowledge = load('wissen-runde','knowledge');
  let round = knowledge.start(id);
  for (let i=0; i<step; i++) round = knowledge.answer(id,round,round.tasks[i].target).round;
  let next;
  scope.setTimeout = fn => { next = fn; };
  scope.foxMotion = { celebrate(){}, encourage(){} };
  location.pathname = '/' + stage + '.html';
  load('vorlesen','vorlesen');
  const open = load('wissen','openPage');
  open();
  const active = () => family.selected().knowledge.active;
  const correct = () => cards.children.find(card=>card.value===active().tasks[active().index].target);
  return { nodes, cards, active, correct, location, illustration, advance:()=>next() };
}

test('Einkauf: Hinweise ersetzen auf hohem Level die Bilder, Einkauf wechselt zur Morgenroutine', () => {
  const { nodes, correct, advance, location } = setup('einkaufen',0,'2017-01-01');
  assert.ok(nodes['.clipboard'].children.every(row=>row.textContent==='?'));
  for (let i=0;i<3;i++) {
    correct().onclick();
    assert.equal(nodes['.clipboard'].children[i].className,'checked');
    advance();
  }
  assert.equal(location.href,'morgenroutine.html');
});

test('Morgenroutine: bei einem Doppeltipp nur ein Fehler, nach Korrektur kein Punkt', () => {
  const { nodes, cards, correct, advance, active } = setup('morgenroutine',3);
  const wrong = cards.children.find(button=>button!==correct());
  wrong.onclick();
  wrong.onclick();
  assert.equal(active().lostHearts,1);
  advance();
  correct().onclick();
  advance();
  assert.equal(nodes['.progress b'].textContent,'2 / 3');
  assert.equal(nodes['.daily-stars'].textContent,3);
});

test('Reihenfolge: nach Fortsetzen bleiben alte und neu gesetzte Karten gesperrt', () => {
  const { cards, correct, advance, active, location } = setup('reihenfolge',7);
  const old = cards.children.find(button=>button.value==='wake');
  assert.equal(old.disabled,true);
  const second = correct();
  second.onclick();
  advance();
  second.onclick();
  old.onclick();
  assert.equal(active().index,8);
  assert.equal(active().lostHearts,0);
  for (let i=8;i<10;i++) { correct().onclick(); advance(); }
  assert.equal(location.href,'belohnung.html');
});

test('Alltagsmenü verweist auf den richtigen Schritt der laufenden Runde', () => {
  const { nodes } = setup('alltag',5);
  assert.equal(nodes['.action'].href,'morgenroutine.html');
  assert.match(nodes['.wood p'].textContent,/6 von 10/);
});

test('Belohnungsseite zeigt die tatsächlich erreichten Sterne', () => {
  const { nodes } = setup('belohnung',10);
  assert.equal(nodes['#reward-text'].textContent,'+10 Sterne');
});

test('Fehlendes Bild der Zahnbürste wird genau einmal neu geladen', () => {
  const { illustration } = setup('einkaufen');
  const img = illustration('brush');
  assert.match(img.src,/zahnbuerste-und-zahnpasta\.png$/);
  img.onerror();
  assert.match(img.src,/\?retry=1$/);
  assert.equal(img.onerror,null);
  assert.equal(illustration('school').className,'art bag');
});
