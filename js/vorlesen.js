// Nur sichtbare Aufgaben und Antworten vorlesen. Die Lösung bleibt offen.
(() => {
  const board = document.querySelector('.math-task, .odd-game, .order:not(.daily)');
  const button = board?.querySelector('.sound');
  if (!button) return;
  const synth = window.speechSynthesis;
  button.hidden = !synth || !window.SpeechSynthesisUtterance;
  button.disabled = button.hidden;
  if (button.hidden) return;

  function instruction() {
    const cards = [...board.querySelectorAll('.answers button')];
    if (board.classList.contains('math-task')) {
      const sum = board.querySelector('#math-sum').textContent;
      if (board.querySelector('.answers').hidden) {
        return board.querySelector('#math-title').textContent + '. ' + sum;
      }
      const question = sum.replace('+', 'plus').replace('−', 'minus').replace(/\s*=\s*\?$/, '?');
      return 'Wie viel ist ' + question + ' Wähle: ' + cards.map(card => card.textContent).join(', ');
    }
    if (board.classList.contains('odd-game')) {
      const hint = board.querySelector('.odd-feedback').textContent;
      const names = cards.map(card => card.getAttribute('aria-label'));
      return 'Was passt nicht dazu? ' + names.join(', ') + '. ' + hint;
    }
    const order = cards.map(card => card.textContent.trim()).join(', ');
    const title = board.querySelector('#order-title').textContent.trim();
    const hint = board.querySelector('#order-instruction').textContent.trim();
    return title + ' ' + hint + ' ' + order +
      '. Tippe zuerst auf ein Bild, dann auf seinen neuen Platz. Danach tippe auf Fertig.';
  }

  button.onclick = () => {
    synth.cancel();
    const speech = new SpeechSynthesisUtterance(instruction());
    speech.lang = 'de-DE';
    speech.rate = .82;
    synth.speak(speech);
  };
  board.addEventListener('click', event => {
    if (!button.contains(event.target)) synth.cancel();
  }, true);
  window.addEventListener('pagehide', () => synth.cancel());
})();