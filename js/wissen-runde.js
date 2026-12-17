// Die Reihenfolge und die Auswahl bleiben beim Fortsetzen einer Runde gleich.
const knowledge = (() => {
  const products = ['apple', 'cheese', 'milk', 'banana', 'broccoli', 'bread', 'juice'];
  const sequence = ['wake', 'brush', 'breakfast', 'school'];
  const labels = {
    apple: 'Apfel', cheese: 'Käse', milk: 'Milch', banana: 'Banane',
    broccoli: 'Brokkoli', bread: 'Brot', juice: 'Saft',
    wake: 'Aufstehen', brush: 'Zähne putzen', breakfast: 'Frühstücken',
    school: 'Zur Schule gehen', bed: 'Schlafen', shirt: 'Anziehen',
    shoes: 'Schuhe binden', book: 'Buch', ball: 'Ball', bag: 'Rucksack'
  };
  const routines = [
    ['Was machst du mit deinem T-Shirt?', 'shirt', 'bed', 'shoes'],
    ['Was machst du mit der Zahnbürste?', 'brush', 'breakfast', 'bed'],
    ['Was machst du mit offenen Schnürsenkeln?', 'shoes', 'brush', 'wake'],
    ['Worin trägst du deine Schulsachen?', 'bag', 'ball', 'apple'],
    ['Was machst du morgens, wenn du Hunger hast?', 'breakfast', 'bed', 'brush'],
    ['Woraus liest du eine Geschichte?', 'book', 'milk', 'ball']
  ];

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function task(stage, prompt, target, options) {
    return {stage, prompt, target, options, wrong: []};
  }

  function createRound() {
    const food = shuffle(products);
    const shopping = food.slice(0, 3).map((target, i) =>
      task('einkaufen', 'Einkauf ' + (i + 1), target, shuffle([target, ...shuffle(food.slice(3)).slice(0, 3)])));
    const morning = shuffle(routines).slice(0, 3).map(([prompt, target, a, b]) =>
      task('morgenroutine', prompt, target, shuffle([target, a, b])));
    const cards = shuffle(sequence);
    if (cards.every((key, index) => key === sequence[index])) cards.reverse();
    const order = sequence.map((target, i) =>
      task('reihenfolge', 'Morgenablauf, Schritt ' + (i + 1), target, cards));
    return {id: crypto.randomUUID(), index: 0, stars: 0, tasks: [...shopping, ...morning, ...order]};
  }

  function start(childId) {
    return family.updateSelected(childId, child => {
      child.knowledge ??= {rounds: 0};
      child.knowledge.active ??= createRound();
    }).knowledge.active;
  }

  function answer(childId, current, choice) {
    let result;
    family.updateSelected(childId, child => {
      const stats = child.knowledge;
      const round = stats?.active;
      if (!round || round.id !== current.id || round.index !== current.index) {
        throw new Error('Die Runde wurde bereits fortgesetzt.');
      }
      const question = round.tasks[round.index];
      const placed = round.tasks.slice(0, round.index).some(item =>
        item.stage === 'reihenfolge' && item.target === choice);
      if (!question.options.includes(choice) || question.wrong.includes(choice) || placed) {
        throw new Error('Diese Karte ist nicht verfügbar.');
      }
      const correct = choice === question.target;
      const earned = correct && question.wrong.length === 0;
      result = {round, correct, earned};
      if (!correct) {
        question.wrong.push(choice);
        return;
      }

      const taskId = 'wissen:' + question.stage + ':' + question.target;
      child.solvedTasks ??= [];
      if (!child.solvedTasks.includes(taskId)) child.solvedTasks.push(taskId);
      if (earned) round.stars++;
      round.index++;
      if (round.index < round.tasks.length) return;

      stats.last = {
        stars: round.stars,
        total: round.tasks.length,
        mistakes: round.tasks.filter(item => item.wrong.length)
      };
      stats.rounds++;
      child.stars = (child.stars || 0) + round.stars;
      delete stats.active;
    });
    return result;
  }

  return {labels, start, answer};
})();
