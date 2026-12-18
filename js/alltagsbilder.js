function illustration(key) {
  const files = {
    apple: 'apfel', wake: 'bett', bed: 'bett', shirt: 't-shirt', shoes: 'schnuerschuhe',
    brush: 'zahnbuerste-und-zahnpasta', book: 'buch', ball: 'ball'
  };
  const img = new Image();
  img.alt = '';
  img.onerror = () => {
    img.onerror = null;
    const retry = new URL(img.src);
    retry.searchParams.set('retry', '1');
    img.src = retry.href;
  };
  if (files[key]) {
    img.src = 'assets/03-Spielmotive/' + files[key] + '.png';
    return img;
  }
  const crop = document.createElement('span');
  crop.className = 'art ' + (key === 'school' ? 'bag' : key);
  img.src = 'assets/alltag.webp';
  crop.append(img);
  return crop;
}
