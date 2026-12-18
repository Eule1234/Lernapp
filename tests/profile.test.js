const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');

function portrait() {
  const art = new Element('span');
  art.className = 'art';
  art.append(new Element('img'));
  return art;
}

function profiles() {
  const env = app();
  const { scope, load } = env;
  const ui = page(scope,['#cards','#empty','#previous','#next','#child-card','.players h1','.players .sound']);
  ui['#empty'].append(new Element('p'),new Element('a'));
  ui['#child-card'].content = {
    cloneNode() {
      const card = new Element();
      card.append(portrait(),new Element('h2'),new Element('a'));
      return card;
    }
  };
  load('portraits','portraits');
  load('vorlesen','vorlesen');
  const render = load('profilauswahl','render');
  return { ...env, ui, render };
}

test('Profilauswahl zeigt zwei Kinder pro Seite und wählt das richtige Kind aus', () => {
  const { ui, family, render } = profiles();
  family.addChild('Tim','2020-04-21','owl');
  const mia = family.addChild('Mia','2021-01-01','fox');
  render();
  const cards = ui['#cards'];
  assert.equal(cards.children.length,2);
  ui['#next'].onclick();
  assert.equal(cards.children.length,1);
  assert.equal(cards.children[0].querySelector('h2').textContent,'Mia');
  cards.children[0].querySelector('a').onclick();
  assert.equal(family.selected().id,mia.id);
  ui['#previous'].onclick();
  assert.equal(cards.children.length,2);
});

test('Profilauswahl unterscheidet fehlendes Konto, fehlende Kinder und beschädigte Daten', () => {
  const { ui, localStorage, family, render } = profiles();
  const key = 'entdeckerland.familie';
  const account = family.read();
  account.children = [];
  localStorage.setItem(key,JSON.stringify(account));
  render();
  assert.match(ui['#empty'].text,/Kind hinzufügen/);
  localStorage.removeItem(key);
  render();
  assert.match(ui['#empty'].text,/Elternkonto erstellen/);
  localStorage.setItem(key,'{');
  render();
  assert.match(ui['#empty'].text,/Browserspeicher prüfen/);
  assert.equal(ui['#cards'].hidden,true);
});

test('Profil zeigt Sterne und Entdeckungen, sperrt Tiere und speichert den Wechsel', () => {
  const { scope, family, id, window, load } = app();
  const ui = page(scope,['#picture-heading','#star-pictures','#pictures','#choices','#picture-status','#total-stars','#count',
    '.track','#reward-hint','#change-picture','#save-picture']);
  ui['#change-picture span'] = portrait();
  const close = new Element('button');
  close.className = 'close';
  ui['#pictures'].append(close);
  const choices = ui['#choices'];
  choices.querySelector = () => choices.children.find(b=>b.attributes.get('aria-pressed')==='true');
  const badge = new Element();
  badge.dataset.subject = 'math';
  scope.document.querySelectorAll = () => [badge];
  scope.Image = class extends Element { constructor() { super('img'); } };
  family.updateSelected(id,child=>{ child.stars=1; child.discovered=['math']; });
  load('portraits','portraits');
  load('profil','renderProfile');
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(ui['#total-stars'].textContent,'1 Stern');
  assert.equal(ui['#count'].textContent,'1 von 4');
  assert.ok(badge.classes.has('earned'));
  ui['#change-picture'].onclick();
  const choice = key => choices.children.find(button=>button.value===key);
  assert.equal(choice('loewe').disabled,true);
  assert.equal(choice('kuh').disabled,false);
  choice('kuh').onclick();
  ui['#save-picture'].onclick();
  assert.equal(family.selected().avatar,'kuh');
  assert.match(ui['#reward-hint'].textContent,/Hase/);
  ui['#change-picture'].onclick();
  assert.equal(choice('hase').disabled,false);
  close.onclick();
  assert.equal(ui['#pictures'].open,false);
});

test('Zehn Sterntiere werden genau am Ziel frei und kosten keine Sterne', () => {
  const { family, id, load } = app();
  const portraits = load('portraits','portraits');
  const goals = [50,100,150,200,300,400,500,650,800,1000];
  assert.equal(portraits.starRewards.length,goals.length);
  for (const [index,goal] of goals.entries()) {
    const animal = portraits.starRewards[index];
    family.updateSelected(id, child => { child.stars = goal - 1; });
    assert.throws(() => portraits.choose(id,animal.id),/gesperrt/);
    family.updateSelected(id, child => { child.stars = goal; });
    portraits.choose(id,animal.id);
    assert.equal(family.selected().avatar,animal.id);
    assert.equal(family.selected().stars,goal);
    const picture = portrait();
    portraits.paint(picture,animal.id);
    assert.equal(picture.querySelector('img').src,'assets/sterntiere.webp');
    assert.equal(picture.style['--row']*5 + picture.style['--column'],index);
  }
  const second = family.addChild('Tim','2021-05-01','owl');
  family.select(second.id);
  assert.throws(() => portraits.choose(second.id,'katze'),/gesperrt/);
});
