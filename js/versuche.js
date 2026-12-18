// Eine Karte pro Aufgabe. Übungsrunden verändern weder Sterne noch Level.
const attempts = (() => {
  const limit = 3;

  function show(errors = 0) {
    const board = document.querySelector('main');
    let hearts = board.querySelector('.lives');
    if (!hearts) {
      hearts = document.createElement('div');
      hearts.className = 'lives pill';
      hearts.setAttribute('role', 'img');
      board.append(hearts);
    }
    const remaining = Math.max(0, limit - errors);
    hearts.hidden = false;
    hearts.setAttribute('aria-label', remaining + ' von 3 Leben');
    hearts.textContent = '♥'.repeat(remaining) + '♡'.repeat(limit - remaining);
  }

  // Die Herzen gehören zur gesamten Runde, die Fehlermarkierung zur einzelnen Aufgabe.
  function count(round, correct) {
    round.lostHearts ??= 0;
    if (!correct) round.lostHearts++;
    return round.lostHearts >= limit;
  }

  function gameOver(stars) {
    show(limit);
    const dialog = document.createElement('dialog');
    dialog.id = 'game-over';
    dialog.setAttribute('aria-labelledby', 'lost-title');
    dialog.innerHTML = `
      <img src="assets/icon-192.png" alt="">
      <div aria-hidden="true">♡ ♡ ♡</div>
      <h2 id="lost-title">Du hast alle 3 Leben verloren.</h2>
      <p>Deine Sterne bleiben erhalten. Lass uns die kniffligen Aufgaben noch einmal üben!</p>
      <a class="action" href="ueben.html" autofocus>↻ Jetzt üben</a>
      <a href="spielauswahl.html">Zur Spielauswahl</a>`;
    if (stars) dialog.querySelector('p').textContent =
      'Du behältst ' + (stars === 1 ? 'deinen Stern' : 'deine ' + stars + ' Sterne') + '. Übe die kniffligen Aufgaben noch einmal!';
    dialog.addEventListener('cancel', event => event.preventDefault());
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('pagehide', () => dialog.remove(), {once:true});
  }

  function mark(child, task, errors) {
    if (!errors) {
      if (child.practice) delete child.practice[task.id];
      return;
    }
    child.practice ??= {};
    child.practice[task.id] = {...task, errors, saved: Date.now()};
  }

  function logic(childId, task, wrong, finished, lost = false) {
    family.updateSelected(childId, child => {
      if (wrong.length) {
        child.logicErrors ??= {};
        child.logicErrors[task.id] = {
          title: task.title, solution: task.solution, wrong, saved: Date.now()
        };
      }
      if (finished) mark(child, task, lost ? limit : Math.min(wrong.length, limit - 1));
    });
  }

  // Kurz sperren, damit ein Doppeltipp kein zweites Herz kostet.
  function retry(container, reset) {
    container.inert = true;
    setTimeout(() => {
      reset?.();
      container.inert = false;
    }, 650);
    if (typeof foxMotion !== 'undefined') foxMotion.encourage(container.closest('main'));
  }

  return {limit, show, count, gameOver, mark, logic, retry};
})();
