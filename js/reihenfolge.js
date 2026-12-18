const orderRound = query.get('von') === 'logik' && startLogicRound('order', query.has('ueben'));
if (orderRound) {
  const saved = orderRound.state;
  let firstTry = saved.firstTry;
  const cardGroup = document.querySelector('.order .answers');
  cardGroup.setAttribute('aria-label', 'Bilder in der Reihenfolge von links nach rechts');
  const tasks = [...document.querySelectorAll('template[data-order-task]')];
  const repeat = query.get('ueben');
  const savedTask = family.selected().practice?.['logik:order:' + repeat];
  if (repeat) document.querySelector('.back').href = 'ueben.html';
  const previousTask = query.get('vorher');
  const availableTasks = tasks.filter(task => task.dataset.orderTask !== previousTask);
  const task = tasks.find(item => item.dataset.orderTask === (repeat || saved.task)) || availableTasks[Math.floor(Math.random() * availableTasks.length)];
  const cards = [...task.content.querySelectorAll('.card')].map(card => card.cloneNode(true));
  const feedback = document.querySelector('.order-feedback');
  const checkButton = document.querySelector('.order-check');
  const sound = document.querySelector('.order .sound');
  const cardNames = new Map(cards.map(card => [card, card.textContent.trim()]));
  const successDelay = 2000;
  let selectedCard;
  let drag;
  let ignorePointerClick = false;
  let successTimer;

  document.querySelector('#order-title').textContent = task.dataset.title;
  document.querySelector('#order-instruction').textContent = task.dataset.instruction;

  function readQuestion() {
    if (successTimer !== undefined || checkButton.disabled) return;
    const choices = cards.map(element => ({ element, text: cardNames.get(element) }));
    vorlesen.speak([
      { text: `${task.dataset.title} ${task.dataset.instruction}` },
      ...choices,
      { text: 'Tippe zuerst auf ein Bild, dann auf seinen neuen Platz. Danach tippe auf Fertig.' }
    ]);
  }

  function updatePositions() {
    cards.forEach((card, index) => {
      const position = index + 1;
      const result = card.dataset.result;
      const status = result ? (result === 'correct' ? ', richtig' : ', falsch platziert') : '';
      card.dataset.position = position;
      card.setAttribute('aria-label', `Platz ${position}: ${cardNames.get(card)}${status}`);
    });
  }

  function showCards() {
    cardGroup.replaceChildren(...cards);
    updatePositions();
  }

  function clearSelection() {
    selectedCard?.setAttribute('aria-pressed', 'false');
    selectedCard = undefined;
  }

  function showNewOrder(card) {
    clearSelection();
    cards.forEach(item => delete item.dataset.result);
    feedback.textContent = '';
    showCards();
    saveOrder();
    card.focus({ preventScroll: true });
  }

  function moveCard(items, from, to) {
    const [card] = items.splice(from, 1);
    items.splice(to, 0, card);
  }

  function isInOrder(card, index) {
    return Number(card.dataset.order) === index + 1;
  }

  // Je höher das Level, desto mehr Karten müssen verschoben werden.
  const arrangements = [
    ['2134', '1324', '1243'],
    ['2314', '3124', '1342', '1423'],
    ['2143', '3214', '1432'],
    ['3142', '2413', '3412'],
    ['4321', '4231', '4312', '3421']
  ][orderRound.skill - 1];
  const order = saved.initial || savedTask?.order || arrangements[Math.floor(Math.random() * arrangements.length)];
  const positions = saved.positions || order;
  cards.sort((a, b) => positions.indexOf(a.dataset.order) - positions.indexOf(b.dataset.order));

  const wrong = saved.wrong || [];
  const solution = [...cards].sort((a, b) => a.dataset.order - b.dataset.order);
  const names = items => items.map(item => cardNames.get(item)).join(' → ');
  const practiceTask = {
    id: 'logik:order:' + task.dataset.orderTask, kind: 'order', order,
    title: task.dataset.title, target: task.dataset.orderTask, solution: names(solution)
  };
  if (!repeat) attempts.show(orderRound.lostHearts);

  function saveOrder() {
    orderRound.save({
      task: task.dataset.orderTask, initial: order, firstTry, wrong,
      positions: cards.map(card => card.dataset.order).join(''),
      results: cards.map(card => card.dataset.result), feedback: feedback.textContent
    });
  }

  for (const card of cards) {
    card.disabled = false;
    card.addEventListener('click', event => {
      if (ignorePointerClick && event.detail > 0) return;
      if (card === selectedCard) {
        clearSelection();
        return;
      }
      if (!selectedCard) {
        selectedCard = card;
        card.setAttribute('aria-pressed', 'true');
        return;
      }

      const first = cards.indexOf(selectedCard);
      const second = cards.indexOf(card);
      const movingCard = selectedCard;
      moveCard(cards, first, second);
      showNewOrder(movingCard);
    });
  }

  function dropIndex(x, y) {
    const { top, bottom, left, right } = drag.bounds;
    if (y < top || y > bottom || x < left || x > right) return -1;
    const index = drag.centers.findIndex((position, index) =>
      index < drag.centers.length - 1 && x < (position + drag.centers[index + 1]) / 2
    );
    return index === -1 ? cards.length - 1 : index;
  }

  function previewOrder(target) {
    if (drag.target === target) return;
    drag.target = target;
    const preview = [...cards];
    if (target !== -1) moveCard(preview, drag.from, target);

    cards.forEach((card, index) => {
      if (card === drag.card) return;
      const offset = drag.centers[preview.indexOf(card)] - drag.centers[index];
      card.style.translate = offset ? `${offset}px 0` : '';
    });
  }

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { card, from, active } = drag;
    const target = active && event.type === 'pointerup' ? dropIndex(event.clientX, event.clientY) : -1;
    drag = undefined;
    cardGroup.classList.remove('sorting');
    card.classList.remove('dragging');
    cards.forEach(item => { item.style.translate = ''; });

    if (target === -1 || target === from) return;
    moveCard(cards, from, target);
    showNewOrder(card);
  }

  cardGroup.addEventListener('pointerdown', event => {
    const card = event.target.closest('.card');
    if (!card || card.disabled || drag || !event.isPrimary || event.button !== 0) return;
    ignorePointerClick = false;
    const centers = cards.map(item => {
      const { left, width } = item.getBoundingClientRect();
      return left + width / 2;
    });
    const from = cards.indexOf(card);
    drag = {
      card, from, target: from, centers, bounds: cardGroup.getBoundingClientRect(),
      pointerId: event.pointerId, x: event.clientX, y: event.clientY, active: false
    };
    card.setPointerCapture(event.pointerId);
  });

  cardGroup.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active && Math.hypot(dx, dy) < 8) return;
    if (!drag.active) {
      clearSelection();
      drag.active = true;
      ignorePointerClick = true;
      cardGroup.classList.add('sorting');
      drag.card.classList.add('dragging');
    }
    drag.card.style.translate = `${dx}px ${dy}px`;
    previewOrder(dropIndex(event.clientX, event.clientY));
  });

  cardGroup.addEventListener('pointerup', finishDrag);
  cardGroup.addEventListener('pointercancel', finishDrag);
  cardGroup.addEventListener('lostpointercapture', finishDrag);
  cardGroup.addEventListener('dragstart', event => event.preventDefault());

  checkButton.addEventListener('click', () => {
    if (checkButton.inert || checkButton.disabled || drag?.active || successTimer !== undefined) return;
    vorlesen.stop();
    clearSelection();
    const incorrectPositions = [];
    cards.forEach((card, index) => {
      const correct = isInOrder(card, index);
      card.dataset.result = correct ? 'correct' : 'incorrect';
      if (!correct) incorrectPositions.push(index + 1);
    });
    updatePositions();
    firstTry ??= cards.length - incorrectPositions.length;
    if (incorrectPositions.length) wrong.push(names(cards));
    const failed = !repeat && attempts.count(orderRound, !incorrectPositions.length);
    attempts.logic(orderRound.childId, practiceTask, wrong, failed || !incorrectPositions.length, failed);
    if (failed) {
      checkButton.disabled = true;
      return attempts.gameOver(orderRound.finish(0, cards.length));
    }
    if (!repeat) attempts.show(orderRound.lostHearts);
    if (incorrectPositions.length) {
      attempts.retry(checkButton);
      const positions = new Intl.ListFormat('de-CH').format(incorrectPositions.map(String));
      feedback.textContent = `Schau dir die Plätze ${positions} noch einmal an.`;
      vorlesen.speak(incorrectPositions.length === 1
        ? `Platz ${positions} ist noch falsch.`
        : `Die Plätze ${positions} sind noch falsch.`);
      saveOrder();
    } else {
      foxMotion.celebrate(cardGroup.closest("main"), 1200);
      const stars = repeat ? null : orderRound.finish(firstTry, cards.length);
      feedback.textContent = 'Alles richtig!' + (stars === null ? '' : ' +' + stars + ' Sterne');
      vorlesen.speak('Alles richtig!');
      checkButton.disabled = true;
      cards.forEach(card => { card.disabled = true; });
      const resultParams = new URLSearchParams({ aufgabe: task.dataset.orderTask });
      resultParams.set('von', 'logik');
      const next = repeat ? 'ueben.html' : 'reihenfolge-erfolg.html?' + resultParams;
      successTimer = setTimeout(() => location.replace(next), successDelay);
    }
  });

  window.addEventListener('pagehide', () => {
    if (successTimer === undefined) return;
    clearTimeout(successTimer);
    successTimer = undefined;
    checkButton.disabled = false;
    cards.forEach(card => { card.disabled = false; });
  });

  cards.forEach((card, index) => {
    if (saved.results?.[index]) card.dataset.result = saved.results[index];
  });
  feedback.textContent = saved.feedback || '';
  showCards();
  saveOrder();
  checkButton.disabled = false;
  vorlesen.connect(sound, readQuestion);
  readQuestion();
}
