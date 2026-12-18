const oddRound = startLogicRound('odd');
const questions = [
  { similar: ['kuh', 'elefant', 'clownfisch'], odd: 'auto' },
  { similar: ['apfel', 'banane', 'erdbeere'], odd: 'schluessel' },
  { similar: ['t-shirt', 'schnuerschuhe', 'muetze'], odd: 'baum' },
  { similar: ['brot', 'kaese', 'karotte'], odd: 'ball' },
  { similar: ['rucksack', 'bleistift', 'schere'], odd: 'bett' }
];
const hints = ['Tiere', 'Früchte', 'Kleidung', 'Lebensmittel', 'Schulsachen'];
const trickyQuestions = [
  { similar: ['apfel', 'banane', 'trauben'], odd: 'karotte' },
  { similar: ['auto', 'lok', 'ball'], odd: 'buch' },
  { similar: ['t-shirt', 'muetze', 'schnuerschuhe'], odd: 'rucksack' },
  { similar: ['kuh', 'elefant', 'clownfisch'], odd: 'pfote' },
  { similar: ['buch', 'bleistift', 'schere'], odd: 'loeffel' }
];
if (oddRound?.skill >= 4) {
  const count = oddRound.skill === 4 ? 2 : trickyQuestions.length;
  questions.splice(0, count, ...trickyQuestions.slice(0, count));
}
const game = document.querySelector('.odd-game');
const answers = game.querySelector('.answers');
const progress = game.querySelector('#odd-progress');
const track = game.querySelector('.progress .track');
const feedback = game.querySelector('.odd-feedback');
const sound = game.querySelector('.sound');
const answerDelay = 2000;
let solved = oddRound?.state.solved ?? 0;
let firstTry = oddRound?.state.firstTry ?? 0;
let wrong;
let practiceTask;
let waiting = false;

function showProgress() {
  progress.textContent = `${solved} / ${questions.length}`;
  track.style.setProperty('--value', `${solved / questions.length * 100}%`);
}

function makeCard(key, oddKey) {
  const card = document.createElement('button');
  card.type = 'button';
  card.value = key;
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
  image.src = `assets/03-Spielmotive/${tile >= 0 ? 'alltagsbilder.webp' : key + '.png'}`;

  frame.append(image);
  card.append(frame);
  card.addEventListener('click', () => checkAnswer(card, key === oddKey));
  return card;
}

function saveQuestion() {
  oddRound.save({solved, firstTry, wrong, options: practiceTask.options});
}

function showQuestion(saved = {}) {
  const { similar, odd } = questions[solved];
  const options = [...similar, odd];
  if (oddRound.skill === 1) options.splice(2, 1);
  wrong = saved.wrong || [];
  attempts.show(oddRound.lostHearts);
  for (let index = options.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [options[index], options[other]] = [options[other], options[index]];
  }

  if (saved.options) options.splice(0, options.length, ...saved.options);
  practiceTask = {
    id: 'logik:odd:' + odd + ':' + similar.join('-'), kind: 'odd',
    title: 'Was passt nicht dazu?', prompt: 'Was passt nicht dazu?',
    target: odd, solution: spielmotive.words[odd], options
  };
  saveQuestion();
  waiting = false;
  feedback.textContent = wrong.length ? 'Versuch’s noch mal!' : oddRound.skill <= 2 ? 'Tipp: ' + hints[solved] : '';
  answers.replaceChildren(...options.map(key => makeCard(key, odd)));
  readQuestion();
}

function readQuestion() {
  if (waiting) return;
  const options = [...answers.children].map(element => ({ element, text: spielmotive.words[element.value] }));
  const hint = feedback.textContent.startsWith('Tipp:') ? [{ text: feedback.textContent }] : [];
  vorlesen.speak([{ text: 'Was passt nicht dazu?' }, ...options, ...hint]);
}

function checkAnswer(card, correct) {
  if (waiting || answers.inert || card.hasAttribute('aria-disabled')) return;
  vorlesen.stop();
  if (!correct) wrong.push(spielmotive.words[card.value]);
  const lost = attempts.count(oddRound, correct);
  attempts.logic(oddRound.childId, practiceTask, wrong, correct || lost, lost);
  if (lost) {
    waiting = true;
    return attempts.gameOver(oddRound.finish(firstTry, questions.length));
  }
  attempts.show(oddRound.lostHearts);
  card.dataset.result = correct ? 'correct' : 'incorrect';
  if (!correct) {
    saveQuestion();
    feedback.textContent = 'Versuch’s noch mal!';
    vorlesen.speak('Das ist noch nicht richtig. Versuch’s noch mal!');
    attempts.retry(answers, () => delete card.dataset.result);
    return;
  }
  waiting = true;
  foxMotion.celebrate(game, 1200);
  if (!wrong.length) firstTry++;
  solved += 1;
  showProgress();
  if (solved < questions.length) oddRound.save({solved, firstTry});
  const stars = solved === questions.length ? oddRound.finish(firstTry, questions.length) : null;
  feedback.textContent = 'Richtig!' + (stars === null ? '' : ' +' + stars + ' Sterne');
  vorlesen.speak(stars === null ? 'Richtig!' : 'Super gemacht!');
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

if (oddRound) {
  vorlesen.connect(sound, readQuestion);
  showProgress();
  showQuestion(oddRound.state);
}
