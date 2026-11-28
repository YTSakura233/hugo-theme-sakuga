// Sakuga theme: wires the blog's controls to the sakuga-vfx effects layer.
// Presses squash on springs, clicks land impact frames, and things spring into place as they scroll in.
(() => {
'use strict';
const FX = window.SakugaFX;
const doc = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = () => !FX || FX.calm;
const fx = (name, ...a) => { if (FX && !FX.calm) FX[name](...a); };

/* ───────── squash & stretch ─────────
   One spring loop for every pressable thing. While an element moves we own its inline transform,
   and take `transform` out of its CSS transition so the spring isn't smoothed away. */
const moving = new Set();
let last = 0, looping = false;
function loop(ms) {
  const dt = Math.min(0.034, Math.max(0, (ms - last) / 1000)); last = ms;
  for (const o of moving) {
    const y = o.s.step(dt), p = o.pop.step(dt), r = o.tilt.step(dt);
    const still = Math.abs(y - 1) < 0.002 && Math.abs(o.s.v) < 0.02 && Math.abs(p - 1) < 0.002 && Math.abs(o.pop.v) < 0.02 && Math.abs(r) < 0.03 && Math.abs(o.tilt.v) < 0.05;
    if (still) { o.el.style.transform = ''; o.el.style.transitionProperty = ''; moving.delete(o); continue; }
    const lift = o.lift && o.el.matches(':hover') ? o.lift + ' ' : '';
    o.el.style.transform = `${lift}rotate(${r.toFixed(2)}deg) scale(${((1 + (1 - y) * o.wide) * p).toFixed(4)}, ${(y * p).toFixed(4)})`;
  }
  if (moving.size) requestAnimationFrame(loop); else looping = false;
}
function wake(o) {
  if (calm()) return;
  if (!moving.has(o)) { o.el.style.transitionProperty = 'box-shadow, background-color, border-color, color, opacity, translate, scale, rotate'; moving.add(o); }
  if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(loop); }
}
function squash(el, { low = 0.86, wide = 0.5, k = 520, d = 15, lift = '' } = {}) {
  if (!FX || el._sq) return el._sq;
  const o = el._sq = { el, wide, lift, s: new FX.Spring(1, k, d), pop: new FX.Spring(1, 300, 12), tilt: new FX.Spring(0, 260, 10) };
  el.addEventListener('pointerdown', (e) => { if (e.button) return; o.s.to = low; wake(o); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) el.addEventListener(ev, () => { if (o.s.to !== 1) { o.s.to = 1; wake(o); } });
  return o;
}
// a hit: squash flat, overshoot tall, and kick the tilt
function hit(el, { flat = 0.62, pop = 1.1, tilt = -4 } = {}) {
  const o = el._sq; if (!o) return;
  o.s.x = Math.min(o.s.x, flat); o.s.to = 1; o.pop.x = pop; o.tilt.x = tilt; wake(o);
}

/* ───────── impact frame ───────── */
function flash(el, ms = 120) { if (calm()) return; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), ms); }
function impact(el, { word = 'don', big = 1 } = {}) {
  if (!FX || calm()) return;
  const c = FX.at(el), r = Math.min(130, Math.max(70, Math.min(c.w, c.h) * 0.45)) * big;
  hit(el, { flat: 0.78, pop: 1.05, tilt: -2.2 });
  flash(el, 110);
  fx('burst', c.x, c.y, { r, spikes: 17, life: 0.48 });
  fx('shards', c.x, c.y, { n: 10, speed: 250, size: 8, life: 0.9, arc: 6.28, grav: 320 });
  for (const [dx, dy] of [[-1, -0.6], [1, -0.9], [-1, 0.8], [1, 0.9]]) fx('puff', c.x + dx * Math.min(c.w / 2, 160), c.y + dy * Math.min(c.h / 2, 60), { size: FX.rnd(11, 15), n: 5, vx: dx * 44, vy: dy * 28 - 6, life: FX.rnd(0.7, 1) });
  fx('sfx', word, c.x + 12, c.y - Math.min(c.h / 2, 90) - 20, { size: 150 * big, rot: -0.12, life: 1.05 });
  fx('ticks', c.x - r - 10, c.y - r * 0.6, { dir: -2.4, n: 2, r: 4, len: 22, life: 0.45 });
  fx('ticks', c.x + r + 14, c.y - r * 0.5, { dir: -0.7, n: 2, r: 4, len: 22, life: 0.45 });
}
// the small one: wedges flick off a corner
function flick(el, fy = 0) {
  if (!FX || calm()) return;
  const c = FX.at(el, 1, fy);
  fx('ticks', c.x - 6, c.y - 2, { dir: -1.05, n: 3, r: 5, len: 15, fan: 0.36, life: 0.45 });
}

/* ───────── links that land an impact before they go ───────── */
function plainClick(e) { return !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey); }
function goAfter(e, href, ms) {
  if (calm() || !plainClick(e)) return;
  e.preventDefault();
  setTimeout(() => { location.href = href; }, ms);
}

/* ───────── theme ───────── */
function setTheme(t) {
  doc.dataset.theme = t;
  try { localStorage.setItem('sk-theme', t); } catch (_) {}
  const f = $('iframe.giscus-frame');
  if (f) f.contentWindow.postMessage({ giscus: { setConfig: { theme: t === 'dark' ? f.dataset.dark || 'dark_dimmed' : f.dataset.light || 'light' } } }, 'https://giscus.app');
}

/* ───────── wire it all up ───────── */
function init() {
  // header + nav
  const header = $('.site-header');
  $$('.nav a').forEach((a) => {
    squash(a, { low: 0.82, wide: 0.4 });
    a.addEventListener('pointerdown', () => { if (!FX || calm()) return; const c = FX.at(a); fx('ticks', c.x, c.y - c.h / 2 - 4, { dir: -Math.PI / 2, n: 3, r: 4, len: 12, fan: 0.5, life: 0.35 }); });
  });
  const brand = $('.brand img'); if (brand) squash(brand, { low: 0.75, wide: 0.3 });
  const nt = $('.nav-toggle');
  if (nt) {
    squash(nt, { low: 0.8 });
    nt.addEventListener('click', () => { const open = header.classList.toggle('open'); nt.setAttribute('aria-expanded', open); });
    document.addEventListener('click', (e) => { if (!header.contains(e.target)) { header.classList.remove('open'); nt.setAttribute('aria-expanded', 'false'); } });
  }

  // theme switch: the knob slides on a spring, a pon! and a glint where it lands
  const sw = $('.switch');
  if (sw) {
    squash(sw, { low: 0.78, wide: 0.35 });
    sw.addEventListener('click', () => {
      const next = doc.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next); sw.setAttribute('aria-checked', next === 'dark');
      hit(sw, { flat: 0.7, pop: 1.12, tilt: next === 'dark' ? 5 : -5 });
      if (!FX || calm()) return;
      setTimeout(() => {
        const k = FX.at($('.knob', sw));
        fx('kira', k.x, k.y, { r: 15, life: 0.6 });
        fx('puff', k.x + (next === 'dark' ? 14 : -14), k.y + 4, { size: 8, n: 4, vx: next === 'dark' ? 40 : -40, vy: -10, life: 0.6 });
        fx('sfx', 'pon', k.x - 4, k.y + 52, { size: 70, rot: 0.1, life: 0.8 });
      }, 160);
    });
  }

  // pills, chips and buttons squash; buttons flick wedges off their corner
  $$('.pill, .chip, .pager a').forEach((el) => { squash(el, { low: 0.8, wide: 0.45 }); el.addEventListener('click', () => flick(el)); });
  $$('.btn').forEach((el) => { squash(el, { low: 0.6, wide: 0.26 }); });
  $$('.site-footer .social a').forEach((el) => squash(el, { low: 0.75, wide: 0.4 }));

  // cards: lift on hover, squash on press, an impact frame on click, then go
  $$('.card, .neighbors a, .friend, .hit').forEach((el) => {
    squash(el, { low: 0.95, wide: 0.6, lift: 'translate(-3px, -4px)' });
    const href = el.dataset.href || el.getAttribute('href');
    el.addEventListener('click', (e) => {
      if (e.target.closest('.chip')) return;   // a category chip inside a card goes to the category
      if (!plainClick(e)) { if (href && !e.target.closest('a')) open(href, '_blank'); return; }
      const isCard = el.classList.contains('card');
      impact(el, { word: isCard ? 'don' : 'pon', big: isCard ? 1 : 0.7 });
      if (!href) return;
      e.preventDefault();
      if (calm()) location.href = href; else setTimeout(() => { location.href = href; }, 360);
    });
    if (el.tagName !== 'A' && href) el.addEventListener('auxclick', (e) => { if (e.button === 1) open(href, '_blank'); });
  });

  // hero: the title springs in letter by letter, and the avatar takes hits
  const hero = $('.hero');
  if (hero) {
    const h = $('h1', hero);
    if (h && !h.dataset.split) {
      h.dataset.split = 1; const text = h.textContent.trim(); h.setAttribute('aria-label', text); h.textContent = '';
      // letters are grouped by word so a line only ever breaks between words
      let i = 0;
      for (const part of text.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { h.append(' '); continue; }
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        for (const ch of part) { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--c', i++); s.textContent = ch; w.append(s); }
        h.append(w);
      }
    }
    const av = $('.avatar', hero);
    if (av) {
      squash(av, { low: 0.7, wide: 0.35 });
      const words = ['don', 'pon', 'gogo', 'zuza'];
      let n = 0;
      av.addEventListener('click', () => impact(av, { word: words[n++ % words.length], big: 0.9 }));
      let first = true; try { first = !sessionStorage.getItem('sk-hello'); sessionStorage.setItem('sk-hello', 1); } catch (_) {}
      if (first) setTimeout(() => impact(av, { word: 'don', big: 0.85 }), 900);
    }
  }

  // code blocks: copy with a kachi!
  $$('.codeblock .copy').forEach((b) => {
    squash(b, { low: 0.75 });
    b.addEventListener('click', async () => {
      const code = $('.lntd:last-child code', b.closest('.codeblock')) || $('pre code', b.closest('.codeblock')) || $('pre', b.closest('.codeblock'));
      try { await navigator.clipboard.writeText(code.innerText.replace(/\n$/, '')); } catch (_) { return; }
      const label = $('span', b), was = label.textContent; label.textContent = '已复制'; setTimeout(() => { label.textContent = was; }, 1400);
      hit(b, { flat: 0.6, pop: 1.15, tilt: -6 });
      if (!FX || calm()) return; const c = FX.at(b);
      fx('sfx', 'kachi', c.x - 30, c.y - 34, { size: 76, rot: -0.15, life: 0.85 });
      fx('kira', c.x + c.w / 2 - 4, c.y - c.h / 2 + 2, { r: 12, life: 0.6 });
    });
  });

  // back to top: speed lines and a shu!
  const top = $('.to-top');
  if (top) {
    squash(top, { low: 0.7, wide: 0.3 });
    const onScroll = () => top.classList.toggle('show', scrollY > 600);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    top.addEventListener('click', () => {
      hit(top, { flat: 0.55, pop: 1.2, tilt: 0 });
      if (FX && !calm()) { const c = FX.at(top); fx('lines', c.x, c.y + 30, { n: 7, dir: Math.PI / 2, len: 46, spread: 18, life: 0.4 }); fx('sfx', 'shu', c.x - 60, c.y - 30, { size: 90, rot: -0.2, life: 0.8 }); }
      scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    });
  }

  // reading progress
  const bar = $('.progress'), art = $('.post-card');
  if (bar && art) {
    let pend = false;
    const upd = () => { pend = false; const r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6; bar.style.setProperty('--p', Math.min(1, Math.max(0, -r.top / Math.max(1, total))).toFixed(4)); };
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  // table of contents follows the reading position
  const toc = $('.toc');
  if (toc) {
    const links = new Map($$('a[href^="#"]', toc).map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const heads = $$('.prose h2[id], .prose h3[id], .prose h4[id]').filter((h) => links.has(h.id));
    let cur = null;
    const pick = () => {
      let on = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 140) on = h;
      if (on && on !== cur) { cur = on; links.forEach((a) => a.classList.remove('on')); links.get(on.id).classList.add('on'); }
    };
    addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true }); pick();
  }

  reveal();
}

/* ───────── entrances: things spring up into place as they scroll in ───────── */
function reveal() {
  const els = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || calm()) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e) => { e.target.style.setProperty('--i', i++); e.target.classList.add('in'); io.unobserve(e.target); });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });   // any part on screen: a very tall element may never show 8% of itself
  els.forEach((e) => io.observe(e));
  // a safety net: during a page transition the observer's first report can be lost,
  // so anything already on screen when the page settles is shown anyway
  const sweep = () => els.forEach((e) => {
    if (e.classList.contains('in')) return;
    const r = e.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) { e.classList.add('in'); io.unobserve(e); }
  });
  setTimeout(sweep, 700);
  addEventListener('load', () => setTimeout(sweep, 100), { once: true });
  addEventListener('pageshow', (e) => { if (e.persisted) sweep(); });
}

/* ───────── search page ───────── */
window.SakugaSearch = function (index) {
  const input = $('#q'), out = $('.search-results'), status = $('.search-status');
  if (!input) return;
  let data = null, t = 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mark = (s, ks) => { let h = esc(s); for (const k of ks) h = h.replace(new RegExp(esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`); return h; };
  async function load() { if (!data) data = await fetch(index).then((r) => r.json()); return data; }
  async function run() {
    const q = input.value.trim(), ks = q.split(/\s+/).filter(Boolean);
    const u = new URL(location); q ? u.searchParams.set('q', q) : u.searchParams.delete('q'); history.replaceState(null, '', u);
    if (!ks.length) { out.innerHTML = ''; status.textContent = '输入关键词，开始搜索。'; return; }
    const all = await load(), lk = ks.map((k) => k.toLowerCase());
    const hits = all.map((p) => {
      const tt = p.title.toLowerCase(), body = p.content.toLowerCase(); let score = 0;
      for (const k of lk) { if (tt.includes(k)) score += 10; else if (body.includes(k) || p.tags.join(' ').toLowerCase().includes(k)) score += 1; else return null; }
      const at = Math.max(0, body.indexOf(lk[0]) - 40);
      return { p, score, snip: (at ? '…' : '') + p.content.slice(at, at + 140) + '…' };
    }).filter(Boolean).sort((a, b) => b.score - a.score);
    status.textContent = hits.length ? `找到 ${hits.length} 篇文章` : '没有找到相关文章 :(';
    out.innerHTML = hits.map((h, i) => `<a class="panel hit" data-reveal style="--i:${i}" href="${h.p.permalink}"><time>${esc(h.p.date)}</time><br><b>${mark(h.p.title, ks)}</b><p>${mark(h.snip, ks)}</p></a>`).join('');
    $$('.hit', out).forEach((el) => { squash(el, { low: 0.95, wide: 0.6, lift: 'translate(-3px, -4px)' }); el.addEventListener('click', (e) => { impact(el, { word: 'pon', big: 0.7 }); goAfter(e, el.href, 340); }); requestAnimationFrame(() => el.classList.add('in')); });
  }
  input.addEventListener('input', () => {
    clearTimeout(t); t = setTimeout(run, 160);
    if (FX && !calm()) { const c = FX.at(input, 1, 0.5); fx('ticks', Math.min(c.x, FX.at(input).x - c.w / 2 + 14 + input.value.length * 11), c.y - 18, { dir: -1.3, n: 2, r: 3, len: 9, fan: 0.5, life: 0.3 }); }
  });
  const q0 = new URLSearchParams(location.search).get('q'); if (q0) input.value = q0;
  run();
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
