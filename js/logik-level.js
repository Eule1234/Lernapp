// Eigene Spielstände für beide Logikspiele, ein gemeinsames Fachlevel.
function startLogicRound(game, practice = false) {
  const child = family.selected();
  if (!child) {
    location.replace('profilauswahl.html');
    return;
  }
  const saved = practice ? null : child.logicGames?.[game];
  const skill = saved?.skill ?? learning.level(child, 'logic');
  const round = {
    skill, childId: child.id, lostHearts: saved?.lostHearts ?? 0,
    state: saved?.state || {}, save, finish
  };
  let revision = saved?.revision;
  let completed = false;

  function update(change) {
    family.updateSelected(child.id, profile => {
      profile.logicGames ??= {};
      if (profile.logicGames[game]?.revision !== revision) {
        location.reload();
        throw new Error('Diese Runde wurde bereits fortgesetzt.');
      }
      change(profile);
    });
  }

  function save(state) {
    if (practice || completed) return;
    const next = crypto.randomUUID();
    update(profile => {
      profile.logicGames[game] = {skill, lostHearts: round.lostHearts, state, revision: next};
    });
    revision = next;
  }

  function finish(firstTry, total) {
    if (completed || practice) return;
    const stars = Math.round(10 * firstTry / total);
    update(profile => {
      learning.finish(profile, 'logic', {skill, stars, lostHearts: round.lostHearts});
      profile.stars = (profile.stars || 0) + stars;
      delete profile.logicGames[game];
    });
    completed = true;
    return stars;
  }

  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const active = family.selected();
    if (completed || active?.id !== child.id || (!practice && active.logicGames?.[game]?.revision !== revision)) {
      location.reload();
    }
  });
  return round;
}
