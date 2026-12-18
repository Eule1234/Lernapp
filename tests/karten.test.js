const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { page, Element } = require('./element');
const tap = button => button.dispatchEvent(new Event('click'));

function setup(birthday) {
  const env = app(birthday);
  const { scope, load, location } = env;
  const nodes = page(scope,['main','.order .answers','.order-feedback','.order-check',
    '#order-title','#order-instruction','.odd-game','.answers','#odd-progress',
    '.progress .track','.odd-feedback','.sound','.order .sound']);
  const main = nodes.main;
  for (const node of Object.values(nodes)) node.closest = () => main;
  scope.foxMotion = {celebrate(){}, encourage(){}};
  location.assign = url => { location.href = url; };
  let next;
  scope.setTimeout = fn => { next = fn; return 1; };
  load('logik-level','startLogicRound');
  load('vorlesen','vorlesen');
  return { ...env, nodes, advance:()=>next() };
}

function odd(birthday) {
  const env = setup(birthday);
  const { nodes, load } = env;
  nodes['.odd-game'].querySelector = key => nodes[key];
  const answers = nodes['.answers'];
  answers.contains = () => false;
  load('spielmotive','spielmotive');
  const questions = load('passt-nicht','questions');
  return { ...env, answers, questions };
}

test('Was passt nicht dazu: jüngere Kinder sehen drei Bilder und einen Hinweis', () => {
  const { answers, nodes } = odd('2022-01-01');
  assert.equal(answers.children.length,3);
  assert.equal(nodes['.odd-feedback'].textContent,'Tipp: Tiere');
  assert.ok(answers.children.some(card=>card.value==='auto'));
  const older = odd('2017-01-01');
  assert.equal(older.answers.children.length,4);
  assert.equal(older.nodes['.odd-feedback'].textContent,'');
  assert.ok(older.answers.children.some(card=>card.value==='karotte'));
});

test('Was passt nicht dazu: pro Aufgabe zählt nur der erste Versuch', () => {
  const { answers, family, advance, questions, location } = odd();
  const wrong = answers.children.find(card=>card.value!=='auto');
  tap(wrong);
  tap(wrong);
  assert.equal(family.selected().logicGames.odd.lostHearts,1);
  advance();
  for (const q of questions) {
    const correct = answers.children.find(card=>card.value===q.odd);
    tap(correct);
    tap(correct);
    advance();
  }
  assert.equal(location.href,'passt-nicht-erfolg.html');
  assert.equal(family.selected().stars,8);
  assert.equal(Object.values(family.selected().practice)[0].errors,1);
});

function order() {
  const env = setup();
  const { scope, nodes, load } = env;
  scope.query = new URLSearchParams('von=logik');
  const group = nodes['.order .answers'];
  const cards = ['1','2','3','4'].map(order => ({
    cloneNode() {
      const card = new Element('button');
      card.textContent = order;
      card.dataset.order = order;
      return card;
    }
  }));
  scope.document.querySelectorAll = () => [{
    dataset:{orderTask:'test',title:'Reihenfolge'},content:{querySelectorAll:()=>cards}
  }];
  load('reihenfolge','orderRound');
  return { ...env, group, check:nodes['.order-check'] };
}

test('Reihenfolge: doppeltes Tippen derselben Karte hebt nur die Auswahl auf', () => {
  const { group, family } = order();
  const before = family.selected().logicGames.order;
  const card = group.children[0];
  tap(card);
  tap(card);
  assert.equal(card.attributes.get('aria-pressed'),'false');
  assert.deepEqual(family.selected().logicGames.order,before);
});

test('Reihenfolge: verschobene Karten werden gespeichert und richtige Reihenfolge belohnt', () => {
  const { group, family, check, advance, location } = order();
  for (let i=0; i<4; i++) {
    const item = group.children.find(card=>card.dataset.order===String(i+1));
    if (item===group.children[i]) continue;
    tap(item);
    tap(group.children[i]);
    assert.equal(family.selected().logicGames.order.state.positions,
      group.children.map(card=>card.dataset.order).join(''));
  }
  tap(check);
  assert.equal(family.selected().stars,10);
  assert.equal(family.selected().logicGames.order,undefined);
  advance();
  assert.equal(location.href,'reihenfolge-erfolg.html?aufgabe=test&von=logik');
});

test('Reihenfolge: nur falsch platzierte Karten werden markiert und ein Herz abgezogen', () => {
  const { group, family, check } = order();
  tap(check);
  tap(check);
  group.children.forEach((card,i) => {
    assert.equal(card.dataset.result,card.dataset.order===String(i+1)?'correct':'incorrect');
  });
  assert.equal(family.selected().logicGames.order.lostHearts,1);
  assert.equal(family.selected().logicGames.order.state.wrong.length,1);
});
