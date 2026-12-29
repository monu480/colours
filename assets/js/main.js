'use strict';
(() => {
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.main-nav');
  const menu = document.querySelector('.menu-toggle');
  const groups = [...document.querySelectorAll('.nav-group')];
  const mobile = matchMedia('(max-width: 1023px)');
  const setGroup = (group, open) => {
    group.classList.toggle('open', open);
    group.querySelector('.submenu-toggle').setAttribute('aria-expanded', String(open));
  };
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.body.classList.toggle('menu-open', open);
    document.querySelector('main').inert = open;
    document.querySelector('footer').inert = open;
    if (!open) groups.forEach(g => setGroup(g, false));
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  groups.forEach(group => {
    group.querySelector('.submenu-toggle').addEventListener('click', () => {
      const open = !group.classList.contains('open');
      groups.forEach(g => setGroup(g, false));
      setGroup(group, open);
    });
    group.addEventListener('pointerenter', event => { if (!mobile.matches && event.pointerType === 'mouse') setGroup(group, true); });
    group.addEventListener('pointerleave', () => { if (!mobile.matches && !group.contains(document.activeElement)) setGroup(group, false); });
    group.addEventListener('focusout', event => { if (!group.contains(event.relatedTarget)) setGroup(group, false); });
  });
  document.addEventListener('click', event => { if (!event.target.closest('.nav-group')) groups.forEach(g => setGroup(g, false)); });
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const openGroup = groups.find(g => g.classList.contains('open'));
      if (openGroup) { setGroup(openGroup, false); openGroup.querySelector('button').focus(); }
      else if (nav.classList.contains('is-open')) { setMenu(false); menu.focus(); }
    }
    if (event.key === 'Tab' && nav.classList.contains('is-open')) {
      const items = [menu, ...nav.querySelectorAll('a,button')].filter(el => el.getClientRects().length);
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  const syncHeader = () => header.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', syncHeader, { passive: true }); syncHeader();

  // Native dialog supplies background inertness; explicit restoration and key handling
  // keep navigation predictable when the contents switch between photos and videos.
  const dialog = document.querySelector('#media-dialog');
  const content = dialog.querySelector('.media-content');
  let opener = null, closing = false;
  const clear = () => {
    content.replaceChildren(); // Destroying the iframe stops playback and network activity.
    document.body.classList.remove('modal-open');
    opener?.focus();
    closing = false;
  };
  window.COH_MODAL = {
    dialog, content,
    show(title, trigger, type) {
      opener = trigger || document.activeElement;
      dialog.dataset.type = type;
      dialog.querySelector('#media-title').textContent = title;
      dialog.querySelector('.media-caption').textContent = '';
      dialog.querySelectorAll('.photo-prev,.photo-next').forEach(b => b.hidden = type !== 'photo');
      if (!dialog.open) dialog.showModal();
      document.body.classList.add('modal-open');
      dialog.querySelector('.dialog-close').focus();
    },
    async close() {
      if (!dialog.open || closing) return;
      closing = true;
      content.querySelector('iframe')?.remove();
      if (window.COH_MOTION?.enabled() && dialog.animate) {
        await dialog.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 180, easing: 'ease-out' }).finished.catch(() => {});
      }
      dialog.close();
    }
  };
  dialog.addEventListener('close', clear);
  dialog.addEventListener('cancel', event => { event.preventDefault(); window.COH_MODAL.close(); });
  dialog.querySelector('.dialog-close').addEventListener('click', () => window.COH_MODAL.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) window.COH_MODAL.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('a,button,iframe,[tabindex]')].filter(el => !el.hidden && el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  document.querySelectorAll('.contact-form').forEach(form => {
    const fields = [...form.querySelectorAll('input,textarea')];
    const status = form.querySelector('.form-status');
    const validate = field => {
      const value = field.value.trim();
      let message = '';
      if (field.required && !value) message = 'Please complete this field.';
      else if (field.name === 'name' && value.length < 2) message = 'Please enter at least 2 characters.';
      else if (field.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = 'Please enter a valid email address.';
      else if (field.name === 'phone' && value && !/^[+()\d\s.-]{7,24}$/.test(value)) message = 'Please enter a valid phone number, or leave this blank.';
      else if (field.name === 'message' && value.length < 10) message = 'Please write at least 10 characters.';
      field.setAttribute('aria-invalid', String(Boolean(message)));
      form.querySelector(`#${field.id}-error`).textContent = message;
      return !message;
    };
    fields.forEach(field => {
      field.addEventListener('blur', () => { if (field.value || field.hasAttribute('aria-invalid')) validate(field); });
      field.addEventListener('input', () => { status.textContent = ''; if (field.getAttribute('aria-invalid') === 'true') validate(field); });
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const results = fields.map(validate);
      if (results.includes(false)) {
        status.textContent = 'Please check the highlighted fields. Nothing has been sent.';
        fields[results.indexOf(false)].focus();
        return;
      }
      status.textContent = 'Your details pass the preview checks. This form is not connected: your message has NOT been sent or saved. Please contact Colours of Hope through the social links.';
      status.focus();
    });
  });
})();
