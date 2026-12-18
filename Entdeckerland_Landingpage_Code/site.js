const dialog = document.querySelector('#video-dialog');
const video = dialog.querySelector('video');
const videoUrl = document.querySelector('#werbevideo').dataset.videoSrc.trim();

if (videoUrl) {
  document.querySelector('[data-video-label]').textContent = 'Video ansehen';
  document.querySelector('[data-video-status]').textContent = 'Entdeckerland im Video kennenlernen.';
  dialog.querySelector('.video-direct').href = videoUrl;

  for (const link of document.querySelectorAll('[data-video]')) {
    link.href = videoUrl;
    link.hidden = false;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      event.preventDefault();
      if (!video.hasAttribute('src')) video.src = link.href;
      dialog.showModal();
      video.play().catch(() => {});
    });
  }
}

dialog.addEventListener('close', () => video.pause());
