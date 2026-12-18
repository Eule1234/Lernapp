const vorlesen = (() => {
  const synthesis = window.speechSynthesis;
  const Utterance = window.SpeechSynthesisUtterance;
  const available = Boolean(synthesis && Utterance);
  const storageKey = 'entdeckerland.audio.stumm';
  const buttons = new Set();
  let muted = false;
  let active;

  function stop() {
    active?.highlighted?.removeAttribute('data-speaking');
    active = undefined;
    updateButtons();
    synthesis?.cancel();
  }

  function speak(message, { onStart, onFinish } = {}) {
    if (!available || muted || !message) {
      onFinish?.();
      return;
    }
    stop();
    const parts = typeof message === 'string' ? [{ text: message }] : message;
    const reading = { onFinish, highlighted: null, pending: null, utterance: null };
    active = reading;

    function next(index) {
      const part = parts[index];
      if (!part) {
        active = undefined;
        updateButtons();
        onFinish?.();
        return;
      }

      const speech = new Utterance(part.text);
      reading.utterance = speech;
      speech.lang = 'de-DE';
      speech.rate = .8;
      speech.onstart = () => {
        if (active !== reading || reading.utterance !== speech) return;
        if (index === 0) onStart?.();
        reading.highlighted = part.element;
        part.element?.setAttribute('data-speaking', '');
      };
      speech.onend = () => {
        if (active !== reading || reading.utterance !== speech) return;
        part.element?.removeAttribute('data-speaking');
        reading.highlighted = null;
        next(index + 1);
      };
      speech.onerror = event => {
        if (active !== reading || reading.utterance !== speech) return;
        if (event.error === 'not-allowed') {
          reading.highlighted?.removeAttribute('data-speaking');
          reading.highlighted = null;
          reading.utterance = null;
          reading.pending = () => next(index);
          updateButtons();
          return;
        }
        stop();
        onFinish?.();
      };
      synthesis.speak(speech);
    }

    next(0);
  }

  function updateButtons() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(muted));
      const waiting = !muted && active?.pending;
      button.setAttribute('aria-label', waiting ? 'Vorlesen starten' : 'Audio stummschalten');
      button.title = waiting ? 'Vorlesen starten' : muted ? 'Audio einschalten' : 'Audio stummschalten';
    }
  }

  function startPending() {
    const pending = active?.pending;
    if (muted || !pending) return false;
    active.pending = null;
    updateButtons();
    pending();
    return true;
  }

  function setMuted(value) {
    muted = value;
    updateButtons();
    if (muted && active) {
      const onFinish = active.onFinish;
      stop();
      onFinish?.();
    }
  }

  function restore() {
    try {
      setMuted(localStorage.getItem(storageKey) === 'true');
    } catch {
      // Bei gesperrtem Speicher bleibt die Einstellung für die aktuelle Seite erhalten.
    }
  }

  function connect(button, readPrompt) {
    button.hidden = !available;
    button.disabled = !available;
    if (button.hidden) return;

    buttons.add(button);
    updateButtons();
    button.addEventListener('click', () => {
      if (startPending()) return;
      setMuted(!muted);
      try {
        localStorage.setItem(storageKey, String(muted));
      } catch {
        // Der Schalter bleibt auch ohne Browserspeicher bedienbar.
      }
      if (!muted) readPrompt();
    });
  }

  function readRoundEnd(screen, heading) {
    if (!available || muted) return;
    const choices = [...screen.querySelectorAll('[data-round-choice]')]
      .map(element => ({ element, text: element.textContent.trim() }));
    const prompt = { text: 'Was möchtest du jetzt machen?' };
    speak(heading ? [{ text: heading }, prompt, ...choices] : [prompt, ...choices]);
  }

  function readMenu(menu) {
    const prompt = menu.querySelector('header p').textContent;
    const choices = [...menu.querySelectorAll('.subjects a')].map(element => ({
      element,
      text: element.querySelector('strong').textContent
    }));
    speak([{ text: prompt }, ...choices]);
  }

  restore();
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) restore();
  });
  window.addEventListener('click', event => {
    if (event.isTrusted && !buttons.has(event.target)) startPending();
  });
  window.addEventListener('pagehide', stop);

  const resultPage = document.querySelector('[data-announce-round-end]');
  if (resultPage) {
    const readOptions = () => readRoundEnd(resultPage);
    connect(resultPage.querySelector('.sound'), readOptions);
    window.addEventListener('pageshow', readOptions);
  }

  return { connect, readMenu, readRoundEnd, speak, stop };
})();
