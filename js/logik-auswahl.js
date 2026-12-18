const gameLinks = document.querySelectorAll('.logic-menu .subjects a');
const logicMenu = document.querySelector('.logic-menu');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let openingGame = false;

function readLogicMenu() {
  if (!openingGame) vorlesen.readMenu(logicMenu);
}

vorlesen.connect(logicMenu.querySelector('.sound'), readLogicMenu);
window.addEventListener('pageshow', () => {
  openingGame = false;
  if (family.selected()) readLogicMenu();
});

for (const link of gameLinks) {
  link.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || reducedMotion.matches || typeof link.animate !== 'function') return;

    event.preventDefault();
    if (openingGame) return;
    openingGame = true;
    vorlesen.stop();

    const press = link.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(.94)', offset: 0.45 },
      { transform: 'scale(1)' }
    ], { duration: 180, easing: 'ease-in-out' });

    try {
      await press.finished;
    } finally {
      openingGame = false;
      location.assign(link.href);
    }
  });
}
