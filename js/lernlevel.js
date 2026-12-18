// Das Grundniveau wird beim nächsten Geburtstag neu geprüft. Eine zuvor
// erspielte höhere Stufe bleibt erhalten, eine Absenkung gilt bis dahin.
const learning = (() => {
  const clamp = value => Math.max(1, Math.min(5, value));

  function state(child, subject) {
    const today = family.today();
    const birthday = child.birthday;
    const age = Number(today.slice(0, 4)) - Number(birthday.slice(0, 4))
      - Number(today.slice(5) < birthday.slice(5));
    const saved = child.learning?.[subject];
    if (saved?.age === age) return saved;
    return {age, level: Math.max(clamp(age - 3), saved?.level || 1), streak: 0};
  }

  function level(child, subject) {
    return state(child, subject).level;
  }

  function finish(child, subject, round) {
    const previous = state(child, subject);
    // Eine schon früher begonnene Runde nicht gegen ein neues Niveau werten.
    if (round.skill && round.skill !== previous.level) return;
    // Auch eine Runde mit vielen Sternen kann am letzten Herz scheitern.
    const lost = round.lostHearts >= 3;
    const direction = lost ? 0 : round.stars >= 9 ? 1 : round.stars <= 4 ? -1 : 0;
    const change = lost && previous.lost ? -1
      : direction === previous.streak ? direction : 0;
    child.learning ??= {};
    child.learning[subject] = {
      age: previous.age,
      level: clamp(previous.level + change),
      lost: lost && !change,
      streak: change ? 0 : direction
    };
  }

  return {level, finish};
})();
