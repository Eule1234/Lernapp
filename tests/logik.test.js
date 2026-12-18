const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');

function setup() {
  const env = app();
  return { ...env, start: env.load('logik-level', 'startLogicRound') };
}

test('Drei Herzen gelten über Aufgabengrenzen hinweg', () => {
  const { attempts } = app();
  const round = {};
  for (const correct of [false,true,false,true]) assert.equal(attempts.count(round,correct),false);
  assert.equal(round.lostHearts,2);
  assert.equal(attempts.count(round,false),true);
  assert.equal(round.lostHearts,3);
});

test('Übungskarten werden aktualisiert und nach fehlerfreier Lösung entfernt', () => {
  const { attempts } = app();
  const child = {};
  const task = {id:'lesen:kuh'};
  attempts.mark(child, task, 1);
  attempts.mark(child, task, 2);
  assert.equal(child.practice[task.id].errors,2);
  attempts.mark(child, {id:'mathe:1'},3);
  attempts.mark(child, task, 0);
  assert.deepEqual(Object.keys(child.practice),['mathe:1']);
});

test('Logik speichert Fehler für Eltern und markiert verlorene Aufgaben für Kinder', () => {
  const { attempts, family, id } = app();
  const task = {id:'odd:1',title:'Tiere',solution:'Auto'};
  attempts.logic(id,task,['Kuh'],false);
  assert.equal(family.selected().logicErrors[task.id].solution,'Auto');
  assert.equal(family.selected().practice,undefined);
  attempts.logic(id,task,['Kuh','Fisch'],true);
  assert.equal(family.selected().practice[task.id].errors,2);
  attempts.logic(id,task,['Kuh'],true,true);
  assert.equal(family.selected().practice[task.id].errors,3);
  attempts.logic(id,task,[],true);
  assert.equal(family.selected().practice[task.id],undefined);
});

test('Beide Logikspiele behalten getrennte Stände und schreiben Sterne nur einmal gut', () => {
  const { start, family } = setup();
  const odd = start('odd');
  odd.lostHearts = 2;
  odd.save({index:3});
  start('order').save({placed:['a']});
  const resumed = start('odd');
  assert.equal(resumed.state.index,3);
  assert.equal(resumed.lostHearts,2);
  assert.equal(resumed.finish(4,5),8);
  resumed.finish(5,5);
  resumed.save({index:4});
  assert.equal(family.selected().stars,8);
  assert.equal(family.selected().logicGames.odd,undefined);
  assert.equal(start('order').state.placed[0],'a');
});

test('Üben überschreibt weder Runde noch Level oder Sterne', () => {
  const { start, family } = setup();
  start('order').save({index:2});
  const before = family.selected();
  const practice = start('order',true);
  assert.equal(practice.state.index,undefined);
  practice.save({index:4});
  practice.finish(5,5);
  assert.deepEqual(family.selected(),before);
});

test('Veralteter Logik-Tab kann neueren Spielstand nicht überschreiben', () => {
  const { start, location } = setup();
  const old = start('odd');
  start('odd').save({index:3});
  assert.throws(() => old.save({index:1}),/fortgesetzt/);
  assert.equal(location.reloads,1);
  assert.equal(start('odd').state.index,3);
});

test('Ohne Auswahl geht es zur Profilauswahl', () => {
  const { start, location, localStorage } = setup();
  localStorage.removeItem('entdeckerland.auswahl');
  assert.equal(start('order'),undefined);
  assert.equal(location.href,'profilauswahl.html');
});

test('Zurücknavigation nach Profilwechsel lädt die Logikseite neu', () => {
  const { start, window, family, location } = setup();
  start('odd');
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(location.reloads,0);
  family.select(family.addChild('Tim','2021-01-01','owl').id);
  window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted:true}));
  assert.equal(location.reloads,1);
});
