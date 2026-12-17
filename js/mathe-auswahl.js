const mathMode = new URLSearchParams(location.search).get('art');

if (['plus', 'minus', 'gemischt'].includes(mathMode)) {
  document.title = 'Schwierigkeit wählen · Entdeckerland';
  document.querySelector('#math-menu-title').textContent = 'Wie schwierig soll es sein?';

  const back = document.querySelector('.back');
  back.href = 'mathe-auswahl.html';
  back.setAttribute('aria-label', 'Zurück zur Rechenart');

  const levels = document.querySelector('#math-levels');
  for (const link of levels.querySelectorAll('a')) {
    const params = new URLSearchParams({ art: mathMode, stufe: link.dataset.level });
    link.href = 'mathe.html?' + params;
  }
  document.querySelector('#math-operations').hidden = true;
  levels.hidden = false;
}
