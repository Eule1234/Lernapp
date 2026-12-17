const spielmotive = (() => {
  // Reihenfolge auf der Bildtafel, zeilenweise von links nach rechts.
  const everyday = {
    banane: 'Banane', karotte: 'Karotte', erdbeere: 'Erdbeere', trauben: 'Trauben',
    tasse: 'Tasse', loeffel: 'Löffel', brot: 'Brot', kaese: 'Käse',
    muetze: 'Mütze', rucksack: 'Rucksack', bleistift: 'Bleistift', schere: 'Schere',
    haus: 'Haus', baum: 'Baum', schluessel: 'Schlüssel', lok: 'Lok'
  };
  const tiles = Object.keys(everyday);
  const words = {
    ...everyday,
    apfel: 'Apfel', auto: 'Auto', ball: 'Ball', bett: 'Bett', buch: 'Buch',
    kuh: 'Kuh', sonne: 'Sonne', pfote: 'Pfote', 't-shirt': 'T-Shirt', globus: 'Globus',
    elefant: 'Elefant', clownfisch: 'Clownfisch',
    schnuerschuhe: 'Schuhe', puzzleteile: 'Puzzle'
  };
  return { words, tiles };
})();
