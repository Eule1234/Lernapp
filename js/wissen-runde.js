// Die Reihenfolge und die Auswahl bleiben beim Fortsetzen einer Runde gleich.
const knowledge = (() => {
  const products = ['apple', 'cheese', 'milk', 'banana', 'broccoli', 'bread', 'juice'];
  const sequence = ['wake', 'brush', 'breakfast', 'school'];
  const labels = {
    yes: 'Wahr', no: 'Falsch',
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

  const clues = {
    apple: ['Rund, rot und wächst am Baum', 'Obst mit einem Kerngehäuse'],
    banana: ['Gelb und krumm', 'Obst mit einer langen Schale'],
    cheese: ['Gelb mit Löchern', 'Aus Milch und in Scheiben'],
    milk: ['Weiss und zum Trinken', 'Ein Getränk von der Kuh'],
    broccoli: ['Sieht aus wie ein grüner Baum', 'Ein Gemüse mit grünen Röschen'],
    bread: ['Kommt aus der Backstube', 'Aus Mehl, Wasser und Hefe'],
    juice: ['Ein Getränk aus Früchten', 'Aus Orangen gepresst']
  };

  function orderTasks(skill) {
    const cards = shuffle(sequence);
    if (cards.every((key, index) => key === sequence[index])) cards.reverse();
    const hints = [
      'Aufstehen, Zähne putzen, frühstücken, zur Schule gehen.',
      'Nach dem Aufstehen erst Zähne putzen, dann frühstücken.',
      'Vor der Schule frühstückt der Fuchs nach dem Zähneputzen.',
      'Der Fuchs putzt nach dem Aufstehen und vor dem Frühstück die Zähne.'
    ];
    return sequence.map((target, index) => ({
      ...task('reihenfolge', 'Morgenablauf, Schritt ' + (index + 1), target, cards),
      hint: skill === 1 ? 'Jetzt: ' + labels[target] : hints[skill - 2]
    }));
  }

  function createKnowledge(skill) {
    const food = shuffle(products);
    const count = Math.min(4, skill + 1);
    const shopping = food.slice(0, 3).map((target, i) => {
      const options = shuffle([target, ...shuffle(food.slice(3)).slice(0, count - 1)]);
      const prompt = skill >= 4 ? clues[target][skill - 4] : 'Einkauf ' + (i + 1);
      return task('einkaufen', prompt, target, options);
    });
    const morning = shuffle(routines).slice(0, 3).map(([prompt, target, a, b]) =>
      task('morgenroutine', prompt, target, shuffle(skill === 1 ? [target, a] : [target, a, b])));
    return [...shopping, ...morning, ...orderTasks(skill)];
  }

  function start(childId, quiz = false) {
    const key = quiz ? "quiz" : "knowledge";
    return family.updateSelected(childId, child => {
      child[key] ??= {rounds: 0};
      if (child[key].active) return;
      const skill = learning.level(child, 'world');
      const tasks = quiz
        ? shuffle(statements[skill - 1]).slice(0, 10).map(([prompt, truth]) =>
          task('quiz', prompt, truth ? 'yes' : 'no', ['yes', 'no']))
        : createKnowledge(skill);
      child[key].active = {id: crypto.randomUUID(), index: 0, stars: 0, skill, tasks};
    })[key].active;
  }

  function answer(childId, current, choice) {
    let result;
    family.updateSelected(childId, child => {
      const stats = current.tasks[current.index]?.stage === 'quiz' ? child.quiz : child.knowledge;
      const round = stats?.active;
      if (!round || round.id !== current.id || round.index !== current.index) {
        throw new Error('Die Runde wurde bereits fortgesetzt.');
      }
      const question = round.tasks[round.index];
      const placed = round.tasks.slice(0, round.index).some(item =>
        item.stage === 'reihenfolge' && item.target === choice);
      if (!question.options.includes(choice) || placed) {
        throw new Error('Diese Karte ist nicht verfügbar.');
      }
      const correct = choice === question.target;
      const earned = correct && question.wrong.length === 0;
      if (!correct) question.wrong.push(choice);
      const errors = question.wrong.length;
      result = {correct, earned, round, lost: attempts.count(round, correct)};
      if (!correct && !result.lost) return;

      const task = {
        id: question.stage === 'quiz' ? 'quiz:' + question.prompt : 'wissen:' + question.stage + ':' + question.target, kind: question.stage,
        title: question.stage === 'einkaufen' ? 'Einkauf · ' + labels[question.target] : question.prompt,
        prompt: question.stage === 'einkaufen' && !(round.skill >= 4) ? 'Finde: ' + labels[question.target]
          : question.hint ? question.prompt + ' · ' + question.hint : question.prompt,
        target: question.target, options: question.options.filter(key =>
          !round.tasks.slice(0, round.index).some(t => t.stage === 'reihenfolge' && t.target === key))
      };
      attempts.mark(child, task, result.lost ? attempts.limit : errors);
      if (correct) {
        child.solvedTasks ??= [];
        if (!child.solvedTasks.includes(task.id)) child.solvedTasks.push(task.id);
      }
      if (earned) round.stars++;
      round.index++;
      if (!result.lost && round.index < round.tasks.length) return;

      stats.last = {
        stars: round.stars,
        total: round.index,
        mistakes: round.tasks.filter(item => item.wrong.length)
      };
      learning.finish(child, 'world', round);
      stats.rounds++;
      child.stars = (child.stars || 0) + round.stars;
      delete stats.active;
    });
    return result;
  }

  return {labels, start, answer};
})();
