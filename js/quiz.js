(() => {
  const board = document.querySelector('.quiz-game');
  const panel = board.querySelector('.quiz-panel');
  const statement = document.querySelector('#statement');
  const answers = document.querySelector('#answers');
  const status = panel.querySelector('[role=status]');
  const review = new URLSearchParams(location.search).get('ueben');
  let childId, round, task, timer;

  function read() {
    vorlesen.speak('Wahr oder falsch? ' + task.prompt);
  }

  function draw() {
    if (!review) {
      task = round.tasks[round.index];
      attempts.show(round.lostHearts);
    }
    statement.textContent = task.prompt;
    status.textContent = review ? 'Üben' : 'Level ' + round.skill + ' · Aussage ' +
      (round.index + 1) + ' von ' + round.tasks.length + ' · ★ ' + round.stars;
    for (const button of answers.children) button.className = '';
    answers.inert = false;
    read();
  }

  function open() {
    const child = family.selected();
    if (!child) return location.replace('profilauswahl.html');
    childId = child.id;
    if (review) {
      const saved = child.practice?.[review];
      if (saved?.kind !== 'quiz') return location.replace('ueben.html');
      task = {...saved, wrong:[]};
      board.querySelector('.back').href = 'ueben.html';
    } else {
      round = knowledge.start(childId, true);
    }
    draw();
  }

  function finish() {
    panel.hidden = true;
    board.querySelector('.lives').hidden = true;
    document.querySelector('#question').textContent = 'Geschafft! ★ ' + round.stars + ' von 10';
    document.querySelector('#done').hidden = false;
    foxMotion.finishRound(board);
    vorlesen.speak('Geschafft! Du hast ' + round.stars + ' von zehn Sternen gesammelt.');
  }

  function choose(button) {
    if (answers.inert) return;
    const choice = button.value;
    const correct = choice === task.target;
    vorlesen.stop();
    if (review) {
      if (!correct) task.wrong.push(choice);
      else family.updateSelected(childId, child => attempts.mark(child, task, Math.min(2, task.wrong.length)));
    } else {
      const result = knowledge.answer(childId, round, choice);
      round = result.round;
      attempts.show(round.lostHearts);
      if (result.lost) {
        answers.inert = true;
        return attempts.gameOver(round.stars);
      }
    }
    if (!correct) {
      status.textContent = 'Versuch es noch einmal!';
      button.className = 'miss';
      attempts.retry(answers, () => { button.className = ''; });
      return;
    }
    answers.inert = true;
    button.className = 'right';
    status.textContent = 'Richtig! Die Aussage ist ' + knowledge.labels[choice].toLowerCase() + '.';
    foxMotion.celebrate(board, 1000);
    timer = setTimeout(() => {
      if (review) return location.replace('ueben.html');
      if (round.index === round.tasks.length) return finish();
      draw();
    }, 1200);
  }

  for (const button of answers.children) button.onclick = () => choose(button);
  vorlesen.connect(board.querySelector('.sound'), () => {
    if (panel.hidden) vorlesen.speak(document.querySelector('#question').textContent);
    else if (task) read();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && panel.hidden) return location.replace('wissen-auswahl.html');
    open();
  });
  window.addEventListener('pagehide', () => clearTimeout(timer));
})();
