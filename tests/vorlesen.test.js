const test = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./app');
const { Element, page } = require('./element');

function setup(available = true, muted = false) {
  const { scope, window, load, localStorage } = browser();
  page(scope, []);
  localStorage.setItem('entdeckerland.audio.stumm', muted);
  let speech;
  if (available) {
    window.speechSynthesis = { speak: value => { speech = value; }, cancel() { speech = null; } };
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
  }
  const voice = load('vorlesen', 'vorlesen');
  return { voice, window, localStorage, spoken: () => speech };
}

test('Die Rundenoptionen leuchten jeweils nur beim Vorlesen', () => {
  const { voice, spoken } = setup();
  const options = ['Noch einmal', 'Weiter'].map(text => Object.assign(new Element('button'), { textContent: text }));
  voice.readRoundEnd({ querySelectorAll: () => options });
  assert.equal(spoken().text, 'Was möchtest du jetzt machen?');
  for (const option of options) {
    spoken().onend();
    assert.equal(spoken().text, option.textContent);
    assert.equal(spoken().lang, 'de-DE');
    assert.ok(!option.hasAttribute('data-speaking'));
    spoken().onstart();
    assert.deepEqual(options.filter(item => item.hasAttribute('data-speaking')), [option]);
  }
  spoken().onend();
  assert.ok(options.every(option => !option.hasAttribute('data-speaking')));
});

test('Stummschalten beendet die Ansage und speichert den Zustand', () => {
  const { voice, localStorage, spoken } = setup();
  const button = new Element('button');
  const card = new Element();
  const read = () => voice.speak([{ text: 'Kuh', element: card }, { text: 'Auto' }]);
  voice.connect(button, read);
  read();
  spoken().onstart();
  assert.ok(card.hasAttribute('data-speaking'));
  button.dispatchEvent(new Event('click'));
  assert.equal(spoken(), null);
  assert.equal(localStorage.getItem('entdeckerland.audio.stumm'), 'true');
  assert.ok(!card.hasAttribute('data-speaking'));
  read();
  assert.equal(spoken(), null);
  button.dispatchEvent(new Event('click'));
  assert.equal(spoken().text, 'Kuh');
});

test('Beim Verlassen der Seite endet die Ansage', () => {
  const { voice, window, spoken } = setup();
  voice.speak('Was möchtest du spielen?');
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(spoken(), null);
});

test('Ohne Sprachausgabe bleibt die Taste verborgen', () => {
  const { voice } = setup(false);
  const button = new Element('button');
  voice.connect(button, () => {});
  assert.equal(button.hidden, true);
  assert.equal(button.disabled, true);
});
