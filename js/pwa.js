if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('Offline-Modus nicht verfügbar', error);
  });
}

function setupInstallation(button) {
  const dialog = document.querySelector('#install-help');
  const standalone = matchMedia('(display-mode: standalone)');
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let request;
  let installed = false;

  function refresh() {
    button.hidden = installed || standalone.matches || navigator.standalone === true;
    dialog.querySelector('#install-apple').hidden = !apple;
    dialog.querySelector('#install-browser').hidden = apple;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    request = event;
    dialog.querySelector('#install-now').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    dialog.close();
    refresh();
  });
  standalone.addEventListener('change', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();

  async function install() {
    if (request) {
      const prompt = request;
      request = null;
      dialog.querySelector('#install-now').hidden = true;
      dialog.close();
      try {
        await prompt.prompt();
        return;
      } catch {
        // Bei einem abgelaufenen Dialog bleibt die Anleitung verfügbar.
      }
    }
    if (!dialog.open) dialog.showModal();
  }
  button.addEventListener('click', install);
  dialog.querySelector('#install-now').addEventListener('click', install);
}

const installButton = document.querySelector('#install-app');
if (installButton) setupInstallation(installButton);

function setupRotationHint() {
  const portrait = matchMedia('(orientation: portrait)');
  const hint = document.createElement('dialog');
  hint.id = 'rotate-device';
  hint.setAttribute('aria-labelledby', 'rotate-title');
  hint.innerHTML = `
    <img src="assets/icon-192.png" width="192" height="192" alt="">
    <span class="device" aria-hidden="true"></span>
    <h2 id="rotate-title">Dreh bitte dein Gerät</h2>
    <p>Im Querformat hast du mehr Platz zum Spielen.</p>
    <form method="dialog"><button>Im Hochformat weiter</button></form>`;
  document.body.append(hint);

  function updateOrientation() {
    if (!portrait.matches) {
      hint.close();
      sessionStorage.removeItem('portrait-dismissed');
    } else if (!hint.open && !sessionStorage.getItem('portrait-dismissed')) {
      hint.showModal();
    }
  }
  hint.addEventListener('close', () => {
    if (portrait.matches) sessionStorage.setItem('portrait-dismissed', 'yes');
  });
  portrait.addEventListener('change', updateOrientation);
  window.addEventListener('pageshow', updateOrientation);
  updateOrientation();
}

setupRotationHint();
