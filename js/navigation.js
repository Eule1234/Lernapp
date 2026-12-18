const query = new URLSearchParams(location.search);
const gameMenu = document.querySelector('[data-game-menu]');

function readGameMenu() {
  const prompt = gameMenu.querySelector('header p').textContent;
  const choices = [...gameMenu.querySelectorAll('.subjects a')].map(element => ({
    element,
    text: element.querySelector('strong').textContent
  }));
  vorlesen.speak([{ text: prompt }, ...choices]);
}

if (gameMenu) vorlesen.connect(gameMenu.querySelector('.sound'), readGameMenu);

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
    back.href = 'logik-auswahl.html';
    back.setAttribute('aria-label', 'Zurück zu den Logikspielen');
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
  const practiceLink = document.querySelector('.practice-link');
  if (practiceLink) {
    const count = Object.keys(child.practice || {}).length;
    practiceLink.textContent = count ? '↻ Üben (' + count + ')' : '↻ Üben';
  }
  if (document.querySelector('.menu')) {
    for (const link of document.querySelectorAll('.subjects a')) {
      const subject = portraits.subjects.find(key => link.classList.contains(key));
      const badge = link.querySelector('.game-level');
      if (badge) badge.textContent = 'Level ' + learning.level(child, subject);
      link.onclick = () => {
        try {
          portraits.discover(child.id, subject);
        } catch {
          // Bei einem Profilwechsel im zweiten Tab keine fremden Erfolge speichern.
          location.replace('profilauswahl.html');
          return false;
        }
      };
    }
  }
  if (gameMenu) readGameMenu();
});
