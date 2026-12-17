const roundLength = 10;
const answerDelay = 2000;
const levels = new Map([
  ['einfach', { min: 1, max: 10 }],
  ['mittel', { min: 11, max: 20 }],
  ['schwer', { min: 21, max: 100 }]
]);
const params = new URLSearchParams(location.search);
const mode = ['minus', 'gemischt'].includes(params.get('art')) ? params.get('art') : 'plus';
const requestedLevel = params.get('stufe');
const level = levels.has(requestedLevel) ? requestedLevel : 'einfach';
const { min, max } = levels.get(level);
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

function makeQuestions(operator) {
  const questions = [];
  for (let upper = min; upper <= max; upper += 1) {
    const maxRight = operator === '+' ? upper - 1 : upper;
    for (let right = 1; right <= maxRight; right += 1) {
      const left = operator === '+' ? upper - right : upper;
      const answer = operator === '+' ? left + right : left - right;
      questions.push({ expression: `${left} ${operator} ${right} = ?`, answer, operator });
    }
  }
  return shuffled(questions);
}

function makeRound() {
  if (mode === 'minus') return makeQuestions('−').slice(0, roundLength);
  if (mode !== 'gemischt') return makeQuestions('+').slice(0, roundLength);

  const plus = makeQuestions('+').slice(0, roundLength / 2);
  const minus = makeQuestions('−').slice(0, roundLength / 2);
  return shuffled([...plus, ...minus]);
}

let questions;
let questionIndex;

function showProgress(solved) {
  progress.textContent = `${solved} / ${roundLength}`;
  track.style.setProperty('--value', `${solved / roundLength * 100}%`);
}

function showQuestion() {
  const question = questions[questionIndex];
  const nearbyNumbers = Array.from({ length: max + 1 }, (_, number) => number)
    .filter(number => number !== question.answer && Math.abs(number - question.answer) <= 3);
  const alternatives = shuffled(nearbyNumbers).slice(0, 2);
  const choices = shuffled([question.answer, ...alternatives]);

  showProgress(questionIndex);
  sum.textContent = question.expression;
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

function startRound() {
  questions = makeRound();
  questionIndex = 0;
  title.textContent = questionTitle;
  roundActions.hidden = true;
  answerGroup.hidden = false;
  showQuestion();
}

function advanceRound() {
  questionIndex += 1;
  if (questionIndex < questions.length) {
    showQuestion();
    return;
  }

  feedback.textContent = '';
  title.textContent = 'Super gemacht!';
  sum.textContent = `${roundLength} / ${roundLength}`;
  answerGroup.hidden = true;
  roundActions.hidden = false;
  replay.focus();
}

function replaceQuestion() {
  const { operator } = questions[questionIndex];
  const roundExpressions = new Set(questions.map(question => question.expression));
  questions[questionIndex] = makeQuestions(operator).find(question => !roundExpressions.has(question.expression));
  showQuestion();
}

function pauseAfterAnswer(showNextQuestion) {
  for (const answerButton of answerButtons) {
    answerButton.setAttribute('aria-disabled', 'true');
  }
  setTimeout(showNextQuestion, answerDelay);
}

answerButtons.forEach(button => {
  button.addEventListener('click', () => {
    if (button.hasAttribute('aria-disabled')) return;

    if (Number(button.textContent) !== questions[questionIndex].answer) {
      button.classList.add('incorrect');
      feedback.textContent = 'Schau genau. Versuch’s noch mal!';
      if (level === 'schwer') pauseAfterAnswer(replaceQuestion);
      return;
    }

    button.classList.add('correct');
    feedback.textContent = 'Richtig!';
    showProgress(questionIndex + 1);
    thinkingFox.hidden = true;
    cheeringFox.hidden = false;
    pauseAfterAnswer(advanceRound);
  });
});

replay.addEventListener('click', () => {
  startRound();
  title.focus();
});

startRound();
