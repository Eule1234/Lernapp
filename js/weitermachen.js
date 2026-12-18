// Auch beim Zurückblättern nur die Runden des aktuell gewählten Kindes zeigen.
window.addEventListener('pageshow', () => {
  const child = family.selected();
  if (!child) return location.replace('profilauswahl.html');
  const math = Object.values(child.math || {}).filter(game => game.active);
  const games = child.logicGames || {};
  const active = {
    math: math.length > 0,
    book: child.reading?.active,
    world: child.knowledge?.active || child.quiz?.active,
    daily: child.knowledge?.active,
    quiz: child.quiz?.active,
    logic: games.order || games.odd || games.shapes || games.matrix,
    matrix: games.matrix,
    shapes: games.shapes,
    order: games.order,
    odd: games.odd
  };

  for (const link of document.querySelectorAll('.subjects a')) {
    link.querySelector('.resume')?.remove();
    const mode = new URL(link.href).searchParams.get('art');
    const level = link.dataset.level;
    const started = mode
      ? math.some(game => game.mode === mode && (!level || game.level === level))
      : active[link.dataset.game];
    if (!started) continue;
    const badge = document.createElement('span');
    badge.className = 'resume';
    badge.textContent = '▶ Weiter';
    link.append(badge);
  }
});
