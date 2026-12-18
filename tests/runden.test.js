const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');

// Einheitlicher Zugriff auf die öffentlichen Rundenschnittstellen.
function game(name, birthday) {
  const env = app(birthday);
  const { load, id, family } = env;
  const config = {
    Lesen: ['leserunde','reading','book'],
    Wissen: ['wissen-runde','knowledge','world'],
    Mathe: ['mathe-fortschritt','mathProgress','math']
  };
  const [file, symbol, subject] = config[name];
  if (name === 'Lesen') load('spielmotive','spielmotive');
  const api = load(file, symbol);
  const make = () => Array.from({length:10}, (_,i) => ({
    expression: i + ' + 1 = ?', answer: i+1
  }));
  const start = () => name === 'Mathe' ? api.start(id,'plus','einfach',make) : api.start(id);
  const stats = () => name === 'Mathe' ? family.selected().math['plus-einfach'] : family.selected()[symbol];
  function answer(round, correct = true) {
    const task = (round.tasks || round.questions)[round.index];
    const target = task.key ?? task.target ?? task.answer;
    const options = task.options ?? [target-1,target,target+1];
    const choice = correct ? target : options.find(v => v !== target);
    return api.answer(id, round, choice, options);
  }
  return { ...env, api, subject, start, stats, answer };
}

for (const name of ['Lesen','Wissen','Mathe']) {
  test(name + ': nach Fehlversuch fortsetzen, ohne ein Herz zurückzubekommen', () => {
    const { start, answer, stats, family } = game(name);
    const first = answer(start()).round;
    const wrong = answer(first,false);
    assert.equal(wrong.correct,false);
    assert.equal(wrong.earned,false);
    assert.equal(wrong.round.index,1);
    const resumed = start();
    assert.deepEqual(resumed,wrong.round);
    assert.equal(resumed.lostHearts,1);
    assert.equal(answer(resumed).earned,false);
    assert.equal(stats().active.stars,1);
    assert.equal(Object.values(family.selected().practice)[0].errors,1);
  });

  test(name + ': zehn richtige Antworten geben einmalig zehn Sterne', () => {
    const { start, answer, family, stats } = game(name);
    let round = start();
    const firstId = round.id;
    for (let i=0; i<10; i++) {
      const previous = round;
      const result = answer(round);
      assert.equal(result.earned,true);
      round = result.round;
      assert.equal(round.stars,i+1);
      assert.throws(() => answer(previous), /fortgesetzt/);
    }
    assert.equal(stats().rounds,1);
    assert.equal(stats().last.total,10);
    assert.equal(stats().last.stars,10);
    assert.equal(stats().active,undefined);
    assert.equal(family.selected().stars,10);
    assert.notEqual(start().id,firstId);
    assert.equal(stats().active.index,0);
  });

  test(name + ': zwei perfekte Runden erhöhen den Schwierigkeitsgrad', () => {
    const { start, answer } = game(name);
    for (let n=0; n<2; n++) {
      let round = start();
      assert.equal(round.skill,3);
      for (let i=0; i<10; i++) round = answer(round).round;
    }
    assert.equal(start().skill,4);
  });

  test(name + ': dritter Fehler beendet die Runde, zwei verlorene Runden senken das Level', () => {
    const { start, answer, family, stats } = game(name);
    for (let n=0; n<2; n++) {
      let round = answer(start()).round;
      assert.equal(round.skill,3);
      for (let i=1; i<=3; i++) {
        const result = answer(round,false);
        assert.equal(result.lost,i===3);
        round = result.round;
        if (i<3) round = answer(round).round;
      }
      assert.equal(stats().active,undefined);
      assert.equal(stats().last.stars,1);
      assert.equal(stats().last.total,4);
      assert.equal(family.selected().stars,n+1);
      assert.ok(Object.values(family.selected().practice).some(t => t.errors===3));
    }
    assert.equal(start().skill,2);
  });

  test(name + ': Elternbericht enthält nur die Aufgaben mit Fehlversuchen', () => {
    const { start, answer, stats, api } = game(name);
    let round = start();
    const first = (round.questions || round.tasks)[0];
    round = answer(round,false).round;
    for (let i=0; i<10; i++) round = answer(round).round;
    const {last} = stats();
    assert.equal(last.stars,9);
    const mistakes = last.practice || last.mistakes;
    assert.equal(mistakes.length,1);
    if (name==='Lesen') assert.equal(mistakes[0],api.words[first.key]);
    if (name==='Mathe') {
      assert.equal(mistakes[0].solution,1);
      assert.equal(mistakes[0].choices[0],0);
    }
    if (name==='Wissen') {
      assert.equal(mistakes[0].target,first.target);
      assert.equal(mistakes[0].wrong.length,1);
    }
  });
}

test('Lesen: zehn verschiedene Wörter mit drei gültigen Antworten je Altersstufe', () => {
  for (const [index,max] of [5,6,7,8,10].entries()) {
    const { start, api } = game('Lesen',(2022-index)+'-01-01');
    const round = start();
    assert.equal(round.skill,index+1);
    assert.equal(new Set(round.questions.map(q=>q.key)).size,10);
    for (const q of round.questions) {
      assert.equal(new Set(q.options).size,3);
      assert.ok(q.options.includes(q.key));
      for (const key of q.options) assert.ok(api.words[key].length<=max);
    }
  }
});

test('Lesen: entfernte Motive werden im alten Spielstand ersetzt', () => {
  const { id, family, start, answer, api } = game('Lesen');
  const round = answer(start()).round;
  family.updateSelected(id,child => {
    const questions = child.reading.active.questions;
    questions[1] = {key:'entfernt', options:['entfernt','kuh','auto'], wrong:['auto']};
    questions[2].options[0] = 'entfernt';
  });
  const next = start();
  assert.equal(next.index,1);
  assert.equal(next.id,round.id);
  assert.equal(next.stars,1);
  assert.equal(next.questions[1].wrong.length,0);
  for (const q of next.questions) assert.ok(q.options.every(key => api.words[key]));
});

test('Lesen und Wissen: eine fremde Antwort kostet kein Herz', () => {
  for (const name of ['Lesen','Wissen']) {
    const { id, start, api } = game(name);
    const before = start();
    assert.throws(() => api.answer(id,before,'fremd'),/Ungültige|verfügbar/);
    assert.deepEqual(start(),before);
  }
});

test('Wissen: Einkauf und Morgenroutine werden mit höherem Level anspruchsvoller', () => {
  for (let skill=1; skill<=5; skill++) {
    const { start, api } = game('Wissen',(2023-skill)+'-01-01');
    const { tasks } = start();
    assert.equal(tasks.length,10);
    assert.equal(tasks[0].options.length,Math.min(4,skill+1));
    assert.equal(tasks[3].options.length,skill===1?2:3);
    assert.equal(tasks[0].prompt.startsWith('Einkauf '),skill<4);
    assert.equal(tasks[6].hint.startsWith('Jetzt:'),skill===1);
    for (const task of tasks) {
      assert.ok(task.options.includes(task.target));
      assert.ok(task.options.every(key=>api.labels[key]));
      assert.equal(task.options.length,new Set(task.options).size);
    }
  }
});

test('Wissen: bereits gelegte Karte kann nicht erneut gewählt werden', () => {
  const { id, api, start, answer } = game('Wissen');
  let round = start();
  for (let i=0; i<7; i++) round = answer(round).round;
  assert.throws(() => api.answer(id,round,round.tasks[6].target),/nicht verfügbar/);
  assert.deepEqual(start(),round);
});

test('Mathe: getrennte Spielstände für Rechenart und manuelle Schwierigkeit', () => {
  const { api, id, start, answer } = game('Mathe');
  const first = start();
  const next = answer(first,false).round;
  assert.throws(() => answer(first),/fortgesetzt/);
  for (const [mode,level] of [['minus','einfach'],['plus','mittel'],['plus','schwer']]) {
    const other = api.start(id,mode,level,skill => [{answer:skill}]);
    assert.equal(other.questions[0].answer,3);
    assert.equal(other.index,0);
    assert.notEqual(other.id,first.id);
  }
  assert.deepEqual(start(),next);
});
