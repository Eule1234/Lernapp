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
    synthesis?.cancel();
  }

  function speak(message, { onFinish } = {}) {
    if (!available || muted || !message) {
      onFinish?.();
      return;
    }
    stop();
    const parts = typeof message === 'string' ? [{ text: message }] : message;
    const reading = { onFinish, highlighted: null };
    active = reading;

    function next(index) {
      const part = parts[index];
      if (!part) {
        active = undefined;
        onFinish?.();
        return;
      }

      const speech = new Utterance(part.text);
      speech.lang = 'de-DE';
      speech.rate = .8;
      speech.onstart = () => {
        if (active !== reading) return;
        reading.highlighted = part.element;
        part.element?.setAttribute('data-speaking', '');
      };
      speech.onend = () => {
        if (active !== reading) return;
        part.element?.removeAttribute('data-speaking');
        reading.highlighted = null;
        next(index + 1);
      };
      speech.onerror = () => {
        if (active !== reading) return;
        stop();
        onFinish?.();
      };
      synthesis.speak(speech);
    }

    next(0);
  }

  function updateButtons() {
    for (const button of buttons) button.setAttribute('aria-pressed', String(muted));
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
    button.setAttribute('aria-label', 'Audio stummschalten');
    updateButtons();
    button.addEventListener('click', () => {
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

  restore();
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) restore();
  });
  window.addEventListener('pagehide', stop);

  const resultPage = document.querySelector('[data-announce-round-end]');
  if (resultPage) {
    const readOptions = () => readRoundEnd(resultPage);
    connect(resultPage.querySelector('.sound'), readOptions);
    window.addEventListener('pageshow', readOptions);
  }

  return { connect, readRoundEnd, speak, stop };
})();
