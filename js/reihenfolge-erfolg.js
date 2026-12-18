const resultParams = new URLSearchParams(location.search);
const replayParams = new URLSearchParams();
const finishedTask = resultParams.get('aufgabe');

if (finishedTask) replayParams.set('vorher', finishedTask);
replayParams.set('von', 'logik');

document.querySelector('#order-replay').href = 'reihenfolge.html?' + replayParams;
