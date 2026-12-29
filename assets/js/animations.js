'use strict';
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  try { paused = localStorage.getItem('coh-motion-paused') === 'true'; } catch {}
  const quick = document.createElement('button');
  quick.className = 'motion-toggle motion-quick'; quick.type = 'button';
  document.body.append(quick);
  const enabled = () => !paused && !reduced.matches;
  window.COH_MOTION = { enabled };
  const sync = () => {
    document.documentElement.classList.toggle('motion-paused', paused || reduced.matches);
    document.querySelectorAll('.motion-toggle').forEach(button => {
      button.setAttribute('aria-pressed', String(paused || reduced.matches));
      button.textContent = reduced.matches ? 'Motion reduced by your device' : paused ? 'Resume decorative motion' : 'Pause decorative motion';
      button.disabled = reduced.matches;
    });
  };
  document.querySelectorAll('.motion-toggle').forEach(button => button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('coh-motion-paused', String(paused)); } catch {}
    sync();
  }));
  reduced.addEventListener('change', sync); sync();
  if ('IntersectionObserver' in window && enabled()) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        const target = entry.target;
        const delay = target.classList.contains('service-card') ? [...target.parentElement.children].indexOf(target) % 4 * 75 : 0;
        setTimeout(() => target.classList.remove('is-pending'), delay);
        observer.unobserve(target);
      }
    }), { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(el => { el.classList.add('is-pending'); observer.observe(el); });
  }
  document.querySelectorAll('.condition').forEach(details => {
    const summary = details.querySelector('summary');
    let animation = null;
    summary.addEventListener('click', event => {
      if (!enabled() || !details.animate) return;
      event.preventDefault();
      if (animation) { animation.finish(); return; }
      const start = details.offsetHeight;
      const opening = !details.open;
      if (opening) details.open = true;
      const end = opening ? details.offsetHeight : summary.offsetHeight;
      details.style.overflow = 'hidden';
      animation = details.animate({ height: [`${start}px`, `${end}px`] }, { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
      animation.onfinish = () => { details.open = opening; details.style.overflow = ''; animation = null; };
    });
  });
})();
