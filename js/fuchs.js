// Der Fuchs ist rein dekorativ. Die Spielzeiten und Eingaben bleiben unabhängig.
const foxMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const greeting = document.querySelector('.greeting');
  const colors = ['#fe3979', '#ffaf00', '#8e42ed', '#00a88b', '#148df5', '#ffda24'];
  let clear;

  function wave() {
    if (!greeting || reduced.matches) return;
    if (greeting.classList.contains('waving')) return;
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
      for (let step = 0; step <= 48; step++) {
        const t = step / 48;
        const px = dx * t * (1.35 - .35 * t) + Math.sin(t * 9 + i) * t * size * .012;
        const py = height * (5.5 * t * t - 4.69 * t);
        frames.push({
          transform: `translate(${px}px,${py}px) rotate(${spin * t}deg) rotateX(${t * 690}deg)`,
          opacity: Math.min(1, t * 16, (1 - t) * 4)
        });
      }
      part.animate(frames, {duration:duration * (.75 + Math.random() * .25), fill:'forwards'});
    }
  }

  function guestFox(board, pose, duration) {
    const fox = new Image();
    fox.alt = '';
    fox.className = 'fox-guest';
    fox.src = 'assets/01-Figuren/fuchs-' + pose + '.webp';
    board.append(fox);
    const original = board.querySelector('.cart, .morning, .happy');
    const fade = [
      {opacity:0}, {opacity:1, offset:.16},
      {opacity:1, offset:.8}, {opacity:0}
    ];
    fox.animate(fade, {duration, fill:'both'});
    const restore = original?.animate(fade.map(frame => ({
      ...frame, opacity:1 - frame.opacity
    })), {duration});
    return () => {
      restore?.cancel();
      fox.remove();
    };
  }

  function encourage(board) {
    clear?.();
    if (!board || reduced.matches || !Element.prototype.animate) return;
    const duration = 610;
    const existing = board.querySelector('.math-fox-thinking, .morning');
    const remove = existing ? null : guestFox(board, 'nachdenken', duration);
    const fox = existing || board.querySelector('.fox-guest');
    const shake = fox.animate([
      {rotate:'0deg', translate:'0 0'},
      {rotate:'-5deg', translate:'-1% 2%'},
      {rotate:'4deg', translate:'1% 1%'},
      {rotate:'-2deg', translate:'0 0'},
      {rotate:'0deg', translate:'0 0'}
    ].map(frame => ({...frame, easing:'ease-in-out'})), {duration});
    clear = () => {
      shake.onfinish = null;
      shake.cancel();
      remove?.();
      clear = undefined;
    };
    shake.onfinish = clear;
  }

  function celebrate(board, duration = 1000, finale = false) {
    clear?.();
    if (!board || reduced.matches || !Element.prototype.animate) return;
    const existing = board.querySelector('.cheer, .happy, .math-fox-cheering');
    const remove = existing ? null : guestFox(board, 'jubel', duration);
    const fox = existing || board.querySelector('.fox-guest');
    const layer = document.createElement('div');
    layer.className = 'fox-burst';
    layer.setAttribute('aria-hidden', 'true');
    board.append(layer);
    // In die Knie gehen, abstossen, am höchsten Punkt abbremsen und weich landen.
    const jumpDuration = Math.min(duration, 950);
    const jump = fox.animate([
      {translate:'0 0', scale:'1', rotate:'0deg', easing:'ease-in-out'},
      {translate:'0 1%', scale:'1.04 .94', rotate:'-2deg', offset:.14, easing:'ease-in'},
      {translate:'0 -3%', scale:'.97 1.04', rotate:'0deg', offset:.22, easing:'cubic-bezier(.2,.6,.45,1)'},
      {translate:'0 -10%', scale:'1', rotate:'3deg', offset:.44, easing:'cubic-bezier(.55,0,.85,.5)'},
      {translate:'0 0', scale:'1', rotate:'0deg', offset:.69, easing:'ease-out'},
      {translate:'0 0', scale:'1.04 .95', rotate:'-1deg', offset:.76, easing:'ease-in-out'},
      {translate:'0 0', scale:'1', rotate:'0deg'}
    ], {duration:jumpDuration});
    const delay = jumpDuration * .22;
    const launch = setTimeout(() => {
      scatter(layer, fox, finale ? 1650 : duration - delay, finale ? 54 : 32);
    }, delay);
    const encore = finale && setTimeout(() => scatter(layer, fox, 1450, 34), 900);
    const trophy = finale && board.querySelector('.cup')?.animate([
      {scale:'.82', rotate:'-6deg'},
      {scale:'1.08', rotate:'3deg', offset:.48},
      {scale:'1', rotate:'0deg'}
    ], {duration:850, easing:'ease-in-out'});
    const end = setTimeout(() => clear?.(), duration);
    clear = () => {
      clearTimeout(launch);
      if (finale) {
        clearTimeout(encore);
        trophy?.cancel();
      }
      clearTimeout(end);
      jump.cancel();
      layer.remove();
      remove?.();
      clear = undefined;
    };
  }

  function finishRound(board) {
    celebrate(board, 2400, true);
  }

  greeting?.addEventListener('click', wave);
  function finishWave(event) {
    if (event.target === greeting) greeting.classList.remove('waving');
  }
  greeting?.addEventListener('animationend', finishWave);
  greeting?.addEventListener('animationcancel', finishWave);
  window.addEventListener('pageshow', () => {
    wave();
    const result = document.querySelector('main.win:not([hidden]), main.reward');
    if (result) finishRound(result);
  });
  window.addEventListener('pagehide', () => clear?.());
  reduced.addEventListener('change', () => clear?.());
  return {celebrate, encourage, finishRound, stop: () => clear?.()};
})();
