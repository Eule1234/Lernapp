(() => {
  const paths = {
    Kreis: 'M50 6a44 44 0 1 0 0 88a44 44 0 1 0 0 -88',
    Quadrat: 'M10 10H90V90H10Z',
    Dreieck: 'M50 8L95 89H5Z',
    Stern: 'M50 4L63 35L96 38L70 60L79 94L50 75L21 94L30 60L4 38L37 35Z',
    Oval: 'M50 20a46 30 0 1 0 0 60a46 30 0 1 0 0 -60',
    Rechteck: 'M5 23H95V77H5Z',
    Fünfeck: 'M50 5L95 38L78 91H22L5 38Z',
    Sechseck: 'M27 10H73L96 50L73 90H27L4 50Z',
    Trapez: 'M28 18H72L96 82H4Z',
    Raute: 'M50 4L81 50L50 96L19 50Z',
    Achteck: 'M32 6H68L94 32V68L68 94H32L6 68V32Z',
    Parallelogramm: 'M28 20H96L72 80H4Z'
  };
  const board = document.querySelector('.shape-game');
  const model = document.querySelector('#model');
  const choices = document.querySelector('#choices');
  const question = document.querySelector('#question');
  const status = board.querySelector('[role=status]');
  const sound = board.querySelector('.sound');
  const review = new URLSearchParams(location.search).get('ueben');
  const round = startLogicRound('shapes', Boolean(review));
  if (!round) return;
  const state = round.state;
  const pool = Object.keys(paths).slice(0, 2 + 2 * round.skill);
  const prompts = {name:'Wie heisst diese Form?', match:'Welcher Umriss passt?'};

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function createTasks() {
    const targets = [];
    while (targets.length < 10) {
      const batch = shuffle(pool);
      if (batch[0] === targets.at(-1)) batch.reverse();
      targets.push(...batch);
    }
    return targets.slice(0, 10).map((target, i) => {
      const mode = i % 2 ? 'name' : 'match';
      // Bei der Namenswahl keine ebenfalls richtigen Oberbegriffe anbieten.
      const broader = {
        Quadrat: ['Rechteck', 'Raute', 'Trapez', 'Parallelogramm'],
        Rechteck: ['Trapez', 'Parallelogramm'],
        Raute: ['Trapez', 'Parallelogramm'],
        Parallelogramm: ['Trapez'],
        Kreis: ['Oval']
      };
      const others = shuffle(pool.filter(key => key !== target &&
        !broader[target]?.includes(key))).slice(0, 2);
      return {
        kind:'shapes', id:'shapes-' + mode + '-' + target, target, mode,
        title:target + (mode === 'name' ? ' benennen' : ' zuordnen'),
        solution:target, options:shuffle([target, ...others])
      };
    });
  }

  if (review) {
    const task = family.selected().practice?.[review];
    if (task?.kind !== 'shapes') return location.replace('ueben.html');
    board.querySelector('.back').href = 'ueben.html';
    state.tasks = [task];
  }
  if (state.index === undefined) {
    state.tasks ??= createTasks();
    Object.assign(state, {index:0, firstTry:0, wrong:[]});
    round.save(state);
  }

  function figure(name, outline) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    path.setAttribute('fill', outline ? 'none' : ['#ff9663','#4bd3bf','#af90ff'][state.index % 3]);
    path.setAttribute('stroke', '#472265');
    path.setAttribute('stroke-width', outline ? 5 : 3);
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  }

  function draw() {
    const task = state.tasks[state.index];
    question.textContent = prompts[task.mode];
    status.textContent = review ? 'Üben' : 'Level ' + round.skill + ' · Aufgabe ' + (state.index + 1) + ' von 10';
    if (!review) attempts.show(round.lostHearts);
    model.replaceChildren(figure(task.target, false));
    choices.replaceChildren();
    choices.inert = false;
    task.options.forEach((key) => {
      const button = document.createElement('button');
      button.className = 'card';
      if (task.mode === 'name') button.textContent = key;
      else {
        button.append(figure(key, true));
        button.setAttribute('aria-label', key);
      }
      button.onclick = () => answer(task, key, button);
      choices.append(button);
    });
    sound.hidden = !window.speechSynthesis;
    sound.onclick = () => {
      speechSynthesis.cancel();
      const names = task.mode === 'name' ? task.options.join('. ') : '';
      const voice = new SpeechSynthesisUtterance(question.textContent + ' ' + names);
      voice.lang = 'de-DE';
      voice.rate = .82;
      speechSynthesis.speak(voice);
    };
  }

  function answer(task, key, button) {
    if (choices.inert || !button.isConnected || task !== state.tasks[state.index]) return;
    window.speechSynthesis?.cancel();
    const correct = key === task.target;
    if (!correct) state.wrong.push(key);
    const lost = !review && attempts.count(round, correct);
    // Wiederholungen in derselben Runde dürfen frühere Fehler nicht löschen.
    state.mistakes ??= {};
    if (!correct) (state.mistakes[task.id] ??= []).push(key);
    attempts.logic(round.childId, task, state.mistakes[task.id] || [], correct || lost, lost);
    if (lost) {
      choices.inert = true;
      return attempts.gameOver(round.finish(state.firstTry, state.tasks.length));
    }
    if (!correct) {
      if (!review) attempts.show(round.lostHearts);
      round.save(state);
      status.textContent = 'Versuch es noch einmal!';
      button.classList.add('miss');
      attempts.retry(choices, () => button.classList.remove('miss'));
      return;
    }
    choices.inert = true;
    button.classList.add('right');
    status.textContent = 'Richtig! ' + task.target;
    if (!state.wrong.length) state.firstTry++;
    state.wrong = [];
    state.index++;
    if (state.index < state.tasks.length) {
      round.save(state);
      foxMotion.celebrate(board, 850);
      setTimeout(draw, 950);
    } else if (review) {
      foxMotion.celebrate(board, 1050);
      setTimeout(() => location.replace('ueben.html'), 1150);
    } else {
      const stars = round.finish(state.firstTry, state.tasks.length);
      sound.hidden = true;
      board.querySelector('.shape-grid').hidden = true;
      board.querySelector('.lives').hidden = true;
      question.textContent = 'Geschafft!';
      status.textContent = '★ ' + stars + ' von 10 Sternen';
      document.querySelector('#done').hidden = false;
      foxMotion.finishRound(board);
    }
  }

  window.addEventListener('pagehide', () => window.speechSynthesis?.cancel());
  draw();
})();
