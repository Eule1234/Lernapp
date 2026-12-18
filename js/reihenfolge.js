if (query.get('von') === 'logik') {
  const cardGroup = document.querySelector('.order .answers');
  cardGroup.setAttribute('aria-label', 'Bilder in der Reihenfolge von links nach rechts');
  const tasks = [...document.querySelectorAll('template[data-order-task]')];
  const previousTask = query.get('vorher');
  const availableTasks = tasks.filter(task => task.dataset.orderTask !== previousTask);
  const task = availableTasks[Math.floor(Math.random() * availableTasks.length)];
  const cards = [...task.content.querySelectorAll('.card')].map(card => card.cloneNode(true));
  const feedback = document.querySelector('.order-feedback');
  const fox = document.querySelector('.order .logic-fox');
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
    if (successTimer !== undefined) return;
    const choices = cards.map(element => ({ element, text: cardNames.get(element) }));
    vorlesen.speak([{ text: `${task.dataset.title} ${task.dataset.instruction}` }, ...choices]);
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
    card.focus({ preventScroll: true });
  }

  function moveCard(items, from, to) {
    const [card] = items.splice(from, 1);
    items.splice(to, 0, card);
  }

  function isInOrder(card, index) {
    return Number(card.dataset.order) === index + 1;
  }

  for (let index = cards.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  if (cards.every(isInOrder)) [cards[0], cards[1]] = [cards[1], cards[0]];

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
    if (drag?.active || successTimer !== undefined) return;
    vorlesen.stop();
    clearSelection();
    const incorrectPositions = [];
    cards.forEach((card, index) => {
      const correct = isInOrder(card, index);
      card.dataset.result = correct ? 'correct' : 'incorrect';
      if (!correct) incorrectPositions.push(index + 1);
    });
    updatePositions();
    if (incorrectPositions.length) {
      const positions = new Intl.ListFormat('de-CH').format(incorrectPositions.map(String));
      feedback.textContent = incorrectPositions.length === 1
        ? `Platz ${positions} ist noch falsch.`
        : `Die Plätze ${positions} sind noch falsch.`;
    } else {
      feedback.textContent = 'Alles richtig! Super gemacht!';
      fox.classList.add('cheering');
      checkButton.disabled = true;
      cards.forEach(card => { card.disabled = true; });
      const resultParams = new URLSearchParams({ aufgabe: task.dataset.orderTask });
      resultParams.set('von', 'logik');
      successTimer = setTimeout(() => location.assign('reihenfolge-erfolg.html?' + resultParams), successDelay);
    }
    vorlesen.speak(incorrectPositions.length ? feedback.textContent : 'Alles richtig!');
  });

  window.addEventListener('pagehide', () => {
    if (successTimer === undefined) return;
    clearTimeout(successTimer);
    successTimer = undefined;
    fox.classList.remove('cheering');
    checkButton.disabled = false;
    cards.forEach(card => { card.disabled = false; });
  });

  showCards();
  fox.hidden = false;
  checkButton.disabled = false;
  vorlesen.connect(sound, readQuestion);
  readQuestion();
}
