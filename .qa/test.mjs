import { Window } from './node_modules/happy-dom/lib/index.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(import.meta.dirname, '..');
const pages = ['index','about','services','gallery','who-we-help','contact'];
const scripts = ['data','main','gallery','youtube','animations'];
let passed = 0;
const check = (value, text) => { assert.ok(value, text); passed++; };
function load(page, setup = () => {}) {
  const w = new Window({ url: `http://localhost:4173/${page}.html`, settings: { disableCSSFileLoading: true, disableJavaScriptFileLoading: true, disableIframePageLoading: true } });
  w.document.write(fs.readFileSync(path.join(root, page + '.html'), 'utf8'));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  setup(w);
  for (const s of scripts) w.eval(fs.readFileSync(path.join(root, 'assets/js', s + '.js'), 'utf8'));
  return w;
}
const docs = new Map();
for (const page of pages) {
  const w = load(page), d = w.document; docs.set(page, w);
  check(d.querySelectorAll('h1').length === 1, `${page}: one h1`);
  const ids = [...d.querySelectorAll('[id]')].map(el => el.id);
  check(new Set(ids).size === ids.length, `${page}: unique IDs`);
  for (const el of d.querySelectorAll('img,script[src],link[href]')) {
    const file = el.getAttribute('src') || el.getAttribute('href');
    check(fs.existsSync(path.join(root, file)), `${page}: asset ${file}`);
  }
  check([...d.querySelectorAll('img')].every(img => img.hasAttribute('alt')), `${page}: image alternatives`);
  check(!d.querySelector('iframe'), `${page}: no iframe before a click`);
  check(!d.body.textContent.includes('every Saturday') && !d.body.textContent.includes('monthly Free Parent'), `${page}: no disputed frequency`);
  const toggle = d.querySelector('.submenu-toggle'); toggle.click();
  check(toggle.getAttribute('aria-expanded') === 'true', `${page}: dropdown opens`);
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  check(toggle.getAttribute('aria-expanded') === 'false', `${page}: dropdown Escape closes`);
  const menu = d.querySelector('.menu-toggle'); menu.click();
  check(d.querySelector('main').inert && menu.getAttribute('aria-expanded') === 'true', `${page}: mobile menu inertness`);
  menu.click(); check(!d.querySelector('main').inert, `${page}: mobile menu restores page`);
  d.querySelector('.motion-quick').click();
  check(d.documentElement.classList.contains('motion-paused'), `${page}: motion pauses`);
}
for (const [page, w] of docs) for (const a of w.document.querySelectorAll('a[href]')) {
  const href = a.getAttribute('href'); if (/^(https?:|mailto:|tel:)/.test(href)) continue;
  const [file, hash] = href.split('#'); const target = (file || page + '.html').replace('.html','');
  check(docs.has(target), `${page}: target ${file}`);
  if (hash) check(docs.get(target).document.getElementById(hash), `${page}: anchor ${href}`);
}
const home = docs.get('index'), hd = home.document;
check(hd.querySelectorAll('.video-card').length === 4, 'Exactly four video cards');
check(home.COH_DATA.videos.every(v => !v.youtubeId && !v.duration), 'Unverified video IDs and durations empty');
hd.querySelector('.video-thumbnail').click();
check(hd.querySelector('dialog').open && !hd.querySelector('iframe'), 'Preview opens honestly without iframe');
await home.COH_MODAL.close();
check(!hd.querySelector('dialog').open, 'Preview dialog closes');
const gw = docs.get('gallery'), gd = gw.document;
for (const button of gd.querySelectorAll('[data-filter]')) {
  button.click();
  const expected = gw.COH_DATA.gallery.filter(p => button.dataset.filter === 'All' || p.category === button.dataset.filter).length;
  check(gd.querySelectorAll('.gallery-tile:not([hidden])').length === expected, `Gallery filter: ${button.dataset.filter}`);
}
gd.querySelector('[data-filter="All"]').click();
gd.querySelector('[data-photo="13"]').click();
check(gd.querySelector('dialog').open, 'Photo lightbox opens');
check(gd.querySelector('.media-content img').getAttribute('src').includes('013'), 'Correct photo opens');
gd.querySelector('.photo-next').click();
check(gd.querySelector('.media-content img').getAttribute('src').includes('014'), 'Next photo');
gd.querySelector('dialog').dispatchEvent(new gw.KeyboardEvent('keydown', {key:'ArrowLeft'}));
check(gd.querySelector('.media-content img').getAttribute('src').includes('013'), 'Keyboard previous photo');
await gw.COH_MODAL.close();
check(!gd.querySelector('.media-content').children.length, 'Closing clears media');
for (const page of ['index','contact']) {
  const w = docs.get(page), d = w.document, form = d.querySelector('form');
  const submit = () => form.dispatchEvent(new w.Event('submit', {cancelable:true}));
  submit(); check(d.querySelectorAll('[aria-invalid="true"]').length === 3, `${page}: empty required field errors`);
  d.querySelector('#name').value='QA Visitor'; d.querySelector('#email').value='test@example.com'; d.querySelector('#message').value='Local prototype validation message.';
  submit(); check(form.querySelector('.form-status').textContent.includes('NOT been sent'), `${page}: honest valid-form status`);
  d.querySelector('#phone').value='letters'; submit(); check(d.querySelector('#phone').getAttribute('aria-invalid') === 'true', `${page}: optional phone validation`);
}
// Unit-test the configured-video branch without loading any remote iframe or media.
const vw = load('index');
vw.document.querySelector('#video-grid').replaceChildren();
vw.COH_DATA.videos[0].youtubeId='QA_TEST_001';
vw.eval(fs.readFileSync(path.join(root,'assets/js/youtube.js'),'utf8'));
vw.document.querySelector('.video-thumbnail').click();
check(vw.document.querySelector('iframe')?.getAttribute('src').includes('youtube-nocookie.com/embed/QA_TEST_001'), 'Configured video iframe is created only on click');
await vw.COH_MODAL.close(); check(!vw.document.querySelector('iframe'), 'Video iframe removed on close');
console.log(`PASS: ${passed} assertions across six pages. DOM tests do not establish visual layout or real YouTube playback.`);
fs.writeFileSync(path.join(root,'.qa/test-results.txt'),`PASS: ${passed} static and DOM assertions.\n`);
for (const w of [...docs.values(),vw]) w.happyDOM.abort();
