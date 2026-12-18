(() => {
  const levels = [
    {size:3, count:2, seconds:6},
    {size:3, count:3, seconds:5},
    {size:4, count:4, seconds:4},
    {size:4, count:5, seconds:3.5},
    {size:5, count:6, seconds:3}
  ];
  const review = new URLSearchParams(location.search).get('ueben');
  const round = startLogicRound('matrix', Boolean(review));
  if (!round) return;
  const board = document.querySelector('.matrix-game');
  const grid = document.querySelector('#tiles');
  const question = document.querySelector('#question');
  const step = document.querySelector('#step');
  const counter = document.querySelector('#counter');
  const hint = board.querySelector('[role=status]');
  const state = round.state;
  let timer;
  let phase;

  function makeTask(skill, previous) {
    const {size, count} = levels[skill - 1];
    const cells = Array.from({length:size * size}, (_, i) => i);
    const targets = [];
    while (targets.length < count) {
      const index = Math.floor(Math.random() * cells.length);
      targets.push(cells.splice(index, 1)[0]);
    }
    targets.sort((a,b) => a - b);
    // Zwei gleiche Muster direkt nacheinander vermeiden.
    if (previous?.targets.join() === targets.join()) {
      targets[0] = cells[0];
      targets.sort((a,b) => a - b);
    }
    return {
      id:'matrix-' + skill + '-' + targets.join('-'), kind:'matrix', skill, targets,
      title:'Muster ' + size + ' × ' + size + ' · ' + count + ' Felder',
      solution:targets.map(n => n + 1).join(', ')
    };
  }

  if (review) {
    const task = family.selected().practice?.[review];
    if (task?.kind !== 'matrix') return location.replace('ueben.html');
    board.querySelector('.back').href = 'ueben.html';
    state.task = task;
  }
  if (!state.task) state.task = makeTask(round.skill);
  if (!state.found) {
    Object.assign(state, {found:[], wrong:[], index:0, stars:0});
    round.save(state);
  }
  const {size, seconds} = levels[state.task.skill - 1];
  document.querySelector('#matrix-level').textContent = 'Level ' + state.task.skill;
  grid.dataset.size = size;

  function mark(tile, style, symbol) {
    tile.className = style;
    tile.textContent = symbol;
  }

  function recall() {
    phase = 'recall';
    question.textContent = 'Tippe die gemerkten Felder an!';
    counter.textContent = state.found.length + ' / ' + state.task.targets.length;
    hint.textContent = 'Felder gefunden';
    for (const [i, tile] of Array.from(grid.children).entries()) {
      tile.disabled = state.found.includes(i) || state.wrong.includes(String(i + 1));
      if (state.found.includes(i)) mark(tile, 'found', '✓');
      else if (tile.disabled) mark(tile, 'miss', '×');
      else mark(tile, '', '');
    }
    grid.inert = false;
  }

  function preview() {
    clearTimeout(timer);
    phase = 'preview';
    grid.inert = true;
    if (!review) attempts.show(round.lostHearts);
    question.textContent = 'Merke dir die Sterne!';
    step.textContent = review ? 'Üben' : 'Muster ' + (state.index + 1) + ' von 10';
    hint.textContent = 'Noch kurz schauen …';
    grid.replaceChildren();
    for (let i = 0; i < size * size; i++) {
      const tile = document.createElement('button');
      tile.setAttribute('aria-label', 'Reihe ' + (1 + Math.floor(i / size)) + ', Spalte ' + (1 + i % size));
      if (state.task.targets.includes(i)) mark(tile, 'lit', '★');
      tile.onclick = () => choose(i, tile);
      grid.append(tile);
    }
    const end = performance.now() + seconds * 1000;
    function tick() {
      const left = end - performance.now();
      if (left <= 0) return recall();
      counter.textContent = Math.ceil(left / 1000) + ' s';
      timer = setTimeout(tick, Math.min(left, 100));
    }
    tick();
  }

  function choose(i, tile) {
    if (phase !== 'recall' || grid.inert || tile.disabled || !tile.isConnected) return;
    tile.disabled = true;
    const correct = state.task.targets.includes(i);
    const lost = !review && attempts.count(round, correct);
    if (correct) state.found.push(i);
    else state.wrong.push(String(i + 1));
    const complete = state.found.length === state.task.targets.length;
    if (!correct || complete) {
      attempts.logic(round.childId, state.task, state.wrong, complete || lost, lost);
    }
    if (lost) {
      phase = 'finished';
      grid.inert = true;
      return attempts.gameOver(round.finish(state.stars, 10));
    }
    recall();
    if (!complete) {
      round.save(state);
      if (!correct) {
        if (!review) attempts.show(round.lostHearts);
        hint.textContent = 'Versuch es weiter!';
        attempts.retry(grid);
      }
      return;
    }
    phase = 'success';
    grid.inert = true;
    hint.textContent = 'Alles gefunden!';
    if (review) {
      foxMotion.celebrate(board, 1000);
      timer = setTimeout(() => location.replace('ueben.html'), 1100);
      return;
    }
    if (!state.wrong.length) state.stars++;
    state.index++;
    if (state.index === 10) {
      phase = 'finished';
      const stars = round.finish(state.stars, 10);
      grid.hidden = true;
      board.querySelector('.lives').hidden = true;
      board.classList.add('finished');
      question.textContent = 'Geschafft!';
      step.textContent = '';
      counter.textContent = '★ ' + stars + ' / 10';
      hint.textContent = 'Sterne gesammelt';
      document.querySelector('#done').hidden = false;
      foxMotion.finishRound(board);
      return;
    }
    state.task = makeTask(round.skill, state.task);
    state.found = [];
    state.wrong = [];
    round.save(state);
    foxMotion.celebrate(board, 1000);
    timer = setTimeout(preview, 1200);
  }

  // Beim Zurückkehren die volle Merkzeit geben.
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('pageshow', event => {
    if (event.persisted && review) return location.replace('ueben.html');
    if (phase !== 'finished') preview();
  });
  document.addEventListener('visibilitychange', () => {
    if (phase !== 'preview') return;
    if (document.hidden) clearTimeout(timer);
    else preview();
  });
})();
