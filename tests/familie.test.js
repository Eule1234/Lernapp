const test = require('node:test');
const assert = require('node:assert/strict');
const { app, browser } = require('./app');

test('Elternkonto prüft Benutzername und sechsstellige PIN einschliesslich führender Null', async () => {
  const { load } = browser();
  const family = load('family', 'family');
  assert.equal(await family.verify('Anna', '012345'), false);
  await family.create('Anna', '012345');
  assert.equal(await family.verify('Anna', '012345'), true);
  assert.equal(await family.verify('Anna', '1234'), false);
  assert.equal(await family.verify('Tim', '012345'), false);
  await assert.rejects(family.create('Tim', '567890'), /existiert/);
  const account = family.read();
  assert.equal(account.username, 'Anna');
  assert.ok(account.hash && account.salt);
  assert.notEqual(account.hash, '012345');
  assert.equal(account.pin, undefined);
});

test('Ungültige Anmeldungen hinterlassen kein Konto', async () => {
  const family = browser().load('family', 'family');
  for (const [name, pin] of [[' ', '1234'], ['A','123'], ['A','1234'], ['A','12345'], ['A','12a4']]) {
    await assert.rejects(family.create(name, pin), /Unvollständige/);
  }
  assert.equal(family.read(), null);
});

test('Leerer Name, falsches Datum und unbekanntes Startbild werden abgelehnt', () => {
  const { family } = app();
  for (const [name, date, avatar] of [
    [' ', '2020-01-01','fox'], ['A','2021-02-29','owl'], ['A','kein Datum','fox'],
    ['A','2999-01-01','fox'], ['A','2020-01-01','panda']
  ]) assert.throws(() => family.addChild(name,date,avatar), /Kinderprofil/);
  assert.equal(family.read().children.length, 1);
  assert.equal(family.addChild('Tim','2020-02-29','owl').birthday, '2020-02-29');
});

test('Gleichnamige Kinder haben getrennte Fortschritte und veraltete Zugriffe scheitern', () => {
  const { family, id } = app();
  family.updateSelected(id, child => { child.stars = 8; });
  const other = family.addChild('Anna','2020-06-15','fox');
  family.select(other.id);
  assert.throws(() => family.updateSelected(id, child => { child.stars++; }), /aktive Profil/);
  assert.throws(() => family.select('fremd'), /Unbekanntes/);
  assert.equal(family.selected().id, other.id);
  assert.equal(family.selected().stars, undefined);
  family.select(id);
  assert.equal(family.selected().stars, 8);
});

test('Speicherfehler und verwaiste Auswahl werden erkannt', () => {
  const { family, localStorage } = app();
  localStorage.setItem('entdeckerland.auswahl', 'gelöscht');
  assert.equal(family.selected(), undefined);
  assert.equal(localStorage.getItem('entdeckerland.auswahl'), null);
  localStorage.setItem('entdeckerland.familie', '{}');
  assert.throws(() => family.read(), /Kontodaten/);
});

test('Altes Sonnenbild wird zum freigeschalteten Hasen', () => {
  const { family, id } = app();
  family.updateSelected(id, child => { child.avatar = 'sonne'; });
  assert.equal(family.selected().avatar, 'hase');
  assert.equal(family.selected().chosePortrait, true);
});

test('Bildwechsel schaltet den Hasen frei und gesperrte Bilder bleiben gesperrt', () => {
  const { load, family, id } = app();
  const portraits = load('portraits', 'portraits');
  assert.throws(() => portraits.choose(id,'hase'), /gesperrt/);
  assert.throws(() => portraits.choose(id,'unbekannt'), /gesperrt/);
  assert.equal(family.selected().avatar,'fox');
  portraits.choose(id,'owl');
  assert.equal(portraits.choose(id,'hase').avatar,'hase');
});

test('Tierbilder zählen verschiedene Fächer und Aufgaben, keine Doppelbesuche', () => {
  const { load, family, id } = app();
  const portraits = load('portraits', 'portraits');
  const unlocked = name => portraits.available(family.selected(), name);
  for (const subject of ['math','math','fremd']) portraits.discover(id,subject);
  assert.equal(unlocked('kuh'), true);
  assert.equal(unlocked('clownfisch'), false);
  for (const subject of ['world','book','logic']) portraits.discover(id,subject);
  assert.equal(unlocked('elefant'), true);
  assert.throws(() => portraits.recordSolvedTask(id,' '), /fehlt/);
  for (const key of ['a','b','c','d',' a ']) portraits.recordSolvedTask(id,key);
  assert.equal(unlocked('baer'), true);
  assert.equal(unlocked('loewe'), false);
  portraits.recordSolvedTask(id,'e');
  assert.equal(unlocked('loewe'), true);
  assert.equal(family.selected().stars, undefined);
});

test('PIN-Pause überlebt Neuladen, verlängert sich und endet nach korrekter Anmeldung', async () => {
  const env = browser();
  const family = env.load('family','family');
  await family.create('Anna','012345');
  for (let i=0;i<5;i++) assert.equal(await family.verify('Anna','123456'),false);
  const reload = browser();
  reload.scope.localStorage = env.localStorage;
  const again = reload.load('family','family');
  let now = Date.now();
  reload.scope.Date = class extends Date { static now() { return now; } };
  assert.ok(again.waitSeconds()>0 && again.waitSeconds()<=30);
  assert.equal(await again.verify('Anna','012345'),false);
  now += 31000;
  assert.equal(await again.verify('Tim','012345'),false);
  assert.equal(again.waitSeconds(),60);
  now += 61000;
  assert.equal(await again.verify('Anna','012345'),true);
  assert.equal(again.waitSeconds(),0);
  assert.equal(await again.verify('Anna','000000'),false);
  assert.equal(again.waitSeconds(),0);
});

test('Bestehendes vierstelliges Elternkonto bleibt mit Profil und Sternen nutzbar', async () => {
  const { localStorage, load } = browser();
  const { pbkdf2Sync } = require('node:crypto');
  const salt = 'test-salt';
  const hash = pbkdf2Sync('0123',salt,600000,32,'sha256').toString('base64');
  localStorage.setItem('entdeckerland.familie', JSON.stringify({
    username:'Demo', salt, hash, children:[{id:'altes-profil',stars:42}]
  }));
  const family = load('family','family');
  assert.equal(await family.verify('Demo','0123'),true);
  assert.equal(family.read().children[0].stars,42);
});
