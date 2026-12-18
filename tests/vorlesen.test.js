const test = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./app');
const { Element } = require('./element');

function setup(kind, labels, available=true) {
  const { scope, window, load } = browser();
  const board = new Element();
  board.classList.add(kind);
  const button = new Element('button');
  const nodes = {'.sound':button, '.answers':new Element()};
  board.querySelector = key => nodes[key];
  board.querySelectorAll = () => labels.map(textContent=>({textContent,getAttribute:()=>textContent}));
  scope.document = {querySelector:()=>board};
  let speech;
  if (available) {
    window.speechSynthesis = {speak: value=>{speech=value;},cancel(){speech=null;}};
    window.SpeechSynthesisUtterance = scope.SpeechSynthesisUtterance = class {
      constructor(text) {this.text=text;}
    };
  }
  load('vorlesen','undefined');
  return { button, nodes, window, spoken:()=>speech };
}

test('Mathe liest die aktuelle Aufgabe, Auswahl und den Abschluss vor', () => {
  const { nodes, button, spoken, window } = setup('math-task',['2','3','4']);
  nodes['#math-sum'] = {textContent:'5 − 2 = ?'};
  button.onclick();
  assert.match(spoken().text,/5 minus 2.*2, 3, 4/);
  assert.equal(spoken().lang,'de-DE');
  nodes['#math-sum'].textContent = '1 + 2 = ?';
  button.onclick();
  assert.match(spoken().text,/1 plus 2/);
  nodes['.answers'].hidden = true;
  nodes['#math-title'] = {textContent:'Runde geschafft'};
  nodes['#math-sum'].textContent = '+10 Sterne';
  button.onclick();
  assert.match(spoken().text,/Runde geschafft.*10 Sterne/);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(spoken(),null);
});

test('Logik nennt die Bilder in Anzeige-Reihenfolge und den sichtbaren Tipp', () => {
  const { nodes, button, spoken } = setup('odd-game',['Kuh','Auto','Fisch']);
  nodes['.odd-feedback'] = {textContent:'Tipp: Tiere'};
  button.onclick();
  assert.match(spoken().text,/Kuh, Auto, Fisch.*Tipp: Tiere/);
});

test('Reihenfolge erklärt die Bedienung und verwendet die aktuelle Sortierung', () => {
  const { nodes, button, spoken } = setup('order',['Essen','Aufstehen']);
  nodes['#order-title'] = {textContent:'Morgen'};
  nodes['#order-instruction'] = {textContent:'Sortiere die Bilder'};
  button.onclick();
  assert.match(spoken().text,/Essen, Aufstehen.*Fertig/);
});

test('Ohne Sprachausgabe bleibt die Taste verborgen', () => {
  const {button} = setup('math-task',[],false);
  assert.equal(button.hidden,true);
  assert.equal(button.disabled,true);
});
