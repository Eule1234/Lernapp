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
  feedback.textContent = '';
  answers.replaceChildren(...options.map(key => makeCard(key, odd)));
}

function checkAnswer(card, correct) {
  if (waiting || card.hasAttribute('aria-disabled')) return;
  card.dataset.result = correct ? 'correct' : 'incorrect';
  card.setAttribute('aria-disabled', 'true');
  if (!correct) {
    feedback.textContent = 'Versuch’s noch mal!';
    return;
  }

  waiting = true;
  solved += 1;
  showProgress();
  feedback.textContent = 'Richtig!';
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
startRound();
