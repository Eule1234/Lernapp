const roundLength = 10;
const answerDelay = 2000;
const levels = new Map([
  ['einfach', { min: 1, max: 10, limits: [5, 6, 7, 8, 10] }],
  ['mittel', { min: 11, max: 20, limits: [12, 14, 16, 18, 20] }],
  ['schwer', { min: 21, max: 100, limits: [25, 35, 50, 75, 100] }]
]);
const params = new URLSearchParams(location.search);
const mode = ['minus', 'gemischt'].includes(params.get('art')) ? params.get('art') : 'plus';
const requestedLevel = params.get('stufe');
const level = levels.has(requestedLevel) ? requestedLevel : 'einfach';
const { min, max, limits } = levels.get(level);
const quiz = document.querySelector('.math-task');
const progress = quiz.querySelector('#math-progress');
const track = quiz.querySelector('.track');
const feedback = quiz.querySelector('#math-feedback');
const thinkingFox = quiz.querySelector('.math-fox-thinking');
const cheeringFox = quiz.querySelector('.math-fox-cheering');
const title = quiz.querySelector('#math-title');
const questionTitle = title.textContent;
const sum = quiz.querySelector('#math-sum');
const answerGroup = quiz.querySelector('.answers');
const answerButtons = [...answerGroup.querySelectorAll('button')];
const sound = quiz.querySelector('.sound');
const roundActions = quiz.querySelector('.math-actions');
const replay = roundActions.querySelector('.math-replay');

quiz.dataset.level = level;
quiz.querySelector('.back').href = 'mathe-auswahl.html?' + new URLSearchParams({ art: mode });

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function makeQuestions(operator, skill) {
  const ceiling = limits[skill - 1] ?? max;
  const questions = [];
  for (let upper = min; upper <= ceiling; upper += 1) {
    const maxRight = operator === '+' ? upper - 1 : upper;
    for (let right = 1; right <= maxRight; right += 1) {
      const left = operator === '+' ? upper - right : upper;
      const answer = operator === '+' ? left + right : left - right;
      questions.push({ expression: `${left} ${operator} ${right} = ?`, answer, operator });
    }
  }
  return shuffled(questions);
}

function makeRound(skill) {
  if (mode === 'minus') return makeQuestions('−', skill).slice(0, roundLength);
  if (mode !== 'gemischt') return makeQuestions('+', skill).slice(0, roundLength);

  const plus = makeQuestions('+', skill).slice(0, roundLength / 2);
  const minus = makeQuestions('−', skill).slice(0, roundLength / 2);
  return shuffled([...plus, ...minus]);
}

let childId;
let round;
let timer;
const starCount = quiz.querySelector('#math-stars');

function showProgress(solved) {
  progress.textContent = `${solved} / ${roundLength}`;
  track.style.setProperty('--value', `${solved / roundLength * 100}%`);
  starCount.textContent = round.stars;
}

function showExpression(expression) {
  const [left, sign, right] = expression.split(' ');
  const plus = sign === '+';
  const image = document.createElement('img');
  image.className = 'math-operator';
  image.alt = plus ? 'plus' : 'minus';
  image.src = plus
    ? 'assets/03-Spielmotive/Entdeckerland_Plus.png'
    : 'assets/03-Spielmotive/Entdeckerland_Minus.png';
  sum.replaceChildren(left + ' ', image, ' ' + right + ' = ?');
}

function showQuestion() {
  const question = round.questions[round.index];
  const nearbyNumbers = Array.from({ length: (limits[round.skill - 1] ?? max) + 1 }, (_, number) => number)
    .filter(number => number !== question.answer && Math.abs(number - question.answer) <= 3);
  const alternatives = shuffled(nearbyNumbers).slice(0, 2);
  const choices = shuffled([question.answer, ...alternatives]);

  attempts.show(round.lostHearts);
  showProgress(round.index);
  showExpression(question.expression);
  feedback.textContent = '';
  thinkingFox.hidden = false;
  cheeringFox.hidden = true;
  answerButtons.forEach((button, index) => {
    button.textContent = choices[index];
    button.classList.remove('correct', 'incorrect');
    button.removeAttribute('aria-disabled');
    button.disabled = false;
  });
}

function showError() {
  for (const button of answerButtons) button.disabled = true;
  feedback.textContent = 'Öffne Mathe bitte erneut über dein Profil.';
}

function startRound() {
  clearTimeout(timer);
  vorlesen.stop();
  sound.hidden = true;
  try {
    const child = family.selected();
    if (!child) return location.replace('profilauswahl.html');
    childId = child.id;
    round = mathProgress.start(childId, mode, level, makeRound);
    title.textContent = questionTitle;
    roundActions.hidden = true;
    answerGroup.hidden = false;
    showQuestion();
  } catch {
    showError();
  }
}

function advanceRound() {
  if (round.index < round.questions.length) return showQuestion();
  quiz.querySelector('.lives').hidden = true;
  feedback.textContent = 'Runde geschafft!';
  title.textContent = round.stars + ' von ' + roundLength + ' direkt richtig';
  sum.textContent = '+' + round.stars + (round.stars === 1 ? ' Stern' : ' Sterne');
  answerGroup.hidden = true;
  roundActions.hidden = false;
  sound.hidden = !soundAvailable;
  replay.focus();
  foxMotion.finishRound(quiz);
  vorlesen.readRoundEnd(roundActions, 'Super gemacht!');
}

function pauseAfterAnswer(showNextQuestion) {
  for (const button of answerButtons) button.setAttribute('aria-disabled', 'true');
  timer = setTimeout(showNextQuestion, answerDelay);
}

function checkAnswer(button) {
  if (answerGroup.inert || button.disabled || button.hasAttribute('aria-disabled')) return;
  const value = Number(button.textContent);
  const question = round.questions[round.index];
  const options = answerButtons.map(item => Number(item.textContent));
  try {
    const result = mathProgress.answer(childId, round, value, options);
    round = result.round;
    if (result.lost) {
      for (const item of answerButtons) item.disabled = true;
      return attempts.gameOver(round.stars);
    }
    attempts.show(round.lostHearts);
    if (!result.correct) {
      button.classList.add('incorrect');
      feedback.textContent = 'Versuch’s noch mal!';
      attempts.retry(answerGroup, () => button.classList.remove('incorrect'));
      return;
    }
    answerButtons.find(item => Number(item.textContent) === question.answer).classList.add('correct');
    feedback.textContent = result.earned ? 'Richtig! +1 Stern' : 'Jetzt stimmt’s!';
    showProgress(round.index);
    thinkingFox.hidden = result.correct;
    cheeringFox.hidden = !result.correct;
    foxMotion.celebrate(quiz, 1300);
    pauseAfterAnswer(advanceRound);
  } catch {
    showError();
  }
}

for (const button of answerButtons) button.onclick = () => checkAnswer(button);
vorlesen.connect(sound, () => vorlesen.readRoundEnd(roundActions));
const soundAvailable = !sound.hidden;
sound.hidden = true;
replay.onclick = () => {
  foxMotion.stop();
  startRound();
  title.focus();
};
window.addEventListener('pagehide', () => clearTimeout(timer));
window.addEventListener('pageshow', startRound);
