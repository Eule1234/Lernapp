const questions = [
  { similar: ['kuh', 'elefant', 'clownfisch'], odd: 'auto' },
  { similar: ['apfel', 'banane', 'erdbeere'], odd: 'schluessel' },
  { similar: ['t-shirt', 'schnuerschuhe', 'muetze'], odd: 'baum' },
  { similar: ['brot', 'kaese', 'karotte'], odd: 'ball' },
  { similar: ['rucksack', 'bleistift', 'schere'], odd: 'bett' }
];
const game = document.querySelector('.odd-game');
const answers = game.querySelector('.answers');
const progress = game.querySelector('#odd-progress');
const track = game.querySelector('.progress .track');
const feedback = game.querySelector('.odd-feedback');
const fox = game.querySelector('.logic-fox');
const sound = game.querySelector('.sound');
const questionText = game.querySelector('h1').textContent;
const answerDelay = 2000;
let solved = 0;
let waiting = false;

function showProgress() {
  progress.textContent = `${solved} / ${questions.length}`;
  track.style.setProperty('--value', `${solved / questions.length * 100}%`);
}

function makeCard(key, oddKey) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.setAttribute('aria-label', spielmotive.words[key]);

  const frame = document.createElement('span');
  frame.className = 'odd-picture';
  const image = document.createElement('img');
  image.alt = '';
  const tile = spielmotive.tiles.indexOf(key);
  if (tile >= 0) {
    image.className = 'tile';
    image.style.setProperty('--column', tile % 4);
    image.style.setProperty('--row', Math.floor(tile / 4));
  }
  image.src = `assets/03-Spielmotive/${tile >= 0 ? 'alltagsbilder' : key}.png`;

  frame.append(image);
  card.append(frame);
  card.addEventListener('click', () => checkAnswer(card, key === oddKey));
  return card;
}

function showQuestion() {
  const { similar, odd } = questions[solved];
  const options = [...similar, odd];
  for (let index = options.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [options[index], options[other]] = [options[other], options[index]];
  }

  waiting = false;
  fox.classList.remove('cheering');
  feedback.textContent = '';
  answers.replaceChildren(...options.map(key => makeCard(key, odd)));
  readQuestion();
}

function checkAnswer(card, correct) {
  if (waiting || card.hasAttribute('aria-disabled')) return;
  vorlesen.stop();
  card.dataset.result = correct ? 'correct' : 'incorrect';
  card.setAttribute('aria-disabled', 'true');
  if (!correct) {
    feedback.textContent = 'Das ist noch nicht richtig. Versuch’s noch mal!';
    vorlesen.speak(feedback.textContent);
    return;
  }

  waiting = true;
  fox.classList.add('cheering');
  solved += 1;
  showProgress();
  feedback.textContent = solved === questions.length ? 'Super gemacht!' : 'Richtig!';
  vorlesen.speak(feedback.textContent);
  for (const answer of answers.children) answer.setAttribute('aria-disabled', 'true');
  setTimeout(() => {
    if (solved === questions.length) {
      location.assign('passt-nicht-erfolg.html');
      return;
    }

    const focusNext = answers.contains(document.activeElement);
    showQuestion();
    if (focusNext) answers.firstElementChild.focus();
  }, answerDelay);
}

function startRound() {
  solved = 0;
  showProgress();
  showQuestion();
}

window.addEventListener('pageshow', event => {
  if (event.persisted && solved === questions.length) startRound();
});
function readQuestion() {
  if (waiting) return;
  const options = [...answers.children]
    .filter(element => !element.hasAttribute('aria-disabled'))
    .map(element => ({ element, text: element.getAttribute('aria-label') }));
  vorlesen.speak([{ text: questionText }, ...options]);
}

vorlesen.connect(sound, readQuestion);
startRound();
