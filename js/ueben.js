const board = document.querySelector('.review');
const list = document.querySelector('#practice-list');
const title = document.querySelector('#practice-title');
const hint = document.querySelector('#practice-hint');
const navigation = document.querySelector('#practice-pages');
const perPage = 3;
let page = 0;
let childId;
let timer;

function motif(key) {
  const frame = document.createElement('span');
  frame.className = 'odd-picture';
  const img = new Image();
  img.alt = spielmotive.words[key];
  const tile = spielmotive.tiles.indexOf(key);
  if (tile >= 0) {
    img.className = 'tile';
    img.style.setProperty('--column', tile % 4);
    img.style.setProperty('--row', Math.floor(tile / 4));
  }
  img.src = 'assets/03-Spielmotive/' + (tile < 0 ? key + '.png' : 'alltagsbilder.webp');
  frame.append(img);
  return frame;
}

function label(text) {
  const span = document.createElement('span');
  span.textContent = text;
  return span;
}

function exerciseCard(task) {
  const button = document.createElement('button');
  button.className = 'card exercise';
  const red = task.errors >= attempts.limit;
  button.dataset.status = red ? 'red' : 'orange';
  const names = {quiz:'Wahr oder falsch?', matrix:'Muster-Matrix', shapes:'Formen', mathe:'Mathe', lesen:'Lesen', odd:'Logik', order:'Logik', einkaufen:'Einkaufen',
    morgenroutine:'Morgenroutine', reihenfolge:'Wissen'};
  const preview = document.createElement('div');
  preview.className = 'preview-task';
  if (task.kind === 'lesen') preview.append(motif(task.target));
  else if (task.kind === 'odd') {
    preview.classList.add('samples');
    for (const key of task.options) preview.append(motif(key));
  } else if (task.kind === 'einkaufen') preview.append(illustration(task.target));
  else preview.append(label(task.title));
  button.append(label(names[task.kind]), preview, label(red ? '↻ Nochmal üben' : '✓ Später gelöst'));
  button.onclick = () => startExercise(task);
  return button;
}

function overview() {
  clearTimeout(timer);
  const child = family.selected();
  if (!child) return location.replace('profilauswahl.html');
  if (childId !== child.id) page = 0;
  childId = child.id;
  board.classList.remove('practising');
  board.querySelector('.back').href = 'spielauswahl.html';
  title.textContent = 'Nochmal üben';
  const tasks = Object.values(child.practice || {}).sort((a,b) =>
    Number(b.errors >= attempts.limit) - Number(a.errors >= attempts.limit) || b.saved - a.saved);
  const pages = Math.ceil(tasks.length / perPage);
  page = Math.max(0, Math.min(page, pages - 1));
  list.inert = false;
  list.replaceChildren(...tasks.slice(page * perPage, (page + 1) * perPage).map(exerciseCard));
  hint.textContent = tasks.length ? 'Tippe auf eine Karte zum Üben.' : 'Alles geschafft! Hier gibt es gerade nichts zu üben.';
  if (!tasks.length) {
    const fox = new Image();
    fox.src = 'assets/icon-192.png';
    fox.alt = 'Fröhlicher Fuchs';
    fox.className = 'empty-fox';
    list.append(fox);
  }
  navigation.hidden = pages <= 1;
  navigation.querySelector('span').textContent = (page + 1) + ' / ' + pages;
  navigation.firstElementChild.disabled = !page;
  navigation.lastElementChild.disabled = page + 1 >= pages;
}

function startExercise(task) {
  if (task.kind === 'quiz') {
    location.assign('quiz.html?ueben=' + encodeURIComponent(task.id));
    return;
  }
  if (task.kind === 'matrix') {
    location.assign('matrix.html?ueben=' + encodeURIComponent(task.id));
    return;
  }
  if (task.kind === 'shapes') {
    location.assign('formen.html?ueben=' + encodeURIComponent(task.id));
    return;
  }
  if (task.kind === 'order') {
    location.assign('reihenfolge.html?von=logik&ueben=' + encodeURIComponent(task.target));
    return;
  }
  let errors = 0;
  const mistakes = [];
  board.classList.add('practising');
  board.querySelector('.back').href = 'ueben.html';
  title.textContent = task.prompt;
  hint.textContent = 'Tippe auf die richtige Antwort.';
  navigation.hidden = true;
  list.replaceChildren();
  if (task.kind === 'lesen') list.append(motif(task.target));
  for (const key of task.options) {
    const button = document.createElement('button');
    button.className = 'card option';
    button.value = key;
    if (task.kind === 'lesen') button.textContent = spielmotive.words[key];
    else if (task.kind === 'mathe') button.textContent = key;
    else if (task.kind === 'odd') button.append(motif(key));
    else button.append(illustration(key), label(knowledge.labels[key]));
    button.onclick = () => {
      if (list.inert) return;
      const correct = key === task.target;
      if (!correct) {
        errors = Math.min(errors + 1, attempts.limit - 1);
        if (task.kind === 'odd') mistakes.push(spielmotive.words[key]);
        button.classList.add('miss');
      }
      if (task.kind === 'odd') attempts.logic(childId, task, mistakes, correct);
      else if (correct) family.updateSelected(childId, child => attempts.mark(child, task, errors));
      if (!correct) {
        hint.textContent = 'Versuch’s noch mal!';
        attempts.retry(list, () => button.classList.remove('miss'));
        return;
      }
      foxMotion.celebrate(board, 1100);
      list.inert = true;
      const answer = [...list.querySelectorAll('button')].find(b => b.value === String(task.target));
      answer.classList.add('right');
      hint.textContent = errors ? 'Jetzt stimmt’s!' : 'Geschafft! Die Karte ist weg.';
      timer = setTimeout(overview, 1300);
    };
    list.append(button);
  }
}

navigation.firstElementChild.onclick = () => { page--; overview(); };
navigation.lastElementChild.onclick = () => { page++; overview(); };
window.addEventListener('pageshow', overview);
window.addEventListener('pagehide', () => clearTimeout(timer));
