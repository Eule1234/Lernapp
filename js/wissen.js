const daily = document.querySelector('main');
const stage = location.pathname.split('/').pop().split('.')[0];
const soundButton = daily.querySelector('.sound');
const feedback = daily.querySelector('[role=status]');
const points = daily.querySelector('.daily-stars');
let current;
let childId;
let locked;
let timer;
let instruction;

function shoppingList(step) {
  const list = daily.querySelector('.clipboard');
  list.replaceChildren();
  for (const [index, item] of current.tasks.slice(0, 3).entries()) {
    const row = document.createElement('div');
    row.setAttribute('role', 'img');
    row.className = index < step ? 'checked' : index === step ? 'wanted' : '';
    row.setAttribute('aria-label', knowledge.labels[item.target]);
    if (current.skill >= 4 && index >= step) {
      row.textContent = '?';
      row.setAttribute('aria-label', item.prompt);
    } else row.append(illustration(item.target));
    list.append(row);
  }
}

function readKnowledgeQuestion() {
  if (locked || !instruction) return;
  if (stage === 'einkaufen') {
    vorlesen.speak(instruction);
    return;
  }

  const choices = [...daily.querySelectorAll('.answers button:not(:disabled)')]
    .map(element => ({ element, text: knowledge.labels[element.value] }));
  vorlesen.speak([{ text: instruction }, ...choices]);
}

function draw() {
  const question = current.tasks[current.index];
  if (!question || question.stage !== stage) {
    location.replace((question?.stage || 'belohnung') + '.html');
    return;
  }
  const group = current.tasks.filter(item => item.stage === stage);
  const step = group.indexOf(question);
  const shopping = stage === 'einkaufen';
  const ordering = stage === 'reihenfolge';
  attempts.show(current.lostHearts);
  points.textContent = current.stars;
  if (shopping) {
    shoppingList(step);
    instruction = current.skill >= 4 ? question.prompt : 'Finde auf der rechten Seite: ' + knowledge.labels[question.target];
    daily.querySelector('header p').textContent = instruction;
  } else if (ordering) {
    instruction = question.hint || 'Der Fuchs putzt vor dem Frühstück die Zähne.';
    daily.querySelector('header p').textContent = instruction;
  } else {
    instruction = question.prompt;
    daily.querySelector('h2').textContent = instruction;
    daily.querySelector('.progress b').textContent = (step + 1) + ' / ' + group.length;
    daily.querySelector('.track').style.setProperty('--value', (step + 1) / group.length * 100 + '%');
  }

  const container = daily.querySelector('.answers, .food');
  if (stage === 'morgenroutine') {
    const next = group[step + 1];
    next?.options.forEach(illustration);
  }
  container.dataset.count = question.options.length;
  if (ordering && container.dataset.round === current.id) {
    // Bereits platzierte Karten bleiben gesperrt. Fehlversuche gelten nur für diesen Schritt.
    for (const button of container.querySelectorAll('button')) {
      if (button.dataset.number) continue;
      button.classList.remove('missed');
      button.disabled = false;
    }
  } else {
    renderCards(container, question, group, step);
    container.dataset.round = current.id;
  }
  feedback.textContent = question.wrong.length ? 'Versuch’s noch mal!' :
    ordering ? 'Schritt ' + (step + 1) + ' von 4' :
    shopping ? 'Einkauf ' + (step + 1) + ' von 3' : 'Schau genau!';
  locked = false;
  readKnowledgeQuestion();
}

function renderCards(container, question, group, step) {
  const shopping = stage === 'einkaufen';
  const ordering = stage === 'reihenfolge';
  container.replaceChildren();
  for (const key of question.options) {
    const button = document.createElement('button');
    const label = knowledge.labels[key];
    button.type = 'button';
    button.className = 'card';
    button.value = key;
    button.setAttribute('aria-label', label);
    button.append(illustration(key));
    if (!shopping) button.append(label);
    if (ordering) {
      const position = group.slice(0, step).findIndex(item => item.target === key);
      if (position >= 0) markStep(button, position + 1);
    }
    button.onclick = () => choose(button);
    container.append(button);
  }
}

function markStep(button, number) {
  button.disabled = true;
  button.dataset.number = number;
  button.classList.add('matched');
}

function choose(button) {
  if (locked || button.parentElement?.inert || button.disabled || button.dataset.number || !button.isConnected) return;
  const step = current.tasks.slice(0, current.index).filter(task => task.stage === stage).length;
  const announcement = stage === 'einkaufen' ? [] : [{ element: button, text: knowledge.labels[button.value] }];
  vorlesen.stop();
  try {
    const result = knowledge.answer(childId, current, button.value);
    current = result.round;
    if (result.lost) {
      locked = true;
      return attempts.gameOver(current.stars);
    }
    attempts.show(current.lostHearts);
    if (!result.correct) {
      button.classList.add('missed');
      attempts.retry(button.parentElement, () => button.classList.remove('missed'));
      feedback.textContent = 'Versuch’s noch mal!';
      vorlesen.speak([...announcement, { text: feedback.textContent }]);
      return;
    }
    foxMotion.celebrate(daily, 820);
    locked = true;
    const target = current.tasks[current.index - 1].target;
    const solution = [...button.parentElement.children].find(item => item.value === target);
    solution.classList.add('matched');
    if (stage === 'reihenfolge') markStep(solution, step + 1);
    if (stage === 'einkaufen') shoppingList(step + 1);
    points.textContent = current.stars;
    feedback.textContent = result.earned ? 'Richtig! +1 Stern' : 'Jetzt stimmt’s!';
    if (current.index === current.tasks.length) {
      announcement.push({ text: 'Super gemacht! Du hast alle Aufgaben gelöst!' });
    }
    if (announcement.length) {
      // Wenn der Browser die Ansage unterdrückt, kann die Runde trotzdem weitergehen.
      timer = setTimeout(draw, 6500);
      vorlesen.speak(announcement, {
        onFinish() {
          clearTimeout(timer);
          timer = setTimeout(draw, 450);
        }
      });
    } else {
      timer = setTimeout(draw, 850);
    }
  } catch {
    locked = true;
    feedback.textContent = 'Öffne Wissen bitte erneut.';
  }
}

function openPage() {
  const child = family.selected();
  if (!child) return location.replace('profilauswahl.html');
  childId = child.id;
  const stats = child.knowledge;
  if (stage === 'alltag') {
    const play = daily.querySelector('.action');
    play.href = 'einkaufen.html';
    play.setAttribute('aria-label', 'Spiel starten');
    daily.querySelector('.wood p').textContent = 'Entdecke, was du im Alltag brauchst!';
    if (stats?.active) {
      play.href = stats.active.tasks[stats.active.index].stage + '.html';
      play.setAttribute('aria-label', 'Spiel fortsetzen');
      daily.querySelector('.wood p').textContent = 'Weiter bei Aufgabe ' + (stats.active.index + 1) + ' von 10';
    }
    return;
  }
  if (stage === 'belohnung') {
    if (!stats?.last) return location.replace('alltag.html');
    const {stars, total} = stats.last;
    daily.querySelector('p').textContent = stars + ' von ' + total + ' Aufgaben direkt richtig!';
    daily.querySelector('#reward-text').textContent = '+' + stars + (stars === 1 ? ' Stern' : ' Sterne');
    vorlesen.readRoundEnd(daily);
    return;
  }
  if (!stats?.active && stage !== 'einkaufen') return location.replace('alltag.html');
  current = knowledge.start(childId);
  if (stage === 'reihenfolge') delete daily.querySelector('.answers').dataset.round;
  draw();
}

const logicPreview = stage === 'reihenfolge' && query.get('von') === 'logik';
if (!logicPreview && stage === 'reihenfolge') {
  daily.classList.add('daily');
  daily.querySelectorAll('.action').forEach(link => link.remove());
  daily.querySelector('.back').href = 'alltag.html';
  daily.querySelector('header h1').textContent = 'Tippe die Schritte der Reihe nach an!';
  daily.querySelector('header p').textContent = 'Der Fuchs putzt vor dem Frühstück die Zähne.';
  daily.querySelector('.daily-score').hidden = false;
  feedback.hidden = false;
}
if (soundButton && !logicPreview) {
  vorlesen.connect(soundButton, () => {
    if (stage === 'belohnung') vorlesen.readRoundEnd(daily);
    else readKnowledgeQuestion();
  });
}

if (!logicPreview) {
  window.addEventListener('pageshow', openPage);
  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
  });
}
