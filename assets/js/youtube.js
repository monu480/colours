'use strict';
(() => {
  const grid = document.querySelector('#video-grid');
  if (!grid) return;
  const modal = window.COH_MODAL;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  // This is the only video configuration source. Keep exactly four entries in data.js.
  window.COH_DATA.videos.slice(0, 4).forEach(video => {
    const real = /^[a-zA-Z0-9_-]{11}$/.test(video.youtubeId);
    const card = document.createElement('article'); card.className = 'video-card';
    card.innerHTML = `<button type="button" class="video-thumbnail" aria-label="${real ? 'Play video' : 'About this photo preview'}: ${escape(video.title)}"><img src="${escape(video.thumbnail)}" alt="${escape(video.title)}" width="480" height="270" loading="lazy"><span class="play-button" aria-hidden="true"><svg viewBox="0 0 18 22"><path d="M2 2 16 11 2 20Z" fill="currentColor"/></svg></span></button><div class="video-content"><span>${escape(real ? video.category || 'Video' : 'Photo preview · No video yet')}</span><h3>${escape(video.title)}</h3><p>${real ? escape(video.duration || 'Watch on YouTube') : 'From our gallery. Video link to be added.'}</p></div>`;
    card.querySelector('button').addEventListener('click', event => {
      modal.content.replaceChildren();
      modal.show(real ? video.title : 'Photo preview — video not available', event.currentTarget, real ? 'video' : 'preview');
      if (real) {
        const iframe = document.createElement('iframe');
        iframe.title = video.title;
        iframe.src = `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`;
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        modal.content.append(iframe);
      } else {
        const message = document.createElement('div'); message.className = 'preview-message';
        message.innerHTML = `<h3>Room for more learning.</h3><p>This card uses an original gallery photograph. A verified YouTube video is not available yet, so there is nothing to play.</p><a class="button secondary" href="gallery.html">Explore the photo gallery</a>`;
        modal.content.append(message);
      }
    });
    grid.append(card);
  });
})();
