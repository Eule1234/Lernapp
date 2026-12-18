const access = document.querySelector('#access');
const manage = document.querySelector('#manage');
const username = document.querySelector('#username');
const step = document.querySelector('#step');
const restart = document.querySelector('#restart');
const form = document.querySelector('#new-child');
const feedback = document.querySelector('#feedback');
const pad = document.querySelector('.pad');
const dots = document.querySelectorAll('.digits i');
const storageError = 'Speichern nicht möglich. Bitte Browser prüfen.';
let setup, firstPin, digits, busy;
let session = 0;
let pinLength;
let unlocked = false;

function pauseMessage() {
  const seconds = family.waitSeconds();
  return seconds ? 'Bitte ' + seconds + ' Sekunden warten.' : '';
}

function updateDigits(value) {
  digits = value;
  dots.forEach((dot, index) => dot.classList.toggle('filled', index < digits.length));
}

function promptPin(message = '') {
  updateDigits('');
  step.classList.toggle('error', Boolean(message));
  step.textContent = message || (firstPin ? 'PIN wiederholen' :
    (setup ? 'Neue PIN wählen' : 'PIN eingeben') + ' · ' + pinLength + ' Ziffern');
  username.readOnly = Boolean(firstPin);
  restart.hidden = !firstPin;
}

const idleLimit = 5 * 60 * 1000;
let idleTimer;

function renewSession() {
  if (!unlocked || manage.hidden) return;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(lock, idleLimit);
}

function lock() {
  clearTimeout(idleTimer);
  document.querySelector('#install-help')?.close();
  session++;
  unlocked = false;
  busy = false;
  firstPin = '';
  username.value = '';
  form.reset();
  feedback.textContent = '';
  document.querySelector('#children').replaceChildren();
  manage.hidden = true;
  access.hidden = false;
  try {
    const account = family.read();
    setup = !account;
    pinLength = setup ? family.newPinLength : account.pinLength ?? 4;
    dots.forEach((dot, index) => { dot.hidden = index >= pinLength; });
    document.querySelector('#heading').textContent = setup ? 'Elternkonto erstellen' : 'Für Eltern';
    promptPin(setup ? '' : pauseMessage());
  } catch {
    promptPin(storageError);
    busy = true;
  }
}

async function unlock() {
  const name = username.value.trim();
  if (setup && !firstPin) {
    firstPin = digits;
    promptPin();
    return;
  }
  if (setup && firstPin !== digits) {
    firstPin = '';
    promptPin('PINs verschieden. Neue PIN wählen.');
    return;
  }

  const attempt = session;
  busy = true;
  username.readOnly = true;
  step.textContent = 'Einen Moment …';
  try {
    if (setup) await family.create(name, digits);
    else if (!await family.verify(name, digits)) {
      if (session === attempt) promptPin(pauseMessage() || 'Benutzername oder PIN falsch.');
      return;
    }
    if (session !== attempt) return;
    firstPin = '';
    updateDigits('');
    username.value = '';
    renderChildren();
    access.hidden = true;
    unlocked = true;
    manage.hidden = false;
    renewSession();
    form.elements.childName.focus();
  } catch {
    if (session === attempt) promptPin(storageError);
  } finally {
    if (session === attempt) busy = false;
  }
}

function enter(key) {
  if (busy || access.hidden) return;
  if (!setup) {
    try {
      const message = pauseMessage();
      if (message) return promptPin(message);
    } catch {
      return promptPin(storageError);
    }
  }
  if (key === '⌫') {
    updateDigits(digits.slice(0, -1));
    return;
  }
  if (!username.value.trim()) {
    promptPin('Bitte Benutzernamen eingeben.');
    username.focus();
    return;
  }
  username.blur();
  if (!digits) promptPin();
  updateDigits(digits + key);
  if (digits.length === pinLength) unlock();
}

pad.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) enter(button.textContent);
});
document.addEventListener('keydown', event => {
  if (access.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target === username && !username.readOnly) {
    if (event.key === 'Enter') pad.querySelector('button').focus();
    return;
  }
  if (/^\d$/.test(event.key) || event.key === 'Backspace') {
    event.preventDefault();
    if (!event.repeat) enter(event.key === 'Backspace' ? '⌫' : event.key);
  }
});
restart.onclick = () => {
  if (!busy) {
    firstPin = '';
    promptPin();
  }
};

function readingReport(child) {
  const stats = child.reading;
  const report = document.createElement('div');
  report.className = 'reading-report';
  const title = document.createElement('strong');
  const detail = document.createElement('p');
  const last = stats?.last;
  title.textContent = 'Lesen · ' + (last ? last.stars + ' von ' + last.total + ' direkt richtig' : 'Noch keine fertige Runde');
  if (last) {
    detail.textContent = last.practice.length
      ? 'Noch üben: ' + last.practice.join(', ')
      : 'Alle Wörter auf Anhieb erkannt!';
  }
  if (stats?.active) {
    detail.textContent += ' Laufende Runde: ' + stats.active.index + ' von ' + stats.active.questions.length + ' bearbeitet.';
  }
  report.append(title, detail);
  return report;
}

function mathReport(child) {
  const report = document.createElement('div');
  report.className = 'math-report';
  const modes = {plus: 'Plus', minus: 'Minus', gemischt: 'Gemischt'};
  const games = Object.values(child.math || {}).filter(game =>
    game.last || game.active?.revision);
  if (!games.length) {
    report.textContent = 'Mathe · Noch nicht gespielt';
    return report;
  }

  for (const game of games) {
    const heading = document.createElement('strong');
    heading.textContent = 'Mathe · ' + modes[game.mode] + ' · ' + game.level;
    report.append(heading);
    if (game.active?.revision) {
      const active = game.active;
      const text = 'Laufende Runde: ' + active.index + ' von ' + active.questions.length + ' bearbeitet';
      appendMathResult(report, text, active.mistakes);
    }
    if (game.last) {
      const last = game.last;
      const text = 'Letzte Runde: ' + last.stars + ' von ' + last.total + ' direkt richtig';
      appendMathResult(report, text, last.mistakes);
    }
  }
  return report;
}

function appendMathResult(report, text, mistakes) {
  const score = document.createElement('p');
  score.textContent = text;
  report.append(score);
  if (!mistakes.length) return;
  const practice = document.createElement('b');
  practice.textContent = 'Noch üben';
  report.append(practice);
  for (const mistake of mistakes) {
    const line = document.createElement('p');
    const solution = mistake.expression.replace('?', String(mistake.solution));
    line.textContent = solution + ' · gewählt: ' + mistake.choices.join(', ');
    report.append(line);
  }
}

function knowledgeReport(child, quiz = false) {
  const report = document.createElement('div');
  report.className = 'math-report';
  const stats = quiz ? child.quiz : child.knowledge;
  const title = document.createElement('strong');
  title.textContent = quiz ? 'Wissen · Wahr oder falsch?' : 'Wissen · Alltagsspiel';
  report.append(title);

  function line(text) {
    const p = document.createElement('p');
    p.textContent = text;
    report.append(p);
  }

  function practice(tasks) {
    for (const task of tasks) {
      if (!task.wrong.length) continue;
      const chosen = [...new Set(task.wrong)].map(key => knowledge.labels[key]).join(', ');
      line(task.prompt + ' · Richtig: ' + knowledge.labels[task.target] + ' · gewählt: ' + chosen);
    }
  }

  if (!stats) line('Noch nicht gespielt');
  if (stats?.active) {
    line('Laufende Runde: ' + stats.active.index + ' von ' + stats.active.tasks.length + ' bearbeitet');
    practice(stats.active.tasks);
  }
  if (stats?.last) {
    const last = stats.last;
    line('Letzte Runde: ' + last.stars + ' von ' + last.total + ' direkt richtig');
    if (last.mistakes.length) line('Noch üben');
    practice(last.mistakes);
  }
  return report;
}

function logicReport(child) {
  const report = document.createElement('details');
  report.className = 'math-report';
  const summary = document.createElement('summary');
  const errors = Object.values(child.logicErrors || {}).sort((a, b) => b.saved - a.saved);
  summary.textContent = 'Logik · ' + (errors.length ? 'Fehler ansehen (' + errors.length + ')' : 'Keine Fehler gespeichert');
  report.append(summary);
  for (const item of errors) {
    const title = document.createElement('strong');
    title.textContent = item.title;
    const line = document.createElement('p');
    line.textContent = 'Richtig: ' + item.solution + ' · gewählt: ' + [...new Set(item.wrong)].join(' / ');
    report.append(title, line);
  }
  return report;
}

function renderChildren() {
  const list = document.querySelector('#children');
  list.replaceChildren();
  const children = family.read().children;
  if (!children.length) list.textContent = 'Noch kein Profil. Lege das erste Kind an.';
  for (const child of children) {
    const row = document.createElement('li');
    const birth = child.birthday.split('-').reverse().join('.');
    const panel = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = child.name + ' · ' + birth;
    const stars = child.stars || 0;
    const total = document.createElement('p');
    total.className = 'star-total';
    total.textContent = '★ ' + stars + (stars === 1 ? ' Stern' : ' Sterne') + ' insgesamt';
    panel.append(summary, total, readingReport(child), mathReport(child), logicReport(child), knowledgeReport(child), knowledgeReport(child, true));
    row.append(panel);
    list.append(row);
  }
}

form.elements.birthday.max = family.today();
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!unlocked || manage.hidden) return;
  const data = new FormData(form);
  const name = data.get('childName').trim();
  if (!name) {
    feedback.textContent = 'Bitte einen Namen eingeben.';
    return;
  }
  try {
    family.addChild(name, data.get('birthday'), data.get('avatar'));
    form.reset();
    renderChildren();
    feedback.textContent = 'Profil für ' + name + ' gespeichert.';
    form.elements.childName.focus();
  } catch {
    feedback.textContent = storageError;
  }
});

// Auf gemeinsam genutzten Geräten die Elternansicht beim Wechsel sperren.
for (const event of ['pointerdown', 'keydown', 'input', 'scroll']) {
  document.addEventListener(event, renewSession, {capture:true, passive:true});
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lock();
});
window.addEventListener('storage', event => {
  if (event.key === null) return lock();
  if (event.key !== 'entdeckerland.familie') return;
  try {
    const before = JSON.parse(event.oldValue);
    const after = JSON.parse(event.newValue);
    if (!before || !after || before.salt !== after.salt || before.hash !== after.hash ||
        before.username !== after.username) lock();
  } catch {
    lock();
  }
});
document.querySelector('#logout').onclick = lock;
window.addEventListener('pagehide', lock);
// Das defer-Skript läuft vor dem Abschluss des Seitenaufbaus. Eingaben beim ersten
// pageshow behalten, bei Rückkehr aus dem Browser-Cache wieder sperren.
lock();
window.addEventListener('pageshow', event => {
  if (event.persisted) lock();
});
