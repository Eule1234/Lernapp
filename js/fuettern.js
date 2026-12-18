(() => {
  const foods = [
    {name:'Apfel', icon:'🍎', price:1},
    {name:'Karotte', icon:'🥕', price:2},
    {name:'Beeren', icon:'🫐', price:3}
  ];
  // Mundmitte in Prozent des jeweiligen Bildausschnitts.
  const mouths = {
    fox:[63,69], owl:[50,56], hase:[64,66], kuh:[23,49], clownfisch:[24,55],
    panda:[61,63], elefant:[37,54], baer:[63,61], loewe:[62,63],
    katze:[65,60], hund:[65,55], koala:[63,61], pinguin:[60,57],
    tiger:[63,60], eichhoernchen:[74,62], waschbaer:[63,60],
    schildkroete:[60,58], giraffe:[69,60], 'roter-panda':[63,60]
  };
  const pet = document.querySelector('#pet');
  const message = document.querySelector('#message');
  const feed = document.querySelector('#feed');
  const bite = document.querySelector('#bite');
  const shop = document.querySelector('#foods');
  let current, timer, busy = false;

  if (new URLSearchParams(location.search).get('von') === 'spiele') {
    document.querySelector('.back').href = 'profil.html?von=spiele';
  }

  function balance(child) {
    return Math.max(0, (child.stars || 0) - (child.spentStars || 0));
  }

  function display(child) {
    current = child;
    const stars = balance(child);
    const portion = foods.find(food => food.name === child.portion);
    document.querySelector('#balance').textContent = '★ ' + stars;
    for (const [i, button] of Array.from(shop.children).entries()) {
      button.disabled = busy || !!portion || stars < foods[i].price;
      button.classList.toggle('chosen', portion === foods[i]);
    }
    feed.disabled = busy || !portion;
    feed.textContent = portion ? portion.icon + ' Jetzt füttern' : 'Füttern';
    message.textContent = portion ? 'Mmmh, ' + portion.name + '!' :
      stars ? 'Was soll ich naschen?' : 'Sammle Sterne beim Spielen!';
  }

  function refresh() {
    clearTimeout(timer);
    busy = false;
    pet.classList.remove('eating');
    const child = family.selected();
    if (!child) return location.replace('profilauswahl.html');
    const animal = portraits.choices.find(a => a.id === child.avatar) || portraits.choices[0];
    for (const node of pet.querySelectorAll('#portrait, #muzzle')) portraits.paint(node, animal.id);
    pet.setAttribute('aria-label', animal.label);
    const [x,y] = mouths[animal.id] || [50,60];
    const small = ['kuh', 'elefant', 'clownfisch', 'owl'].includes(animal.id);
    pet.dataset.small = String(small);
    pet.style.setProperty('--x', x + '%');
    pet.style.setProperty('--y', y + '%');
    display(child);
  }

  function change(update) {
    try {
      display(family.updateSelected(current.id, child => {
        if (child.avatar !== current.avatar || child.portion !== current.portion) throw Error();
        update(child);
      }));
      return true;
    } catch {
      refresh();
      message.textContent = 'Bitte prüfe dein Profil noch einmal.';
      return false;
    }
  }

  for (const food of foods) {
    const button = document.createElement('button');
    button.className = 'card';
    button.innerHTML = '<span aria-hidden="true">' + food.icon + '</span>' +
      food.name + '<strong>★ ' + food.price + '</strong>';
    button.onclick = () => {
      if (busy || button.disabled || current.portion) return;
      change(child => {
        if (balance(child) < food.price) throw Error();
        child.spentStars = (child.spentStars || 0) + food.price;
        child.portion = food.name;
      });
    };
    shop.append(button);
  }

  feed.onclick = () => {
    const portion = foods.find(food => food.name === current.portion);
    if (!portion || busy) return;
    busy = true;
    if (!change(child => { delete child.portion; })) return;
    bite.textContent = portion.icon;
    message.textContent = 'Mampf, mampf …';
    pet.classList.add('eating');
    timer = setTimeout(() => {
      refresh();
      message.textContent = 'Danke! Das war lecker!';
    }, 2600);
  };

  window.addEventListener('pageshow', refresh);
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('storage', refresh);
})();
