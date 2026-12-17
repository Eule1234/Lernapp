const game = document.querySelector('.read-task');
const answers = game.querySelector('.answers');
const picture = document.querySelector('#object');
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

function showPicture(key) {
  const tile = reading.tiles.indexOf(key);
  picture.classList.toggle('tile', tile >= 0);
  picture.alt = reading.words[key];
  if (tile < 0) {
    picture.src = 'assets/03-Spielmotive/' + key + '.png';
    return;
  }
  picture.style.setProperty('--column', tile % 4);
  picture.style.setProperty('--row', Math.floor(tile / 4));
  picture.src = 'assets/03-Spielmotive/alltagsbilder.png';
}

function drawQuestion() {
  changing = false;
  const question = round.questions[round.index];
  const number = round.index + 1;
  game.querySelector('.progress b').textContent = number + ' / ' + round.questions.length;
  game.querySelector('.track').style.setProperty('--value', number / round.questions.length * 100 + '%');
  game.querySelector('#score').textContent = round.stars;
  feedback.textContent = question.wrong.length ? 'Versuch es noch einmal!' : '';
  showPicture(question.key);
  answers.replaceChildren();
  for (const key of question.options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.textContent = reading.words[key];
    button.disabled = question.wrong.includes(key);
    button.classList.toggle('miss', button.disabled);
    button.onclick = () => checkAnswer(key, button);
    answers.append(button);
  }
}

function checkAnswer(key, button) {
  if (changing || button.disabled || !picture.naturalWidth) return;
  window.speechSynthesis?.cancel();
  try {
    const result = reading.answer(childId, round, key);
    round = result.round;
    if (!result.correct) {
      button.classList.add('miss');
      button.disabled = true;
      feedback.textContent = 'Versuch es noch einmal!';
      return;
    }
    changing = true;
    button.classList.add('right');
    for (const answer of answers.children) answer.disabled = true;
    feedback.textContent = result.earned ? 'Richtig! +1 Stern' : 'Jetzt stimmt’s!';
    game.querySelector('#score').textContent = round.stars;
    timer = setTimeout(() => {
      if (result.summary) showResult(result.summary);
      else drawQuestion();
    }, 750);
  } catch {
    showError();
  }
}

function showResult(summary) {
  game.hidden = true;
  resultScreen.hidden = false;
  resultScreen.querySelector('h1').textContent = summary.stars === summary.total
    ? 'Alles richtig!' : summary.stars >= 5 ? 'Super gemacht!' : 'Gut durchgehalten!';
  resultScreen.querySelector('#first-try').textContent =
    summary.stars + ' von ' + summary.total + ' auf Anhieb richtig';
  resultScreen.querySelector('#reward').textContent =
    '+' + summary.stars + (summary.stars === 1 ? ' Stern' : ' Sterne');
  resultScreen.querySelector('h1').focus();
}

sound.hidden = !('speechSynthesis' in window);
sound.onclick = () => {
  const text = 'Welches Wort passt zum Bild? ' + [...answers.children].map(b => b.textContent).join('. ');
  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = 'de-DE';
  voice.rate = 0.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(voice);
};
picture.onerror = () => { feedback.textContent = 'Bild fehlt. Bitte lade die Seite neu.'; };
document.querySelector('#again').onclick = begin;
window.addEventListener('pageshow', begin);
window.addEventListener('pagehide', () => {
  clearTimeout(timer);
  window.speechSynthesis?.cancel();
});
