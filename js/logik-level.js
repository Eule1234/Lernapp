// Die beiden Spiele haben unterschiedlich lange Runden, aber ein gemeinsames Fachlevel.
function startLogicRound() {
  const child = family.selected();
  if (!child) {
    location.replace('profilauswahl.html');
    return;
  }
  const skill = learning.level(child, 'logic');
  let completed = false;

  function finish(firstTry, total) {
    if (completed) return;
    const stars = Math.round(10 * firstTry / total);
    family.updateSelected(child.id, profile => {
      learning.finish(profile, 'logic', {skill, stars});
      profile.stars = (profile.stars || 0) + stars;
    });
    completed = true;
    return stars;
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && (completed || family.selected()?.id !== child.id)) location.reload();
  });
  return {skill, finish};
}
