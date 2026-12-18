const mathMode = new URLSearchParams(location.search).get('art');
const mathMenuTitle = document.querySelector('#math-menu-title');
const operations = document.querySelector('#math-operations');
const levels = document.querySelector('#math-levels');

if (['plus', 'minus', 'gemischt'].includes(mathMode)) {
  document.title = 'Schwierigkeit wählen · Entdeckerland';
  mathMenuTitle.textContent = 'Wie schwierig soll es sein?';

  const back = document.querySelector('.back');
  back.href = 'mathe-auswahl.html';
  back.setAttribute('aria-label', 'Zurück zur Rechenart');

  for (const link of levels.querySelectorAll('a')) {
    const params = new URLSearchParams({ art: mathMode, stufe: link.dataset.level });
    link.href = 'mathe.html?' + params;
  }
  operations.hidden = true;
  levels.hidden = false;
}

function readMathMenu() {
  const menu = levels.hidden ? operations : levels;
  const choices = [...menu.querySelectorAll('a')].map(element => {
    const name = element.querySelector('strong').textContent;
    const range = element.querySelector('small');
    const text = range ? `${name}, ${range.textContent.toLowerCase()}` : name;
    return { element, text };
  });
  vorlesen.speak([{ text: mathMenuTitle.textContent }, ...choices]);
}

vorlesen.connect(document.querySelector('.math-menu .sound'), readMathMenu);
window.addEventListener('pageshow', readMathMenu);
