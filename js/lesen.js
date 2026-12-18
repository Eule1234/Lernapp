const game = document.querySelector('.read-task');
const answers = game.querySelector('.answers');
const frame = game.querySelector('.picture-frame');
let preloaded;
let generation = 0;
const feedback = document.querySelector('#hint');
const resultScreen = document.querySelector('#reading-result');
const sound = game.querySelector('.sound');
let childId;
let round;
let changing = false;
let timer;

function showError() {
  changing = true;
  feedback.textContent = 'Bitte öffne das Spiel über dein Profil erneut.';
}

function begin() {
  clearTimeout(timer);
  vorlesen.stop();
  preloaded = null;
  answers.replaceChildren();
  frame.replaceChildren();
  feedback.textContent = '';
  try {
    const child = family.selected();
    if (!child) {
      location.replace('profilauswahl.html');
      return;
    }
    childId = child.id;
    round = reading.start(childId);
    resultScreen.hidden = true;
    game.hidden = false;
    drawQuestion();
  } catch {
    showError();
  }
}

// Die Grafik ausserhalb der sichtbaren Karte vorbereiten. So wechselt auch
// der Ausschnitt der Bildtafel erst zusammen mit den neuen Antwortwörtern.
async function preparePicture(key, retry = false) {
  const image = new Image();
  const tile = reading.tiles.indexOf(key);
  const file = tile < 0 ? key + '.png' : 'alltagsbilder.webp';
  image.id = 'object';
  image.alt = reading.words[key];
  if (tile >= 0) {
    image.className = 'tile';
    image.style.setProperty('--column', tile % 4);
    image.style.setProperty('--row', Math.floor(tile / 4));
  }
  image.src = 'assets/03-Spielmotive/' + file + (retry ? '?retry=' + Date.now() : '');
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function drawQuestion(retry = false) {
  const request = ++generation;
  changing = true;
  const question = round.questions[round.index];
  const pending = preloaded || preparePicture(question.key, retry);
  preloaded = null;
  const loading = setTimeout(() => {
    if (request === generation) feedback.textContent = 'Bild lädt …';
  }, 250);
  const picture = await pending;
  clearTimeout(loading);
  if (request !== generation) return;
  if (!picture) {
    answers.replaceChildren();
    frame.replaceChildren();
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.className = 'action retry';
    reload.textContent = 'Bild neu laden';
    reload.onclick = () => {
      reload.disabled = true;
      drawQuestion(true);
    };
    frame.append(reload);
    feedback.textContent = 'Das Bild fehlt.';
    return;
  }

  frame.replaceChildren(picture);
  const next = round.questions[round.index + 1];
  if (next) preloaded = preparePicture(next.key);
  changing = false;
  const number = round.index + 1;
  game.querySelector('.progress b').textContent = number + ' / ' + round.questions.length;
  game.querySelector('.track').style.setProperty('--value', number / round.questions.length * 100 + '%');
  game.querySelector('#score').textContent = round.stars;
  attempts.show(round.lostHearts);
  feedback.textContent = question.wrong.length ? 'Versuch es noch einmal!' : '';
  answers.replaceChildren();
  for (const key of question.options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.textContent = reading.words[key];
    button.value = key;
    button.onclick = () => checkAnswer(key, button);
    answers.append(button);
  }
  readQuestion();
}

function checkAnswer(key, button) {
  if (changing || answers.inert || button.disabled) return;
  vorlesen.stop();
  try {
    const result = reading.answer(childId, round, key);
    round = result.round;
    if (result.lost) {
      changing = true;
      return attempts.gameOver(round.stars);
    }
    attempts.show(round.lostHearts);
    if (!result.correct) {
      button.classList.add('miss');
      attempts.retry(answers, () => button.classList.remove('miss'));
      feedback.textContent = 'Versuch es noch einmal!';
      vorlesen.speak(feedback.textContent);
      return;
    }
    foxMotion.celebrate(game, 720);
    changing = true;
    const target = round.questions[round.index - 1].key;
    [...answers.children].find(item => item.value === target).classList.add('right');
    for (const answer of answers.children) answer.disabled = true;
    feedback.textContent = result.earned ? 'Richtig! +1 Stern' : 'Jetzt stimmt’s!';
    game.querySelector('#score').textContent = round.stars;
    if (result.summary) {
      timer = setTimeout(() => showResult(result.summary), 750);
    } else {
      timer = setTimeout(drawQuestion, 2500);
      vorlesen.speak('Richtig!', {
        onFinish() {
          clearTimeout(timer);
          timer = setTimeout(drawQuestion, 500);
        }
      });
    }
  } catch {
    showError();
  }
}

function showResult(summary) {
  game.hidden = true;
  resultScreen.hidden = false;
  foxMotion.finishRound(resultScreen);
  resultScreen.querySelector('h1').textContent = summary.stars === summary.total
    ? 'Alles richtig!' : summary.stars >= 5 ? 'Super gemacht!' : 'Gut durchgehalten!';
  resultScreen.querySelector('#first-try').textContent =
    summary.stars + ' von ' + summary.total + ' auf Anhieb richtig';
  resultScreen.querySelector('#reward').textContent =
    '+' + summary.stars + (summary.stars === 1 ? ' Stern' : ' Sterne');
  resultScreen.querySelector('h1').focus();
  vorlesen.readRoundEnd(resultScreen, resultScreen.querySelector('h1').textContent);
}

function readQuestion() {
  if (changing) return;
  const choices = [...answers.children].filter(element => !element.disabled)
    .map(element => ({ element, text: element.textContent }));
  vorlesen.speak([{ text: 'Welches Wort passt zum Bild?' }, ...choices]);
}

vorlesen.connect(sound, readQuestion);
vorlesen.connect(resultScreen.querySelector('.sound'), () => vorlesen.readRoundEnd(resultScreen));

document.querySelector('#again').onclick = () => {
  foxMotion.stop();
  begin();
};
window.addEventListener('pageshow', begin);
window.addEventListener('pagehide', () => {
  generation++;
  preloaded = null;
  clearTimeout(timer);
});
