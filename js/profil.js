const picker = document.querySelector('#pictures');
const options = document.querySelector('#choices');
const statusLine = document.querySelector('#picture-status');
let currentChild;
let selection;

function renderProfile(child) {
  currentChild = child;
  const stars = child.stars || 0;
  document.querySelector('#total-stars').textContent = stars + (stars === 1 ? ' Stern' : ' Sterne');
  portraits.paint(document.querySelector('#change-picture span'), child.avatar);
  const found = portraits.discoveries(child);
  document.querySelectorAll('[data-subject]').forEach(badge => {
    const earned = found.includes(badge.dataset.subject);
    badge.classList.toggle('earned', earned);
    badge.setAttribute('aria-label', badge.textContent + (earned ? ' entdeckt' : ' noch offen'));
  });
  const total = portraits.subjects.length;
  document.querySelector('#count').textContent = found.length + ' von ' + total;
  document.querySelector('.track').style.setProperty('--value', found.length / total * 100 + '%');
  const next = portraits.choices.find(item => !portraits.available(child, item.id));
  document.querySelector('#reward-hint').textContent = next
    ? next.goal + ' für das Bild „' + next.label + '“.'
    : 'Du hast alle Bilder freigeschaltet!';
}

function selectPicture(id) {
  selection = id;
  for (const button of options.children) {
    button.setAttribute('aria-pressed', String(button.value === id));
  }
  statusLine.textContent = 'Ausgewählt: ' + portraits.choices.find(item => item.id === id).label;
}

function openPicker() {
  options.replaceChildren();
  for (const item of portraits.choices) {
    const allowed = portraits.available(currentChild, item.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.value = item.id;
    button.disabled = !allowed;
    const picture = document.createElement('span');
    const image = new Image();
    image.alt = '';
    picture.append(image);
    portraits.paint(picture, item.id);
    const hint = document.createElement('small');
    hint.textContent = allowed ? 'Frei' : item.goal;
    button.append(picture, item.label, hint);
    button.onclick = () => selectPicture(item.id);
    options.append(button);
  }
  selectPicture(currentChild.avatar);
  picker.showModal();
  options.querySelector('[aria-pressed="true"]').focus();
}

document.querySelector('#change-picture').onclick = openPicker;
picker.querySelector('.close').onclick = () => picker.close();
document.querySelector('#save-picture').onclick = () => {
  try {
    const first = !currentChild.chosePortrait;
    renderProfile(portraits.choose(currentChild.id, selection));
    picker.close();
    if (first) document.querySelector('#reward-hint').textContent = 'Geschafft! Der Hase ist jetzt frei.';
  } catch {
    statusLine.textContent = 'Speichern fehlgeschlagen. Bitte öffne dein Profil erneut.';
  }
};

window.addEventListener('pageshow', () => {
  picker.close();
  const child = family.selected();
  if (child) renderProfile(child);
});
