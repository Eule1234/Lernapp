// Jede Leserunde enthält zehn verschiedene Motive. Nur der erste Versuch zählt für Sterne.
const reading = (() => {
  // Reihenfolge entspricht der Bildtafel, zeilenweise von links nach rechts.
  const everyday = {
    banane: 'Banane', karotte: 'Karotte', erdbeere: 'Erdbeere', trauben: 'Trauben',
    tasse: 'Tasse', loeffel: 'Löffel', brot: 'Brot', kaese: 'Käse',
    muetze: 'Mütze', rucksack: 'Rucksack', bleistift: 'Bleistift', schere: 'Schere',
    haus: 'Haus', baum: 'Baum', schluessel: 'Schlüssel', lok: 'Lok'
  };
  const tiles = Object.keys(everyday);
  const words = {
    ...everyday,
    apfel: 'Apfel', auto: 'Auto', ball: 'Ball', bett: 'Bett', buch: 'Buch',
    kuh: 'Kuh', sonne: 'Sonne', pfote: 'Pfote', 't-shirt': 'T-Shirt', globus: 'Globus',
    elefant: 'Elefant', clownfisch: 'Clownfisch',
    schnuerschuhe: 'Schuhe', puzzleteile: 'Puzzle'
  };

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function wordPool(child) {
    const birthday = new Date(child.birthday + 'T00:00:00');
    birthday.setFullYear(birthday.getFullYear() + 6);
    return Object.keys(words).filter(key => birthday <= new Date() || words[key].length <= 6);
  }

  function createRound(child, pool) {
    // Neue Bilder zuerst, danach die am längsten nicht mehr gezeigten.
    const recent = child.reading.recent || [];
    const unseen = shuffle(pool.filter(key => !recent.includes(key)));
    const older = recent.filter(key => pool.includes(key));
    const selected = shuffle([...unseen, ...older].slice(0, 10));
    const questions = selected.map(key => {
      const others = shuffle(pool.filter(item => item !== key)).slice(0, 2);
      return {key, options: shuffle([key, ...others]), wrong: []};
    });
    return {id: crypto.randomUUID(), questions, index: 0, stars: 0};
  }

  // Alte Spielstände behalten ihre Punkte und ihren Platz in der Runde.
  function refreshQuestions(round, pool) {
    const used = new Set(round.questions.map(q => q.key));
    for (const question of round.questions.slice(round.index)) {
      if (!words[question.key]) {
        const choices = pool.filter(key => !used.has(key) && !question.options.includes(key));
        question.key = shuffle(choices)[0];
        used.add(question.key);
        question.options = shuffle([question.key, ...question.options.filter(key => words[key])]);
        question.wrong = [];
      }
      question.options = question.options.map(key => {
        if (words[key]) return key;
        return shuffle(pool.filter(item => !question.options.includes(item)))[0];
      });
      question.wrong = question.wrong.filter(key => words[key]);
    }
  }

  function start(childId) {
    return family.updateSelected(childId, child => {
      child.reading ??= {rounds: 0};
      const pool = wordPool(child);
      if (child.reading.active) refreshQuestions(child.reading.active, pool);
      else child.reading.active = createRound(child, pool);
    }).reading.active;
  }

  function answer(childId, current, choice) {
    let result;
    family.updateSelected(childId, child => {
      const stats = child.reading;
      const round = stats?.active;
      if (!round || round.id !== current.id || round.index !== current.index) {
        throw new Error('Runde wurde bereits fortgesetzt.');
      }
      const question = round.questions[round.index];
      if (!question.options.includes(choice) || question.wrong.includes(choice)) {
        throw new Error('Ungültige Auswahl.');
      }
      const correct = choice === question.key;
      const earned = correct && !question.wrong.length;
      result = {correct, earned, round};
      if (!correct) {
        question.wrong.push(choice);
        return;
      }

      const task = 'lesen:' + question.key;
      child.solvedTasks ??= [];
      if (!child.solvedTasks.includes(task)) child.solvedTasks.push(task);
      if (earned) round.stars++;
      round.index++;
      if (round.index < round.questions.length) return;

      // Abschluss und Gutschrift zusammen speichern, damit Neuladen keine Sterne verdoppelt.
      stats.last = {
        stars: round.stars,
        total: round.questions.length,
        practice: round.questions.filter(q => q.wrong.length && words[q.key]).map(q => words[q.key])
      };
      const shown = round.questions.map(question => question.key).filter(key => words[key]);
      stats.recent = [...(stats.recent || []).filter(key => !shown.includes(key)), ...shown];
      stats.rounds++;
      child.stars = (child.stars || 0) + round.stars;
      delete stats.active;
      result.summary = stats.last;
    });
    return result;
  }

  return {words, tiles, start, answer};
})();
