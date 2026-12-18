// Pro Rechenart und Stufe bleibt eine unterbrochene Runde erhalten.
const mathProgress = (() => {
  function start(childId, mode, level, makeRound) {
    const key = mode + '-' + level;
    const child = family.updateSelected(childId, child => {
      child.math ??= {};
      child.math[key] ??= {mode, level, rounds: 0};
      const stats = child.math[key];
      if (!stats.active) {
        const skill = learning.level(child, 'math');
        stats.active = {
          id: crypto.randomUUID(), key, skill, questions: makeRound(skill), index: 0,
          stars: 0, mistakes: [], revision: 0
        };
      }
    });
    return child.math[key].active;
  }

  function answer(childId, current, value, options) {
    let result;
    family.updateSelected(childId, child => {
      const stats = child.math?.[current.key];
      const round = stats?.active;
      if (!round || round.id !== current.id || round.revision !== current.revision) {
        throw new Error('Diese Runde wurde bereits fortgesetzt.');
      }
      const question = round.questions[round.index];
      const correct = value === question.answer;
      const earned = correct && !round.mistakes.some(item => item.index === round.index);
      question.errors ??= round.mistakes.find(item => item.index === round.index)?.choices.length || 0;
      if (!correct) question.errors++;
      result = {round, correct, earned, lost: attempts.count(round, correct)};
      round.revision++;
      if (!correct) {
        let mistake = round.mistakes.find(item =>
          item.index === round.index && item.expression === question.expression);
        if (!mistake) {
          mistake = {
            index: round.index, expression: question.expression,
            solution: question.answer, choices: []
          };
          round.mistakes.push(mistake);
        }
        if (!mistake.choices.includes(value)) mistake.choices.push(value);
        if (!result.lost) return;
      }

      const task = {
        id: 'mathe:' + question.expression, kind: 'mathe', title: question.expression,
        prompt: question.expression, target: question.answer, options
      };
      attempts.mark(child, task, result.lost ? attempts.limit : question.errors);
      if (correct) {
        child.solvedTasks ??= [];
        if (!child.solvedTasks.includes(task.id)) child.solvedTasks.push(task.id);
      }
      if (earned) round.stars++;
      round.index++;
      if (!result.lost && round.index < round.questions.length) return;

      // Nur der Abschluss schreibt die Sterne dem gemeinsamen Profil gut.
      stats.last = {stars: round.stars, total: round.index, mistakes: round.mistakes};
      learning.finish(child, 'math', round);
      stats.rounds++;
      child.stars = (child.stars || 0) + round.stars;
      delete stats.active;
    });
    return result;
  }

  return {start, answer};
})();
