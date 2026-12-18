// Die Striche stehen in Schreibrichtung. Jeder Punkt liegt auf einem 8×8-Raster.
const letterStrokes = {
  A: [[[0, 8], [4, 0], [8, 8]], [[2, 4.5], [6, 4.5]]],
  B: [[[1, 8], [1, 0], [5, 0], [7, 1], [7, 2.7], [5, 4], [1, 4]],
      [[5, 4], [7.5, 5], [7.5, 6.8], [5.5, 8], [1, 8]]],
  C: [[[7.5, 1.3], [6, .3], [4, 0], [2, .8], [.8, 2.5], [.5, 4], [.8, 5.5], [2, 7.2], [4, 8], [6, 7.7], [7.5, 6.7]]],
  D: [[[1, 8], [1, 0], [4, 0], [6, .7], [7.5, 2.1], [8, 4], [7.5, 5.9], [6, 7.3], [4, 8], [1, 8]]],
  E: [[[7.5, 0], [1, 0], [1, 8], [7.5, 8]], [[1, 4], [6.5, 4]]],
  F: [[[7.5, 0], [1, 0], [1, 8]], [[1, 4], [6.5, 4]]],
  G: [[[7.5, 1.3], [6, .3], [4, 0], [2, .8], [.8, 2.5], [.5, 4], [.8, 5.5], [2, 7.2], [4, 8], [6, 7.7], [7.5, 6.5], [7.5, 4.2], [4.5, 4.2]]],
  H: [[[1, 0], [1, 8]], [[7, 0], [7, 8]], [[1, 4], [7, 4]]],
  I: [[[1.5, 0], [6.5, 0]], [[4, 0], [4, 8]], [[1.5, 8], [6.5, 8]]],
  J: [[[6.5, 0], [6.5, 5.8], [6, 7.2], [4.5, 8], [2.5, 7.9], [1, 7], [.5, 5.8]]],
  K: [[[1, 0], [1, 8]], [[7.5, 0], [1, 4], [7.5, 8]]],
  L: [[[1, 0], [1, 8], [7.5, 8]]],
  M: [[[.5, 8], [.5, 0], [4, 5], [7.5, 0], [7.5, 8]]],
  N: [[[1, 8], [1, 0], [7, 8], [7, 0]]],
  O: [[[4, 0], [2, .6], [.8, 2], [.3, 4], [.8, 6], [2, 7.4], [4, 8], [6, 7.4], [7.2, 6], [7.7, 4], [7.2, 2], [6, .6], [4, 0]]],
  P: [[[1, 8], [1, 0], [5, 0], [7, 1], [7, 2.8], [5, 4], [1, 4]]],
  Q: [[[4, 0], [2, .6], [.8, 2], [.3, 4], [.8, 6], [2, 7.4], [4, 8], [6, 7.4], [7.2, 6], [7.7, 4], [7.2, 2], [6, .6], [4, 0]], [[4.5, 5.5], [8, 8.5]]],
  R: [[[1, 8], [1, 0], [5, 0], [7, 1], [7, 2.8], [5, 4], [1, 4]], [[4, 4], [7.5, 8]]],
  S: [[[7, 1], [5.5, .1], [3.2, 0], [1.5, .7], [.8, 2], [1.5, 3.2], [3, 3.8], [5.5, 4.4], [7, 5.3], [7.3, 6.4], [6.3, 7.5], [4.3, 8], [2, 7.7], [.8, 6.8]]],
  T: [[[.5, 0], [7.5, 0]], [[4, 0], [4, 8]]],
  U: [[[1, 0], [1, 5.5], [1.5, 7], [2.7, 7.8], [4, 8], [5.3, 7.8], [6.5, 7], [7, 5.5], [7, 0]]],
  V: [[[.5, 0], [4, 8], [7.5, 0]]],
  W: [[[0, 0], [1.8, 8], [4, 3.5], [6.2, 8], [8, 0]]],
  X: [[[.8, 0], [7.2, 8]], [[7.2, 0], [.8, 8]]],
  Y: [[[.5, 0], [4, 4], [7.5, 0]], [[4, 4], [4, 8]]],
  Z: [[[.7, 0], [7.3, 0], [.7, 8], [7.3, 8]]]
};

const lowercaseStrokes = {
  a: [[[6.2, 4], [5.3, 3.1], [3.6, 3], [2.3, 3.8], [1.7, 5.2], [2.1, 6.6], [3.4, 7.2], [5, 7], [6.2, 6]],
      [[6.2, 3], [6.2, 7.2]]],
  b: [[[1.8, .7], [1.8, 7.2]], [[1.8, 4.2], [3.4, 3.1], [5.1, 3.1], [6.3, 4.2], [6.6, 5.5], [5.9, 6.8], [4.4, 7.3], [2.9, 7], [1.8, 6.2]]],
  c: [[[6.4, 3.7], [5, 3], [3.5, 3.1], [2.2, 4], [1.8, 5.1], [2.2, 6.3], [3.4, 7.2], [5, 7.2], [6.4, 6.5]]],
  d: [[[6.2, 4], [5.1, 3.1], [3.5, 3], [2.2, 3.9], [1.7, 5.2], [2.2, 6.5], [3.5, 7.2], [5, 7], [6.2, 6.1]],
      [[6.2, .7], [6.2, 7.2]]],
  e: [[[1.8, 5], [6.3, 5], [6.1, 4], [5.1, 3.2], [3.6, 3.1], [2.3, 3.8], [1.7, 5], [2.2, 6.4], [3.4, 7.2], [5.1, 7.2], [6.3, 6.6]]],
  f: [[[6.1, 1], [4.9, .7], [3.8, 1.1], [3.3, 2.4], [3.3, 7.2]], [[1.8, 3.5], [5.8, 3.5]]],
  g: [[[6, 4], [4.9, 3.1], [3.4, 3], [2.1, 3.8], [1.7, 5.1], [2.2, 6.4], [3.4, 7.2], [4.8, 7], [6, 6]],
      [[6, 3], [6, 7.8], [5.4, 8.8], [4, 9], [2.5, 8.7]]],
  h: [[[1.9, .7], [1.9, 7.2]], [[1.9, 4.6], [3.1, 3.3], [4.6, 3], [5.8, 3.5], [6.2, 4.5], [6.2, 7.2]]],
  i: [[[4, 3.3], [4, 7.2]], [[4, 1.5]]],
  j: [[[5, 3.3], [5, 7.8], [4.5, 8.8], [3.5, 9], [2.6, 8.7]], [[5, 1.5]]],
  k: [[[2, .7], [2, 7.2]], [[6.4, 3.1], [2, 5.4], [6.5, 7.2]]],
  l: [[[4, .7], [4, 7.2]]],
  m: [[[.9, 3.2], [.9, 7.2]], [[.9, 4.3], [1.8, 3.3], [2.9, 3], [3.7, 3.5], [4, 4.4], [4, 7.2]],
      [[4, 4.3], [4.9, 3.3], [6, 3], [6.8, 3.5], [7.1, 4.4], [7.1, 7.2]]],
  n: [[[1.9, 3.2], [1.9, 7.2]], [[1.9, 4.6], [3.1, 3.3], [4.6, 3], [5.8, 3.5], [6.2, 4.5], [6.2, 7.2]]],
  o: [[[4, 3], [2.6, 3.4], [1.8, 4.4], [1.7, 5.7], [2.6, 6.8], [4, 7.3], [5.4, 6.8], [6.3, 5.7], [6.2, 4.4], [5.3, 3.4], [4, 3]]],
  p: [[[1.8, 3.1], [1.8, 9]], [[1.8, 4.2], [3.4, 3.1], [5.1, 3.1], [6.3, 4.2], [6.6, 5.5], [5.9, 6.8], [4.4, 7.3], [2.9, 7], [1.8, 6.2]]],
  q: [[[6.2, 4], [5.1, 3.1], [3.5, 3], [2.2, 3.9], [1.7, 5.2], [2.2, 6.5], [3.5, 7.2], [5, 7], [6.2, 6.1]], [[6.2, 3], [6.2, 9]]],
  r: [[[2.1, 3.2], [2.1, 7.2]], [[2.1, 4.5], [3.4, 3.3], [4.7, 3], [5.9, 3.4]]],
  s: [[[6.1, 3.7], [5, 3.1], [3.5, 3], [2.3, 3.5], [2, 4.2], [2.8, 4.8], [5.2, 5.3], [6.1, 6], [5.7, 6.8], [4.5, 7.3], [3, 7.1], [1.9, 6.5]]],
  t: [[[3.4, 1.5], [3.4, 6.3], [3.8, 7.1], [4.8, 7.3], [5.7, 6.9]], [[1.9, 3.4], [5.8, 3.4]]],
  u: [[[1.8, 3.2], [1.8, 5.9], [2.3, 6.9], [3.5, 7.3], [5, 6.9], [6.2, 5.8]], [[6.2, 3.2], [6.2, 7.3]]],
  v: [[[1.5, 3.2], [4, 7.2], [6.5, 3.2]]],
  w: [[[.6, 3.2], [2.1, 7.2], [4, 4.3], [5.9, 7.2], [7.4, 3.2]]],
  x: [[[1.8, 3.2], [6.2, 7.2]], [[6.2, 3.2], [1.8, 7.2]]],
  y: [[[1.6, 3.2], [4.2, 7]], [[6.5, 3.2], [3.1, 9]]],
  z: [[[1.8, 3.2], [6.2, 3.2], [1.8, 7.2], [6.2, 7.2]]]
};

const board = document.querySelector('#trace-board');
const brush = board.getContext('2d');
const game = document.querySelector('.trace-game');
const result = document.querySelector('.trace-result');
const traceProgress = document.querySelector('#trace-progress');
const traceTrack = document.querySelector('.trace-progress .track');
const traceLevel = document.querySelector('#trace-level');
const traceQuestion = document.querySelector('#trace-question');
const traceStatus = document.querySelector('#trace-status');
const thinkingFox = document.querySelector('#trace-thinking');
const cheeringFox = document.querySelector('#trace-cheering');
const resetButton = document.querySelector('#trace-reset');
const submitButton = document.querySelector('#trace-submit');
const difficulty = new URLSearchParams(location.search).get('stufe') === 'schwer' ? 'schwer' : 'einfach';
const hard = difficulty === 'schwer';
const subject = 'buchstaben-' + difficulty;
const roundLength = 5;
const roundsToUnlock = 4;
const lowercaseByLevel = [1, 1, 2, 3, 4];
const successDelay = 2500;
const tracingTolerance = 20;
const freeDrawingTolerance = 14;
document.querySelector('#trace-actions').hidden = !hard;
if (hard) document.querySelector('#trace-help').textContent = 'Zeichne frei im Sand. Tippe danach auf Abgeben.';

let childId;
let letters;
let taskIndex;
let skill;
let solvedOnFirstTry;
let taskHadMistake;
let strokes;
let freePaths;
let strokeIndex;
let pointIndex;
let pointerId;
let previousPoint;
let seekingGuide;
let submitted = false;
let promptStarted = false;
let advanceTimer;

function positionStrokes(letter) {
  const isLowercase = Object.hasOwn(lowercaseStrokes, letter);
  const glyph = isLowercase ? lowercaseStrokes[letter] : letterStrokes[letter];
  const scaleX = 20;
  const scaleY = 21;
  let offsetX = 40;
  let offsetY = 36;
  if (isLowercase) {
    const points = glyph.flat();
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    offsetX = (board.width - (Math.min(...xs) + Math.max(...xs)) * scaleX) / 2;
    offsetY = (board.height - (Math.min(...ys) + Math.max(...ys)) * scaleY) / 2;
  }
  return glyph.map(stroke => stroke.map(([x, y]) => ({
    x: offsetX + x * scaleX,
    y: offsetY + y * scaleY
  })));
}

function samplePath(vertices) {
  const samples = [vertices[0]];
  for (let index = 1; index < vertices.length; index++) {
    const start = vertices[index - 1];
    const end = vertices[index];
    const steps = Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 8);
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      samples.push({ x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction });
    }
  }
  return samples;
}

function paintLine(points, colour, width, offsetY = 0) {
  brush.beginPath();
  if (points.length === 1) {
    brush.arc(points[0].x, points[0].y + offsetY, width / 2, 0, Math.PI * 2);
    brush.fillStyle = colour;
    brush.fill();
    return;
  }
  brush.moveTo(points[0].x, points[0].y + offsetY);
  for (const point of points) brush.lineTo(point.x, point.y + offsetY);
  brush.strokeStyle = colour;
  brush.lineWidth = width;
  brush.stroke();
}

function paint() {
  brush.clearRect(0, 0, board.width, board.height);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  if (!submitted) {
    for (const stroke of strokes) paintLine(stroke, '#9e653e65', hard ? 18 : 28);
    for (const stroke of strokes) paintLine(stroke, '#fff2bb60', hard ? 15 : 25);
    brush.setLineDash([2, 7]);
    for (const stroke of strokes) paintLine(stroke, '#805034b0', 2.5);
    brush.setLineDash([]);
  }
  const paths = hard ? freePaths : strokes.slice(0, strokeIndex);
  const currentStroke = strokes[strokeIndex];
  if (!hard && currentStroke && pointIndex > 0) paths.push(currentStroke.slice(0, pointIndex + 1));
  for (const path of paths) {
    paintLine(path, '#fff2b894', hard ? 12 : 18, 2);
    paintLine(path, '#9a5a3294', hard ? 8 : 13);
    paintLine(path, '#67382180', hard ? 3 : 4, -1);
  }
  const dot = strokes[strokeIndex]?.[pointIndex];
  if (!hard && dot) {
    brush.beginPath();
    brush.arc(dot.x, dot.y, hard ? 5 : 7, 0, Math.PI * 2);
    brush.fillStyle = '#81442b';
    brush.fill();
  }
}

function resetTrace() {
  strokeIndex = pointIndex = 0;
  freePaths = [];
  pointerId = null;
  previousPoint = null;
  seekingGuide = true;
  traceStatus.textContent = '';
  paint();
}

function readTask() {
  if (!result.hidden) {
    vorlesen.readRoundEnd(result);
    return;
  }
  if (!letters || submitted || taskIndex !== 0) return;
  vorlesen.speak('Fahre den Buchstaben im Sandkasten nach.', {
    onStart() { promptStarted = true; }
  });
}

function updateProgress(completed) {
  traceProgress.textContent = `${completed} / ${roundLength}`;
  traceProgress.setAttribute('aria-label', `${completed} von ${roundLength} Aufgaben gelöst`);
  traceTrack.style.setProperty('--value', `${completed / roundLength * 100}%`);
}

function showTask() {
  const letter = letters[taskIndex];
  const lowercase = Object.hasOwn(lowercaseStrokes, letter);
  strokes = positionStrokes(letter).map(samplePath);
  submitted = false;
  taskHadMistake = false;
  promptStarted = false;
  submitButton.disabled = resetButton.disabled = false;
  thinkingFox.hidden = false;
  cheeringFox.hidden = true;
  updateProgress(taskIndex);
  traceQuestion.textContent = lowercase ? `Zeichne ein kleines ${letter}.` : `Zeichne den Buchstaben ${letter}.`;
  board.setAttribute('aria-label', `Sandfläche für ${lowercase ? 'das kleine' : 'den Buchstaben'} ${letter}`);
  resetTrace();
  readTask();
}

function sampleLetters(pool, count) {
  const available = [...pool];
  return Array.from({ length: count }, () =>
    available.splice(Math.floor(Math.random() * available.length), 1)[0]
  );
}

function startRound(child = family.selected()) {
  if (!child) return location.replace('profilauswahl.html');
  clearTimeout(advanceTimer);
  foxMotion.stop();
  childId = child.id;
  skill = learning.level(child, subject);
  solvedOnFirstTry = 0;
  traceLevel.textContent = `${hard ? 'Schwer' : 'Einfach'} · Level ${skill}`;
  const lowercaseCount = (child.letterTracingRounds?.[difficulty] ?? 0) >= roundsToUnlock
    ? lowercaseByLevel[skill - 1]
    : 0;
  const uppercase = sampleLetters(Object.keys(letterStrokes), roundLength - lowercaseCount);
  const lowercase = sampleLetters(Object.keys(lowercaseStrokes), lowercaseCount);
  letters = sampleLetters([...uppercase, ...lowercase], roundLength);
  taskIndex = 0;
  result.hidden = true;
  game.hidden = false;
  showTask();
}

function advance() {
  taskIndex++;
  if (taskIndex < roundLength) {
    showTask();
    return;
  }
  game.hidden = true;
  result.hidden = false;
  result.querySelector('h1').focus();
  foxMotion.finishRound(result);
  vorlesen.readRoundEnd(result, 'Super gemacht! Du hast alle fünf Buchstaben geschafft.');
}

function positionOf(event) {
  const rect = board.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * board.width / rect.width,
    y: (event.clientY - rect.top) * board.height / rect.height
  };
}

function finishStroke() {
  strokeIndex++;
  pointIndex = 0;
  seekingGuide = true;
  if (strokeIndex === strokes.length) completeTask();
  else traceStatus.textContent = 'Weiter beim Punkt.';
}

function traceStep(point) {
  const stroke = strokes[strokeIndex];
  const start = stroke[pointIndex];
  if (seekingGuide) {
    if (Math.hypot(point.x - start.x, point.y - start.y) > tracingTolerance) return;
    seekingGuide = false;
    traceStatus.textContent = '';
    if (stroke.length === 1) finishStroke();
    return;
  }

  const end = stroke[pointIndex + 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const along = ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy);
  const fraction = Math.max(0, Math.min(1, along));
  const distance = Math.hypot(point.x - start.x - fraction * dx, point.y - start.y - fraction * dy);
  if (distance > tracingTolerance) {
    seekingGuide = true;
    taskHadMistake = true;
    traceStatus.textContent = 'Geh zurück zum Punkt.';
    return;
  }
  if (along < 1 && Math.hypot(point.x - end.x, point.y - end.y) > 7) return;
  pointIndex++;
  if (pointIndex === stroke.length - 1) finishStroke();
}

board.addEventListener('pointerdown', event => {
  if (!strokes || submitted || pointerId !== null || event.button !== 0) return;
  const point = positionOf(event);
  if (hard) {
    freePaths.push([point]);
    pointerId = event.pointerId;
    previousPoint = point;
    traceStatus.textContent = '';
    board.setPointerCapture(pointerId);
    paint();
    return;
  }

  pointerId = event.pointerId;
  previousPoint = point;
  seekingGuide = true;
  traceStatus.textContent = 'Starte beim Punkt.';
  board.setPointerCapture(pointerId);
  traceStep(point);
  if (!submitted) paint();
});

function drawTo(event) {
  if (event.pointerId !== pointerId) return;
  const point = positionOf(event);
  if (hard) {
    if (point.x < 0 || point.x > board.width || point.y < 0 || point.y > board.height) {
      previousPoint = null;
      return;
    }
    if (previousPoint === null) {
      freePaths.push([point]);
    } else {
      if (Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y) < 1) return;
      freePaths.at(-1).push(point);
    }
    previousPoint = point;
    paint();
    return;
  }

  const previous = previousPoint;
  const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
  if (!distance) return;
  const samples = Math.ceil(distance / 4);
  for (let sample = 1; sample <= samples && pointerId !== null; sample++) {
    traceStep({
      x: previous.x + (point.x - previous.x) * sample / samples,
      y: previous.y + (point.y - previous.y) * sample / samples
    });
  }
  if (!submitted) {
    previousPoint = point;
    paint();
  }
}

function finishDrawing(event) {
  if (event.pointerId !== pointerId) return;
  pointerId = null;
  previousPoint = null;
}

board.addEventListener('pointermove', drawTo);
board.addEventListener('pointerup', event => {
  drawTo(event);
  finishDrawing(event);
  if (!promptStarted) readTask();
});
board.addEventListener('pointercancel', finishDrawing);
board.addEventListener('lostpointercapture', finishDrawing);

function completeTask() {
  submitted = true;
  if (!taskHadMistake) solvedOnFirstTry++;
  pointerId = null;
  previousPoint = null;
  submitButton.disabled = resetButton.disabled = true;
  thinkingFox.hidden = true;
  cheeringFox.hidden = false;
  traceStatus.textContent = 'Richtig! Super gemacht!';
  if (taskIndex + 1 === roundLength) {
    try {
      family.updateSelected(childId, child => {
        child.letterTracingRounds ??= {};
        child.letterTracingRounds[difficulty] = (child.letterTracingRounds[difficulty] ?? 0) + 1;
        learning.finish(child, subject, { skill, stars: solvedOnFirstTry * 2 });
      });
    } catch {
      // Die Runde kann auch bei einem Profilwechsel abgeschlossen werden.
    }
  }
  updateProgress(taskIndex + 1);
  paint();
  advanceTimer = setTimeout(advance, successDelay);
}

function matchesFreeDrawing() {
  const drawing = freePaths.flatMap(samplePath);
  if (!drawing.length) return false;

  const guide = strokes.flat();
  const near = (point, others) => others.some(other =>
    Math.hypot(point.x - other.x, point.y - other.y) <= freeDrawingTolerance
  );
  // Jeder Strich muss erkennbar sein. Zusätzliche Linien ausserhalb der Vorlage zählen als Abweichung.
  return strokes.every(stroke => stroke.filter(point => near(point, drawing)).length >= stroke.length * .85)
    && drawing.filter(point => near(point, guide)).length >= drawing.length * .85;
}

if (hard) {
  resetButton.addEventListener('click', () => {
    if (!submitted) resetTrace();
  });
  submitButton.addEventListener('click', () => {
    if (submitted || !strokes) return;
    if (!matchesFreeDrawing()) {
      taskHadMistake = true;
      traceStatus.textContent = 'Vergleiche deine Zeichnung mit der Vorlage.';
      return;
    }
    completeTask();
  });
}
vorlesen.connect(game.querySelector('.sound'), readTask);
vorlesen.connect(result.querySelector('.sound'), readTask);
document.querySelector('#trace-again').addEventListener('click', () => startRound());
window.addEventListener('pageshow', () => {
  const child = family.selected();
  if (!child) return location.replace('profilauswahl.html');
  if (!letters || child.id !== childId) startRound(child);
  else if (submitted && result.hidden) advanceTimer = setTimeout(advance, successDelay);
  else readTask();
});
window.addEventListener('pagehide', () => {
  clearTimeout(advanceTimer);
  pointerId = null;
  previousPoint = null;
});
