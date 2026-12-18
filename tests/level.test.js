const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');

test('Der Geburtstag ändert das Grundniveau erst am richtigen Tag', () => {
  const { learning, family } = app();
  const child = { birthday: '2020-06-16' };
  assert.equal(learning.level(child, 'math'), 2);
  family.today = () => '2026-06-16';
  assert.equal(learning.level(child, 'math'), 3);
  assert.equal(learning.level({birthday:'2024-01-01'}, 'math'), 1);
  assert.equal(learning.level({birthday:'2014-01-01'}, 'math'), 5);
});

test('Geburtstag behält höhere Stufen und setzt eine alte Serie zurück', () => {
  const { learning, family } = app();
  const child = family.selected();
  child.learning = { math: { age: 5, level: 4, streak: 1 }, book: {age:5, level:1} };
  learning.finish(child, 'math', {stars:10});
  assert.equal(learning.level(child, 'math'), 4);
  assert.equal(learning.level(child, 'book'), 3);
});

for (const [name, rounds, expected] of [
  ['zwei starke Runden', [9,10], 4],
  ['zwei schwache Runden', [4,3], 2],
  ['dazwischen eine mittlere Runde', [9,8,10], 3],
  ['dazwischen fünf Sterne', [4,5,3], 3],
  ['wechselnde Leistungen', [10,4,9], 3],
  ['zwei verlorene Runden trotz vieler Sterne', ['lost','lost'], 2],
  ['verlorene Runden mit Unterbruch', ['lost',7,'lost'], 3],
  ['nach Aufstieg beginnt neue Serie', [9,9,9], 4],
  ['nach Abstieg beginnt neue Serie', ['lost','lost','lost'], 2]
]) {
  test('Fachlevel: ' + name, () => {
    const { learning, family } = app();
    const child = family.selected();
    for (const stars of rounds) {
      learning.finish(child, 'logic', stars === 'lost' ? {stars:9,lostHearts:3} : {stars});
    }
    assert.equal(learning.level(child, 'logic'), expected);
    assert.equal(learning.level(child, 'book'), 3);
  });
}

test('Runden einer alten Stufe beeinflussen das aktuelle Level nicht', () => {
  const { learning, family } = app();
  const child = family.selected();
  learning.finish(child, 'world', {skill:2, stars:10});
  assert.equal(child.learning, undefined);
});

test('Kein Aufstieg über fünf oder Abstieg unter eins', () => {
  const { learning } = app();
  for (const [birthday, stars, level] of [['2015-01-01',10,5],['2023-01-01',0,1]]) {
    const child = { birthday };
    for (let i=0; i<2; i++) learning.finish(child, 'math', {stars});
    assert.equal(learning.level(child, 'math'), level);
  }
});
