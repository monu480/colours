'use strict';
(() => {
  const photos = window.COH_DATA.gallery;
  const modal = window.COH_MODAL;
  let visible = photos;
  let current = 0;
  const render = () => {
    const item = visible[current];
    if (!item) return;
    const img = document.createElement('img');
    img.src = item.image; img.alt = item.alt;
    img.width = item.width; img.height = item.height;
    modal.content.replaceChildren(img);
    modal.dialog.querySelector('#media-title').textContent = item.caption || item.originalCategory.replaceAll('"', '');
    modal.dialog.querySelector('.media-caption').textContent = `${current + 1} of ${visible.length} · ${item.originalCategory.replaceAll('"', '')}`;
  };
  const move = delta => { current = (current + delta + visible.length) % visible.length; render(); };
  document.querySelectorAll('[data-photo]').forEach(button => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.photo);
      if (!document.querySelector('#gallery-grid')) {
        visible = [...document.querySelectorAll('[data-photo]')].map(b => photos.find(p => p.id === Number(b.dataset.photo)));
      }
      current = visible.findIndex(p => p.id === id);
      modal.show('Photograph', button, 'photo'); render();
    });
  });
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    visible = photos.filter(p => category === 'All' || p.category === category);
    const ids = new Set(visible.map(p => p.id));
    document.querySelectorAll('#gallery-grid [data-photo]').forEach(b => b.closest('figure').hidden = !ids.has(Number(b.dataset.photo)));
    document.querySelector('#gallery-count').textContent = `${visible.length} photographs${category === 'All' ? '' : ' · ' + category}`;
  }));
  modal.dialog.querySelector('.photo-prev').addEventListener('click', () => move(-1));
  modal.dialog.querySelector('.photo-next').addEventListener('click', () => move(1));
  modal.dialog.addEventListener('keydown', event => {
    if (modal.dialog.dataset.type !== 'photo') return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); }
  });
  let startX = 0, startY = 0;
  modal.content.addEventListener('touchstart', e => { startX = e.changedTouches[0].clientX; startY = e.changedTouches[0].clientY; }, { passive: true });
  modal.content.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
    if (modal.dialog.dataset.type === 'photo' && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
