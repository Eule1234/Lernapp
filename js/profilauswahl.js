const cards = document.querySelector('#cards');
const empty = document.querySelector('#empty');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const heading = document.querySelector('.players h1');
const sound = document.querySelector('.players .sound');
let page = 0;

function readProfiles() {
  const profiles = cards.hidden ? [] : [...cards.children].map(element => ({
    element,
    text: element.querySelector('h2').textContent
  }));
  vorlesen.speak([{ text: heading.textContent }, ...profiles]);
}

function render() {
  cards.replaceChildren();
  previous.hidden = next.hidden = true;
  try {
    const account = family.read();
    const children = account?.children || [];
    empty.hidden = children.length > 0;
    cards.hidden = !children.length;
    if (!children.length) {
      empty.querySelector('p').textContent = account
        ? 'Bitte deine Eltern, dein Profil anzulegen.'
        : 'Richte mit deinen Eltern die App ein.';
      empty.querySelector('a').textContent = account ? 'Kind hinzufügen' : 'Elternkonto erstellen';
      return;
    }

    const start = page * 2;
    previous.hidden = page === 0;
    next.hidden = start + 2 >= children.length;
    for (const child of children.slice(start, start + 2)) {
      const card = document.querySelector('#child-card').content.cloneNode(true);
      portraits.paint(card.querySelector('.art'), child.avatar);
      card.querySelector('h2').textContent = child.name;
      const link = card.querySelector('a');
      link.setAttribute('aria-label', child.name + ' auswählen');
      link.onclick = event => {
        try {
          family.select(child.id);
        } catch {
          event.preventDefault();
          showError();
        }
      };
      cards.append(card);
    }
  } catch {
    showError();
  }
}

function showError() {
  vorlesen.stop();
  cards.hidden = previous.hidden = next.hidden = true;
  empty.hidden = false;
  empty.querySelector('p').textContent = 'Profile nicht verfügbar. Bitte Browserspeicher prüfen.';
  empty.querySelector('a').hidden = true;
}

function renderAndRead() {
  render();
  readProfiles();
}

vorlesen.connect(sound, readProfiles);
previous.onclick = () => { page--; renderAndRead(); };
next.onclick = () => { page++; renderAndRead(); };
window.addEventListener('pageshow', renderAndRead);
