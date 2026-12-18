// Der Fuchs ist rein dekorativ. Die Spielzeiten und Eingaben bleiben unabhängig.
const foxMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const greeting = document.querySelector('.greeting');
  const colors = ['#fe3979', '#ffaf00', '#8e42ed', '#00a88b', '#148df5', '#ffda24'];
  let clear;

  function wave() {
    if (!greeting || reduced.matches) return;
    greeting.classList.remove('waving');
    void greeting.offsetWidth;
    greeting.classList.add('waving');
  }

  function scatter(layer, fox, duration, count) {
    const area = layer.getBoundingClientRect();
    const box = fox.getBoundingClientRect();
    const mirrored = fox.classList.contains('happy');
    const size = area.width;
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      const part = document.createElement('i');
      if (i % 5 === 0) part.className = 'spark';
      const pawX = left ? .15 : .73;
      const x = box.left - area.left + box.width * (mirrored ? 1 - pawX : pawX);
      const y = box.top - area.top + box.height * (left ? .42 : .37);
      part.style.left = x + 'px';
      part.style.top = y + 'px';
      part.style.backgroundColor = colors[i % colors.length];
      layer.append(part);

      const drift = (Math.random() - .5 + (left !== mirrored ? -.22 : .22)) * size * .31;
      const dx = drift < -x ? -x * Math.random() : Math.min(drift, (size - x) * .92);
      const height = Math.min(y * .93, size * (.08 + .19 * Math.random()));
      const spin = Math.random() * 720 - 360;
      const frames = [];
      // Wurfparabel mit leichtem Flattern beim Fallen.
      for (let step = 0; step <= 20; step++) {
        const t = step / 20;
        const px = dx * t + Math.sin(t * 9 + i) * t * size * .012;
        const py = height * (5 * t * t - 4.5 * t);
        frames.push({
          transform: `translate(${px}px,${py}px) rotate(${spin * t}deg) rotateX(${t * 690}deg)`,
          opacity: Math.min(1, (1 - t) * 4)
        });
      }
      part.animate(frames, {duration:duration * (.75 + Math.random() * .25), fill:'forwards'});
    }
  }

  function celebrate(board, duration = 1000) {
    clear?.();
    if (!board || reduced.matches || !Element.prototype.animate) return;
    let fox = board.querySelector('.cheer, .happy, .math-fox-cheering');
    const guest = !fox;
    if (guest) {
      fox = new Image();
      fox.alt = '';
      fox.className = 'fox-guest';
      fox.src = 'assets/01-Figuren/fuchs-jubel.png';
      board.append(fox);
      board.classList.add('celebrating');
    }
    const layer = document.createElement('div');
    layer.className = 'fox-burst';
    layer.setAttribute('aria-hidden', 'true');
    board.append(layer);
    const jump = fox.animate([
      {translate:'0 0', opacity:guest ? 0 : 1},
      {translate:'0 2%', opacity:1, offset:.11},
      {translate:'0 -8%', offset:.32},
      {translate:'0 -9%', offset:.42},
      {translate:'0 0', offset:.71},
      {translate:'0 -1.5%', offset:.82, opacity:1},
      {translate:'0 0', opacity:guest ? 0 : 1}
    ], {duration:Math.min(duration, 950), easing:'ease-in-out', fill:'forwards'});
    const launch = setTimeout(() => scatter(layer, fox, duration * .77, duration > 1200 ? 58 : 32), duration * .2);
    const end = setTimeout(() => clear?.(), duration);
    clear = () => {
      clearTimeout(launch);
      clearTimeout(end);
      jump.cancel();
      layer.remove();
      if (guest) fox.remove();
      board.classList.remove('celebrating');
      clear = undefined;
    };
  }

  greeting?.addEventListener('click', wave);
  window.addEventListener('pageshow', () => {
    wave();
    const result = document.querySelector('main.win:not([hidden]), main.reward');
    if (result) celebrate(result, 1600);
  });
  window.addEventListener('pagehide', () => clear?.());
  reduced.addEventListener('change', () => clear?.());
  return {celebrate};
})();
