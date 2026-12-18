const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');

function setup(mode, level) {
  const { load, scope, family, location } = app();
  location.search = '?art=' + mode + '&stufe=' + level;
  const buttons = Array.from({length:3}, () => new Element('button'));
  const quiz = new Element('main');
  const parts = page(scope, ['.track','#math-progress','#math-feedback','.math-fox-thinking',
    '.math-fox-cheering','#math-title','#math-sum','.answers','.math-actions','.math-replay',
    '.back','#math-stars','.sound']);
  parts['.answers'].querySelectorAll = () => buttons;
  parts['.math-actions'].querySelector = () => parts['.math-replay'];
  scope.document.querySelector = selector => ['main', '.math-task'].includes(selector) ? quiz : null;
  quiz.querySelector = key => parts[key] || Element.prototype.querySelector.call(quiz,key);
  let next;
  scope.setTimeout = callback => { next = callback; };
  const advance = () => { const callback = next; next = null; callback(); };
  let celebrations = 0;
  scope.foxMotion = {
    celebrate() {}, finishRound() { celebrations++; }, stop() {}, encourage() {}
  };
  parts['.answers'].closest = () => quiz;
  load('mathe-fortschritt','mathProgress');
  load('vorlesen','vorlesen');
  const api = load('mathe','({makeRound, startRound, current: () => round})');
  return { ...api, family, parts, buttons, advance, quiz, celebrations: () => celebrations };
}

for (const [level,min,limits] of [
  ['einfach',1,[5,6,7,8,10]], ['mittel',11,[12,14,16,18,20]], ['schwer',21,[25,35,50,75,100]]
]) {
  test('Mathe: ' + level + ' hält für alle fünf Level Rechenarten und Zahlenräume ein', () => {
    for (const mode of ['plus','minus','gemischt']) {
      const { makeRound } = setup(mode,level);
      for (const [index,max] of limits.entries()) {
        const questions = makeRound(index+1);
        assert.equal(questions.length,10);
        assert.equal(new Set(questions.map(q => q.expression)).size,10);
        const plus = questions.filter(q => q.operator==='+').length;
        assert.equal(plus, {plus:10,minus:0,gemischt:5}[mode]);
        for (const q of questions) {
          const [left,op,right] = q.expression.split(' ');
          assert.ok(['+','−'].includes(op));
          assert.equal(q.answer,op==='+' ? +left + +right : +left - +right);
          const upper = op==='+' ? q.answer : +left;
          assert.ok(upper>=min && upper<=max && q.answer>=0);
        }
      }
    }
  });
}

test('Mathe: Doppeltipp kostet nur ein Herz, nach Korrektur gibt es keinen Stern', () => {
  const { startRound, current, buttons, advance, quiz } = setup('plus','einfach');
  startRound();
  const answer = current().questions[0].answer;
  const wrong = buttons.find(b => +b.textContent!==answer);
  wrong.onclick();
  wrong.onclick();
  assert.equal(current().lostHearts,1);
  assert.equal(quiz.querySelector('.lives').textContent,'♥♥♡');
  advance();
  buttons.find(b => +b.textContent===answer).onclick();
  assert.equal(current().index,1);
  assert.equal(current().stars,0);
});

test('Mathe zeigt die passenden Bildzeichen mit Textalternative in Plus- und Minusaufgaben', () => {
  for (const [mode, filename] of [['plus', 'Plus'], ['minus', 'Minus']]) {
    const { startRound, current, parts } = setup(mode, 'einfach');
    startRound();
    const [left, , right] = current().questions[0].expression.split(' ');
    const [first, sign, last] = parts['#math-sum'].children;
    assert.equal(first.textContent.trim(), left);
    assert.equal(sign.src, `assets/03-Spielmotive/Entdeckerland_${filename}.png`);
    assert.equal(sign.alt, mode);
    assert.equal(last.textContent.trim(), right + ' = ?');
  }
});

test('Mathe: Abschlussanimation erst am Ende, erneute Runde ohne doppelte Gutschrift', () => {
  const { startRound, current, buttons, advance, celebrations, family, parts } = setup('gemischt','mittel');
  startRound();
  for (let i=0; i<10; i++) {
    assert.equal(new Set(buttons.map(b=>b.textContent)).size,3);
    const button = buttons.find(b=>+b.textContent===current().questions[i].answer);
    button.onclick();
    button.onclick();
    assert.equal(current().index,i+1);
    assert.equal(celebrations(),0);
    advance();
  }
  assert.equal(celebrations(),1);
  assert.equal(parts['#math-sum'].textContent,'+10 Sterne');
  parts['.math-replay'].onclick();
  assert.equal(current().index,0);
  assert.equal(family.selected().stars,10);
});
