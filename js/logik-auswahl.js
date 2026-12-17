const gameLinks = document.querySelectorAll('.logic-menu .subjects a');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let openingGame = false;

for (const link of gameLinks) {
  link.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || reducedMotion.matches || typeof link.animate !== 'function') return;

    event.preventDefault();
    if (openingGame) return;
    openingGame = true;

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
