const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { app } = require('./app');
const { Element, page } = require('./element');

function tracing(mode) {
  const { scope, load, window, family, location } = app();
  location.search = '?stufe=' + mode;
  const ui = page(scope, ['#trace-board', '.trace-game', '.trace-result', '#trace-level',
    '#trace-progress', '.trace-progress .track', '#trace-question', '#trace-status',
    '#trace-thinking', '#trace-cheering', '#trace-actions', '#trace-help', '#trace-reset', '#trace-submit', '#trace-again']);
  const board = ui['#trace-board'];
  board.width = board.height = 240;
  board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 240, height: 240 });
  board.setPointerCapture = () => {};
  let guides;
  board.getContext = () => ({
    beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, stroke() {},
    clearRect() { guides = { dotted: false, marker: false }; },
    setLineDash(pattern) { if (pattern.length) guides.dotted = true; },
    fill() { if (this.fillStyle === '#81442b') guides.marker = true; }
  });
  ui['.trace-game'].append(Object.assign(new Element('button'), { className: 'sound' }));
  ui['.trace-result'].append(Object.assign(new Element('button'), { className: 'sound' }), new Element('h1'));
  ui['.trace-result'].hidden = true;
  let advance;
  scope.setTimeout = callback => { advance = callback; };
  scope.foxMotion = { stop() {}, finishRound() {} };
  load('vorlesen', 'vorlesen');
  const positionStrokes = load('buchstaben', 'positionStrokes');
  window.dispatchEvent(new Event('pageshow'));

  function send(type, [x, y]) {
    sendPoint(type, { x: 40 + 20 * x, y: 36 + 21 * y });
  }

  function sendPoint(type, { x, y }) {
    board.dispatchEvent(Object.assign(new Event(type), {
      pointerId: 1, button: 0, clientX: x, clientY: y
    }));
  }

  function trace(glyph) {
    for (const [first, ...points] of positionStrokes(glyph)) {
      sendPoint('pointerdown', first);
      for (const point of points) sendPoint('pointermove', point);
      sendPoint('pointerup', points.at(-1) || first);
    }
  }

  const read = expression => vm.runInContext(expression, scope);
  const click = selector => ui[selector].dispatchEvent(new Event('click'));
  return { family, ui, trace, send, read, click, guides: () => guides, advance: () => advance() };
}

test('Kleinbuchstaben liegen samt Punkten und Unterlängen mittig auf der Sandfläche', () => {
  for (const mode of ['einfach', 'schwer']) {
    const game = tracing(mode);
    for (const letter of game.read('Object.keys(lowercaseStrokes)')) {
      game.read(`letters[0] = '${letter}'; showTask()`);
      const points = game.read('strokes.flat()');
      for (const axis of ['x', 'y']) {
        const values = points.map(point => point[axis]);
        assert.ok(Math.abs((Math.min(...values) + Math.max(...values)) / 2 - 120) < .001,
          `${mode}, ${letter}, ${axis}`);
      }
      game.trace(letter);
      if (mode === 'schwer') game.click('#trace-submit');
      assert.equal(game.read('submitted'), true, `${mode}, ${letter}`);
    }
  }
});

test('Kleinbuchstaben erscheinen nach vier abgeschlossenen Runden derselben Stufe und desselben Kindes', () => {
  for (const mode of ['einfach', 'schwer']) {
    const game = tracing(mode);
    const other = mode === 'schwer' ? 'einfach' : 'schwer';
    for (let round = 0; round < 4; round++) {
      assert.match(game.read('letters.join("")'), /^[A-Z]{5}$/);
      for (const letter of game.read('letters')) {
        game.trace(letter);
        if (mode === 'schwer') {
          game.click('#trace-submit');
          game.click('#trace-submit');
        }
        game.advance();
      }
      assert.equal(game.family.selected().letterTracingRounds[mode], round + 1);
      game.click('#trace-again');
    }
    assert.equal(game.family.selected().learning['buchstaben-' + mode].level, 5);
    assert.equal(game.read('letters.filter(letter => /[a-z]/.test(letter)).length'), 4);
    assert.equal(game.family.selected().letterTracingRounds[other], undefined);
    assert.equal(game.family.selected().learning['buchstaben-' + other], undefined);
    const secondChild = game.family.addChild('Mia', '2020-06-15', 'fox');
    game.family.select(secondChild.id);
    game.click('#trace-again');
    assert.match(game.read('letters.join("")'), /^[A-Z]{5}$/);
  }
});

test('Nach zwei schwierigen Runden geht das Lernlevel zurück und es erscheinen weniger Kleinbuchstaben', () => {
  const game = tracing('schwer');
  const { id } = game.family.selected();
  game.family.updateSelected(id, child => { child.letterTracingRounds = { schwer: 4 }; });
  game.click('#trace-again');
  assert.equal(game.read('letters.filter(letter => /[a-z]/.test(letter)).length'), 2);
  assert.equal(game.ui['#trace-level'].textContent, 'Schwer · Level 3');
  for (let round = 0; round < 2; round++) {
    for (const letter of game.read('letters')) {
      game.click('#trace-submit');
      game.trace(letter);
      game.click('#trace-submit');
      game.advance();
    }
    game.click('#trace-again');
  }
  assert.equal(game.ui['#trace-level'].textContent, 'Schwer · Level 2');
  assert.equal(game.read('letters.filter(letter => /[a-z]/.test(letter)).length'), 1);
});

test('Einfach schliesst die Aufgabe automatisch ab, Schwer wartet auf Abgeben', () => {
  for (const mode of ['einfach', 'schwer']) {
    const game = tracing(mode);
    const easy = mode === 'einfach';
    game.read('letters[0] = "L"; showTask()');
    assert.equal(game.ui['#trace-actions'].hidden, easy);
    game.trace('L');
    assert.equal(game.read('submitted'), easy);
    assert.equal(game.ui['#trace-progress'].textContent, easy ? '1 / 5' : '0 / 5');
    if (!easy) game.click('#trace-submit');
    assert.equal(game.ui['#trace-cheering'].hidden, false);
    game.advance();
    assert.equal(game.read('taskIndex'), 1);
  }
});

test('Während der Runde spricht nur die erste Aufgabe die Anleitung', () => {
  for (const mode of ['einfach', 'schwer']) {
    const game = tracing(mode);
    game.read(`(() => {
      window.phrases = [];
      vorlesen.speak = (text, options) => {
        window.phrases.push(text);
        options?.onStart?.();
      };
      letters[0] = 'A';
      letters[1] = 'b';
      showTask();
    })()`);
    if (mode === 'schwer') game.click('#trace-submit');
    game.trace('A');
    if (mode === 'schwer') game.click('#trace-submit');
    game.advance();
    game.trace('b');
    if (mode === 'schwer') game.click('#trace-submit');
    assert.equal(game.read('window.phrases.join(" ")'), 'Fahre den Buchstaben im Sandkasten nach.');
  }
});

test('Einfach setzt dieselbe Bewegung nach einer Abweichung am Führungspunkt fort', () => {
  const game = tracing('einfach');
  game.read('letters[0] = "L"; showTask()');
  game.send('pointerdown', [1, 0]);
  game.send('pointermove', [1, 3]);
  game.send('pointermove', [3, 3]);
  const position = game.read('pointIndex');
  assert.equal(game.read('seekingGuide'), true);
  game.send('pointermove', [3, 5]);
  assert.equal(game.read('pointIndex'), position);
  game.send('pointermove', [1, 3]);
  game.send('pointermove', [1, 8]);
  game.send('pointermove', [7.5, 8]);
  assert.equal(game.read('submitted'), true);
});

test('Einfach erlaubt den Wechsel zum nächsten Strich ohne Abheben', () => {
  const game = tracing('einfach');
  game.read('letters[0] = "T"; showTask()');
  game.send('pointerdown', [.5, 0]);
  game.send('pointermove', [7.5, 0]);
  assert.equal(game.read('strokeIndex'), 1);
  game.send('pointermove', [4, 0]);
  game.send('pointermove', [4, 8]);
  assert.equal(game.read('submitted'), true);
});

test('Schwer lässt ausserhalb der Vorlage zeichnen und bewertet erst beim Abgeben', () => {
  const game = tracing('schwer');
  game.read('letters[0] = "L"; showTask()');
  assert.deepEqual(game.guides(), { dotted: true, marker: false });
  game.send('pointerdown', [4, 1]);
  game.send('pointermove', [7, 6]);
  game.send('pointerup', [7, 6]);
  assert.equal(game.read('freePaths[0].length'), 2);
  assert.equal(game.ui['#trace-status'].textContent, '');
  game.click('#trace-submit');
  assert.equal(game.read('submitted'), false);
  assert.match(game.ui['#trace-status'].textContent, /Vorlage/);
  game.click('#trace-reset');
  assert.equal(game.read('freePaths.length'), 0);
});

test('Schwer akzeptiert eine passende Zeichnung in umgekehrter Strichrichtung', () => {
  const game = tracing('schwer');
  game.read('letters[0] = "L"; showTask()');
  game.send('pointerdown', [7.5, 8]);
  game.send('pointermove', [1, 8]);
  game.send('pointermove', [1, 0]);
  game.send('pointerup', [1, 0]);
  game.click('#trace-submit');
  assert.equal(game.read('submitted'), true);
});

test('Schwer akzeptiert kleine seitliche Abweichungen von der Vorlage', () => {
  const game = tracing('schwer');
  game.read('letters[0] = "L"; showTask()');
  game.send('pointerdown', [1.6, 0]);
  game.send('pointermove', [1.6, 8.55]);
  game.send('pointerup', [7.5, 8.55]);
  game.click('#trace-submit');
  assert.equal(game.read('submitted'), true);
});

test('Schwer zeichnet nach Rückkehr in den Sand weiter und verbindet die Linien nicht über den Rand', () => {
  const game = tracing('schwer');
  game.send('pointerdown', [0, 2]);
  game.send('pointermove', [0, 3]);
  game.send('pointermove', [-3, 3]);
  game.send('pointermove', [-3, 5]);
  game.send('pointermove', [0, 5]);
  game.send('pointerup', [0, 6]);
  assert.equal(game.read('freePaths.length'), 2);
  assert.equal(game.read('freePaths.every(path => path.length === 2)'), true);
});

test('Alle Gross- und Kleinbuchstaben werden in beiden Stufen erkannt', () => {
  for (const mode of ['einfach', 'schwer']) {
    const game = tracing(mode);
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') {
      game.read(`letters[0] = "${letter}"; showTask()`);
      game.trace(letter);
      if (mode === 'schwer') game.click('#trace-submit');
      assert.equal(game.read('submitted'), true, `${mode} ${letter}`);
    }
  }
});
