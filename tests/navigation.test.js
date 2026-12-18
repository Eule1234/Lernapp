const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');

function link(game, mode, level) {
  const item = new Element('a');
  item.href = 'https://lernapp.example/' + (mode ? '?art='+mode : '');
  item.dataset = {game,level};
  return item;
}

test('Weiter erscheint nur für laufende Spiele des gewählten Kindes', () => {
  const { scope, family, id, window, load } = app();
  family.updateSelected(id,child => {
    child.logicGames = {odd:{state:{}}};
    child.math = {plus:{active:{},mode:'plus',level:'mittel'}};
    child.reading = {active:{}};
  });
  page(scope,[]);
  const links = ['book','world','math','logic','order','odd'].map(game=>link(game));
  links.push(link('math','plus','mittel'),link('math','minus'),link('math','plus','einfach'));
  scope.document.querySelectorAll = () => links;
  load('weitermachen','undefined');
  const show = () => window.dispatchEvent(new Event('pageshow'));
  show();
  show();
  assert.deepEqual(links.map(item=>item.children.length),[1,0,1,1,0,1,1,0,0]);
  family.select(family.addChild('Tim','2022-01-01','owl').id);
  show();
  assert.ok(links.every(item=>item.children.length===0));
});

test('Navigation akzeptiert nur vorgegebene Rücksprungziele', () => {
  for (const [source,target] of [['start','index.html'],['profil','profil.html'],
    ['spielprofil','profil.html?von=spiele'],['https://extern.example','original']]) {
    const { scope, location, load } = app();
    const ui = page(scope,['.back','.pin']);
    ui['.back'].href = 'original';
    location.search = '?von=' + source;
    load('navigation','configureBackLinks');
    assert.equal(ui['.back'].href,target);
  }
});

test('Spielauswahl aktualisiert Namen, Übungszahl und Fachlevel', () => {
  const { family, id, scope, window, load } = app();
  const ui = page(scope,['.home, .profile, .menu','.menu','.profile, .menu','.practice-link']);
  const label = new Element();
  const item = link('book');
  const badge = new Element();
  badge.className = 'game-level';
  item.append(badge);
  item.classList.contains = key => key==='book';
  scope.document.querySelectorAll = key => key==='.subjects a' ? [item] : [label];
  load('portraits','portraits');
  load('navigation','configureBackLinks');
  family.updateSelected(id,child => { child.practice = {a:{},b:{}}; });
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(label.textContent,'Anna');
  assert.equal(ui['.practice-link'].textContent,'↻ Üben (2)');
  assert.equal(badge.textContent,'Level 3');
  item.onclick();
  assert.equal(family.selected().discovered[0],'book');
  family.select(family.addChild('Tim','2022-01-01','owl').id);
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(label.textContent,'Tim');
  assert.equal(ui['.practice-link'].textContent,'↻ Üben');
  assert.equal(badge.textContent,'Level 1');
});
