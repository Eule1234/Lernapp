const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./app');
const { Element, page } = require('./element');
const settle = () => new Promise(resolve=>setImmediate(resolve));

function setup(decode = async () => {}) {
  const { scope, load, family, window } = app();
  const ui = page(scope,['.read-task','.answers','.picture-frame','#hint','#reading-result',
    '.sound','.progress b','.track','#score','h1','#first-try','#reward','#again','main']);
  for (const key of ['.read-task','#reading-result']) ui[key].querySelector = sel => ui[sel];
  const answers = ui['.answers'];
  answers.closest = () => ui.main;
  scope.Image = class extends Element { decode() { return decode(); } };
  let next;
  scope.setTimeout = fn => { next = fn; };
  const events = [];
  scope.foxMotion = {
    encourage(){ events.push('retry'); }, celebrate(){ events.push('correct'); },
    finishRound(){ events.push('finish'); }, stop(){ events.push('stop'); }
  };
  load('spielmotive','spielmotive');
  load('leserunde','reading');
  load('vorlesen','vorlesen');
  const begin = load('lesen','begin');
  begin();
  const correct = () => answers.children.find(b=>b.textContent===ui['.picture-frame'].children[0].alt);
  return { ui, window, answers, family, events, correct, advance:()=>next() };
}

test('Fehlendes Bild sperrt Antworten bis zum erfolgreichen erneuten Laden', async () => {
  let first = true;
  const { ui, answers, correct } = setup(async () => {
    if (first) { first=false; throw new Error('offline'); }
  });
  await settle();
  const frame = ui['.picture-frame'];
  assert.equal(answers.children.length,0);
  assert.equal(frame.children[0].textContent,'Bild neu laden');
  frame.children[0].onclick();
  await settle();
  assert.match(frame.children[0].src,/retry=/);
  assert.equal(answers.children.length,3);
  assert.ok(correct());
});

test('Verspätete Bildantwort nach Verlassen der Leseseite wird ignoriert', async () => {
  let done;
  const { window, answers } = setup(()=>new Promise(resolve=>{ done=resolve; }));
  window.dispatchEvent(new Event('pagehide'));
  done();
  await settle();
  assert.equal(answers.children.length,0);
});

test('Lesen: Fehleranimation, neun Sterne und eigener Jubel auf der Ergebnisansicht', async () => {
  const { ui, answers, advance, correct, family, events } = setup();
  await settle();
  assert.equal(ui['.progress b'].textContent, '0 / 10');
  assert.equal(ui['.track'].style['--value'], '0%');
  answers.children.find(b=>b!==correct()).onclick();
  assert.deepEqual(events,['retry']);
  assert.equal(ui['.progress b'].textContent, '0 / 10');
  advance();
  for (let i=0; i<10; i++) {
    correct().onclick();
    assert.equal(events.at(-1),'correct');
    assert.equal(ui['.progress b'].textContent, `${i + 1} / 10`);
    assert.equal(ui['.track'].style['--value'], `${(i + 1) * 10}%`);
    advance();
    await settle();
  }
  assert.equal(events.at(-1),'finish');
  assert.equal(ui['#reading-result'].hidden,false);
  assert.equal(ui['#reward'].textContent,'+9 Sterne');
  ui['#again'].onclick();
  await settle();
  assert.equal(events.at(-1),'stop');
  assert.equal(ui['#reading-result'].hidden,true);
  assert.equal(ui['.track'].style['--value'], '0%');
  assert.equal(family.selected().stars,9);
});
