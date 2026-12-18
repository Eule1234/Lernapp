// Ein Besuch zählt pro Kind und Fach nur einmal. Es gibt dafür keine Spielpunkte.
const portraits = (() => {
  const subjects = ['math', 'book', 'logic', 'world'];
  // Reihenfolge entspricht der Bildtafel mit zwei Reihen à fünf Tiere.
  const starRewards = [
    ['katze', 'Katze', 50],
    ['hund', 'Hund', 100],
    ['koala', 'Koala', 150],
    ['pinguin', 'Pinguin', 200],
    ['tiger', 'Tiger', 300],
    ['eichhoernchen', 'Eichhörnchen', 400],
    ['waschbaer', 'Waschbär', 500],
    ['schildkroete', 'Schildkröte', 650],
    ['giraffe', 'Giraffe', 800],
    ['roter-panda', 'Roter Panda', 1000]
  ].map(([id, label, stars], tile) => ({id, label, stars, tile}));

  const choices = [
    { id: 'fox', label: 'Fuchs' },
    { id: 'owl', label: 'Eule' },
    { id: 'hase', label: 'Hase', goal: 'Wähle dein erstes Bild' },
    { id: 'kuh', label: 'Kuh', goal: 'Besuche 1 Fach', required: 1 },
    { id: 'clownfisch', label: 'Clownfisch', goal: 'Besuche 2 Fächer', required: 2 },
    { id: 'panda', label: 'Panda', goal: 'Besuche 3 Fächer', required: 3 },
    { id: 'elefant', label: 'Elefant', goal: 'Besuche alle 4 Fächer', required: 4 },
    { id: 'baer', label: 'Bär', goal: 'Löse 1 Aufgabe', solved: 1 },
    { id: 'loewe', label: 'Löwe', goal: 'Löse 5 Aufgaben', solved: 5 },
    ...starRewards
  ];

  function discoveries(child) {
    return subjects.filter(subject => child.discovered?.includes(subject));
  }

  function available(child, id) {
    const choice = choices.find(item => item.id === id);
    if (!choice) return false;
    if (id === 'hase') return Boolean(child.chosePortrait);
    if (choice.stars) return (child.stars || 0) >= choice.stars;
    if (choice.solved) return new Set(child.solvedTasks || []).size >= choice.solved;
    return discoveries(child).length >= (choice.required || 0);
  }

  function paint(element, id) {
    const img = element.querySelector('img');
    const reward = starRewards.find(item => item.id === id);
    if (reward) {
      element.className = 'art animal star-animal';
      element.style.setProperty('--column', reward.tile % 5);
      element.style.setProperty('--row', Math.floor(reward.tile / 5));
      img.src = 'assets/sterntiere.webp';
      return;
    }
    if (['hase', 'panda', 'baer', 'loewe'].includes(id)) {
      element.className = 'art animal ' + id;
      img.src = 'assets/tiere.webp';
      return;
    }
    const original = id === 'fox' || id === 'owl';
    element.className = original ? 'art ' + id : 'motif-portrait';
    img.src = original ? 'assets/profile.webp' : 'assets/03-Spielmotive/' + id + '.png';
  }

  function choose(childId, id) {
    return family.updateSelected(childId, child => {
      if (!available(child, id)) throw new Error('Profilbild gesperrt');
      child.avatar = id;
      child.chosePortrait = true;
    });
  }

  function discover(childId, subject) {
    if (!subjects.includes(subject)) return;
    family.updateSelected(childId, child => {
      const visited = discoveries(child);
      if (visited.includes(subject)) return;
      child.discovered = [...visited, subject];
    });
  }

  // Nur von der späteren Aufgabenprüfung nach einer richtigen Lösung aufrufen.
  function recordSolvedTask(childId, taskId) {
    if (typeof taskId !== 'string' || !taskId.trim()) throw new Error('Aufgaben-ID fehlt');
    return family.updateSelected(childId, child => {
      const solved = new Set(child.solvedTasks || []);
      solved.add(taskId.trim());
      child.solvedTasks = [...solved];
    });
  }

  return { recordSolvedTask, choices, starRewards, subjects, discoveries, available, paint, choose, discover };
})();
