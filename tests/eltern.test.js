const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');

function setup() {
  const env = app();
  const { scope, load } = env;
  const ui = page(scope, ['#access','#manage','#username','#step','#restart','#new-child',
    '#feedback','.pad','#logout','#children','#heading']);
  ui['#new-child'].reset = () => {};
  ui['#new-child'].elements = {birthday:{}, childName:new Element()};
  scope.document.querySelectorAll = () => Array.from({length:4},()=>new Element());
  load('wissen-runde','knowledge');
  const timers = new Map();
  scope.setTimeout = (fn, ms) => {
    const token = {fn, ms};
    timers.set(token, fn);
    return token;
  };
  scope.clearTimeout = token => timers.delete(token);
  const api = load('eltern','({lock,unlock,enter,renderChildren,readingReport,mathReport,knowledgeReport,logicReport})');
  return { ...env, ...api, ui, timers };
}

test('Elternansicht trennt aufklappbare Berichte und löscht sie beim Abmelden', () => {
  const { family, id, ui, renderChildren } = setup();
  family.updateSelected(id, child => {
    child.stars = 1;
    child.reading = { last:{stars:8,total:10,practice:['Auto','Kuh']} };
  });
  family.addChild('Tim','2021-06-01','owl');
  renderChildren();
  const [anna,tim] = ui['#children'].children.map(row=>row.children[0]);
  assert.equal(anna.tagName,'DETAILS');
  assert.equal(anna.open,false);
  assert.match(anna.text,/Anna · 15.06.2020/);
  assert.match(anna.text,/1 Stern insgesamt/);
  assert.match(anna.text,/8 von 10 direkt richtig/);
  assert.match(anna.text,/Noch üben: Auto, Kuh/);
  assert.doesNotMatch(tim.text,/Anna|Auto|Kuh/);
  assert.match(tim.text,/0 Sterne insgesamt/);
  ui['#logout'].onclick();
  assert.equal(ui['#children'].children.length,0);
  assert.equal(ui['#manage'].hidden,true);
});

test('Mathebericht unterscheidet laufende und abgeschlossene Runde mit Lösungsweg', () => {
  const { mathReport } = setup();
  const report = mathReport({math:{plus:{mode:'plus',level:'einfach',
    active:{index:1,revision:2,questions:[{},{}],mistakes:[]},
    last:{stars:9,total:10,mistakes:[{expression:'5 + 1 = ?',solution:6,choices:[4,5]}]}
  }}});
  assert.match(report.text,/Laufende Runde: 1 von 2/);
  assert.match(report.text,/Letzte Runde: 9 von 10/);
  assert.match(report.text,/5 \+ 1 = 6 · gewählt: 4, 5/);
});

test('Logikbericht zeigt neueste Fehler zuerst und nennt jede Auswahl einmal', () => {
  const { logicReport } = setup();
  const report = logicReport({logicErrors:{
    a:{title:'Erste',solution:'Auto',wrong:['Kuh','Kuh'],saved:2},
    b:{title:'Zweite',solution:'Ball',wrong:['Tasse'],saved:3}
  }});
  assert.match(report.text,/Zweite.*Erste/);
  assert.match(report.text,/Richtig: Auto · gewählt: Kuh/);
  assert.doesNotMatch(report.text,/Kuh \/ Kuh/);
});

test('Wissensbericht übersetzt interne Schlüssel und zeigt keine richtigen Aufgaben als Fehler', () => {
  const { knowledgeReport } = setup();
  const task = {prompt:'Einkauf',target:'apple',wrong:['milk','milk']};
  const report = knowledgeReport({knowledge:{
    active:{index:1,tasks:[{prompt:'Richtig gelöst',wrong:[]},task]},
    last:{stars:9,total:10,mistakes:[task]}
  }});
  assert.match(report.text,/Laufende Runde: 1 von 2/);
  assert.match(report.text,/Richtig: Apfel · gewählt: Milch/);
  assert.doesNotMatch(report.text,/Milch, Milch|Richtig gelöst/);
});

test('Eine verspätete PIN-Prüfung öffnet nach Abmeldung keine Kinderdaten', async () => {
  const { family, ui, unlock, lock } = setup();
  let resolve;
  family.verify = () => new Promise(done => { resolve = done; });
  const pending = unlock();
  lock();
  resolve(true);
  await pending;
  assert.equal(ui['#manage'].hidden,true);
  assert.equal(ui['#children'].children.length,0);
});

test('Falsche PIN sperrt die Berichte, richtige PIN gibt sie frei', async () => {
  const { family, ui, unlock } = setup();
  family.verify = async () => false;
  await unlock();
  assert.equal(ui['#manage'].hidden,true);
  assert.match(ui['#step'].textContent,/falsch/);
  family.verify = async () => true;
  await unlock();
  assert.equal(ui['#manage'].hidden,false);
  assert.match(ui['#children'].text,/Anna/);
});

test('Beim Verbergen der Elternseite verschwinden alle Berichte und die PIN wird erneut verlangt', async () => {
  const { scope, ui, family, unlock, timers } = setup();
  family.verify = async () => true;
  await unlock();
  assert.match(ui['#children'].text,/Anna/);
  scope.document.hidden = true;
  scope.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(ui['#children'].children.length,0);
  assert.equal(ui['#manage'].hidden,true);
  assert.equal(ui['#access'].hidden,false);
  assert.equal(timers.size,0);
});

test('Aktivität erneuert die Frist, nach fünf Minuten Inaktivität sperrt die Elternseite', async () => {
  const { scope, ui, family, unlock, timers } = setup();
  family.verify = async () => true;
  await unlock();
  const [before] = timers.keys();
  scope.document.dispatchEvent(new Event('pointerdown'));
  assert.equal(timers.has(before),false);
  assert.equal(timers.size,1);
  const [after] = timers.keys();
  assert.equal(after.ms,300000);
  after.fn();
  assert.equal(ui['#manage'].hidden,true);
  assert.equal(ui['#children'].children.length,0);
  assert.equal(timers.size,0);
});

test('Ein Kontowechsel in einem anderen Tab schliesst die Berichte', async () => {
  const { window, family, unlock, ui } = setup();
  family.verify = async () => true;
  await unlock();
  const changed = data => window.dispatchEvent(Object.assign(new Event('storage'), {
    key:'entdeckerland.familie',oldValue:JSON.stringify(family.read()),newValue:JSON.stringify(data)
  }));
  changed({...family.read(), children:[]});
  assert.equal(ui['#manage'].hidden,false);
  changed(null);
  assert.equal(ui['#manage'].hidden,true);
  assert.equal(ui['#children'].children.length,0);
});

test('Frühe Eingaben bleiben beim Laden erhalten, beim Zurückblättern wird gesperrt', () => {
  const { ui, window } = setup();
  ui['#username'].value = 'Frühe Eingabe';
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(ui['#username'].value,'Frühe Eingabe');
  window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted:true}));
  assert.equal(ui['#username'].value,'');
  assert.equal(ui['#manage'].hidden,true);
});
