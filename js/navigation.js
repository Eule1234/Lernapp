const query = new URLSearchParams(location.search);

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
window.addEventListener('pageshow', () => {
  if (!document.querySelector('.home, .profile, .menu')) return;
  let child;
  try {
    child = family.selected();
  } catch {
    // Die Profilauswahl zeigt den Speicherfehler an.
  }
  if (!child && document.querySelector('.profile, .menu')) {
    location.replace('profilauswahl.html');
    return;
  }
  document.querySelectorAll('[data-name], .identity h2').forEach(label => {
    label.textContent = child?.name || 'Entdecker/in';
  });
  const portrait = document.querySelector('.identity .art');
  if (portrait && child) portrait.className = 'art ' + child.avatar;
});
