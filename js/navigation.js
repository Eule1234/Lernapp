// Die beiden Profile sind Platzhalter aus dem Entwurf.
const query = new URLSearchParams(location.search);
const profiles = ['Mia', 'Noah'];
const storageKey = 'entdeckerland.auswahl';

function selectedProfile() {
  const choice = new URLSearchParams(location.search).get('kind');
  if (profiles.includes(choice)) {
    try {
      localStorage.setItem(storageKey, choice);
    } catch {
      // Die Navigation funktioniert auch bei deaktiviertem Browserspeicher.
    }
    history.replaceState(null, '', location.pathname);
    return choice;
  }
  try {
    const saved = localStorage.getItem(storageKey);
    return profiles.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

function showProfile(name) {
  if (!name) return;
  document.querySelectorAll('[data-name], .identity h2').forEach(label => {
    label.textContent = name;
  });
  const portrait = document.querySelector('.identity .art');
  if (portrait) portrait.className = 'art ' + name.toLowerCase();
}

// Nur feste interne Ziele zulassen, auch wenn die Seite direkt geöffnet wurde.
function configureBackLinks() {
  const source = query.get('von');
  const back = document.querySelector('.back');
  if (!back) return;

  if (document.querySelector('.pin')) {
    if (source === 'start') back.href = 'index.html';
    if (source === 'profil') back.href = 'profil.html';
    if (source === 'spielprofil') back.href = 'profil.html?von=spiele';
  }
  if (document.querySelector('.profile') && source === 'spiele') {
    back.href = 'spielauswahl.html';
    document.querySelector('.settings').href = 'eltern.html?von=spielprofil';
  }
  if (document.querySelector('.order') && source === 'logik') {
    back.href = 'spielauswahl.html';
    const [previous, next] = document.querySelectorAll('.order .action');
    previous.href = back.href;
    next.href = 'erfolg.html';
    next.setAttribute('aria-label', 'Ergebnis ansehen');
  }
}

configureBackLinks();
window.addEventListener('pageshow', () => showProfile(selectedProfile()));
