const resultParams = new URLSearchParams(location.search);
const replayParams = new URLSearchParams();
const finishedTask = resultParams.get('aufgabe');
const fromLogic = resultParams.get('von') === 'logik';

if (finishedTask) replayParams.set('vorher', finishedTask);
if (fromLogic) replayParams.set('von', 'logik');

const replayQuery = replayParams.toString();
if (replayQuery) document.querySelector('#order-replay').href = 'reihenfolge.html?' + replayQuery;
if (fromLogic) document.querySelector('#order-exit').href = 'logik-auswahl.html';
