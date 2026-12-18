const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { page, Element } = require('./element');

function setup(tasks) {
  const { scope, family, id, load, location } = app();
  family.updateSelected(id,child => {
    child.stars = 13;
    child.practice = Object.fromEntries(tasks.map(t => [t.id,t]));
  });
  const nodes = page(scope,['.review','#practice-list','#practice-title','#practice-hint','#practice-pages']);
  const list = nodes['#practice-list'];
  const nav = nodes['#practice-pages'];
  nav.firstElementChild = new Element('button');
  nav.lastElementChild = new Element('button');
  nav.append(nav.firstElementChild,new Element('span'),nav.lastElementChild);
  const back = new Element('a');
  back.className = 'back';
  nodes['.review'].append(back);
  list.querySelectorAll = () => list.children.filter(el=>el.tagName==='BUTTON');
  list.closest = () => nodes['.review'];
  scope.Image = Element;
  scope.foxMotion = { celebrate(){}, encourage(){} };
  location.assign = url => { location.href = url; };
  let next;
  scope.setTimeout = fn => { next = fn; };
  load('spielmotive','spielmotive');
  const overview = load('ueben','overview');
  overview();
  return { list, nav, family, location, advance:()=>next(), hint:nodes['#practice-hint'] };
}

function math(id, errors) {
  return { id, title:'Aufgabe '+id, kind:'mathe', target:5, options:[4,5,6], errors, saved:id };
}

test('Rot vor Orange, neueste zuerst und maximal drei Übungskarten pro Seite', () => {
  const { list, nav } = setup([math(1,3),math(2,1),math(3,2),math(4,2)]);
  assert.equal(nav.hidden,false);
  assert.deepEqual(list.children.map(item=>item.dataset.status),['red','orange','orange']);
  assert.match(list.children[0].text,/Aufgabe 1/);
  assert.match(list.children[1].text,/Aufgabe 4/);
  nav.lastElementChild.onclick();
  assert.equal(list.children.length,1);
  assert.match(list.children[0].text,/Aufgabe 2/);
  assert.equal(nav.lastElementChild.disabled,true);
  nav.firstElementChild.onclick();
  assert.equal(nav.firstElementChild.disabled,true);
});

test('Fehlerfreies Wiederholen entfernt die Karte, ohne Punkte oder Level zu ändern', () => {
  const { list, family, advance, hint } = setup([math(1,3)]);
  list.children[0].onclick();
  list.children[1].onclick();
  advance();
  assert.equal(Object.keys(family.selected().practice).length,0);
  assert.match(hint.textContent,/Alles geschafft/);
  assert.equal(family.selected().stars,13);
  assert.equal(family.selected().learning,undefined);
});

test('Nach einer Korrektur bleibt die Übung orange statt rot', () => {
  const { list, family, advance } = setup([math(1,3)]);
  list.children[0].onclick();
  list.children[0].onclick();
  list.children[0].onclick();
  advance();
  list.children[1].onclick();
  advance();
  assert.equal(family.selected().practice[1].errors,1);
  assert.equal(list.children[0].dataset.status,'orange');
});

test('Die gewählte Reihenfolge-Aufgabe öffnet sich im Übungsmodus', () => {
  const { list, location } = setup([{id:'order',kind:'order',target:'a b',errors:2}]);
  list.children[0].onclick();
  assert.equal(location.href,'reihenfolge.html?von=logik&ueben=a%20b');
});

test('Lesekarte zeigt das passende Motiv und lässt sich gezielt lösen', () => {
  const { list, advance, family } = setup([{
    id:'lesen:tasse',kind:'lesen',target:'tasse',options:['auto','tasse','kuh'],errors:1
  }]);
  list.children[0].onclick();
  assert.equal(list.children[0].children[0].alt,'Tasse');
  const correct = list.children.find(button=>button.textContent==='Tasse');
  correct.onclick();
  advance();
  assert.equal(family.selected().practice['lesen:tasse'],undefined);
});
