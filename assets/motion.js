// Pingo home page: motion for "And there's more", Privacy, FAQ and the closing call to action.
// No libraries, no network. People who ask for less motion get still, complete sections.
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Headings: split into words that rise in ----------
  $$('h2.split').forEach((h) => {
    let i = 0;
    const wrapWords = (text, cls) => {
      const frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'w' + (cls ? ' ' + cls : '');
        w.style.setProperty('--wi', i++);
        w.textContent = part;
        frag.append(w);
      });
      return frag;
    };
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    [...h.childNodes].forEach((n) => {
      const frag = n.nodeType === 3 ? wrapWords(n.textContent) : wrapWords(n.textContent, n.className);
      [...frag.childNodes].forEach((c) => c.nodeType === 1 && c.setAttribute('aria-hidden', 'true'));
      h.replaceChild(frag, n);
    });
  });

  // ---------- Bento cards: stagger by column, then let them tilt ----------
  const cards = $$('#more .bento .gcard');
  cards.forEach((c, i) => c.style.setProperty('--i', i));
  function setDelays() {
    const rows = new Map();
    cards.forEach((c) => {
      const top = Math.round(c.offsetTop / 10);
      if (!rows.has(top)) rows.set(top, []);
      rows.get(top).push(c);
    });
    rows.forEach((list) => list.sort((a, b) => a.offsetLeft - b.offsetLeft).forEach((c, col) => {
      if (!c.classList.contains('in')) c.style.setProperty('--delay', (col * 0.11).toFixed(2) + 's');
    }));
  }
  setDelays();

  const settle = new IntersectionObserver((list) => {
    list.forEach((e) => {
      if (!e.isIntersecting) return;
      const c = e.target;
      const d = parseFloat(c.style.getPropertyValue('--delay')) || 0;
      setTimeout(() => c.classList.add('settled'), still ? 0 : 1200 + d * 1000);
      settle.unobserve(c);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
  cards.forEach((c) => settle.observe(c));

  if (finePointer && !still) cards.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      if (!c.classList.contains('settled')) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `translateY(-6px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });

  // ---------- Floating labels drift at different speeds as you scroll ----------
  const more = $('#more');
  const floaters = $$('.more-float img');
  if (!still && more) {
    let ticking = false;
    const drift = () => {
      ticking = false;
      const top = more.getBoundingClientRect().top;
      if (top > innerHeight || top < -more.offsetHeight) return;
      floaters.forEach((img) => { img.style.translate = `0 ${(-top * (+img.dataset.speed || 0.1)).toFixed(1)}px`; });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
    drift();
  }

  // ---------- Live search card: types a query, the matching row lights up ----------
  const sq = $('#sq');
  const rows = $$('.viz-search .srow');
  const queries = [['Shell', 'shell'], ['Mike', 'mike'], ['Groceries', 'groceries']];
  if (sq) {
    if (still) { sq.textContent = 'Mike'; rows.forEach((r) => r.classList.toggle(r.dataset.k.includes('mike') ? 'hit' : 'dim', true)); }
    else {
      let visible = false;
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(sq.closest('.gcard'));
      (async () => {
        for (let n = 0; ; n++) {
          while (!visible) await wait(400);
          const [q, key] = queries[n % queries.length];
          for (const ch of q) { sq.textContent += ch; await wait(90 + Math.random() * 70); }
          rows.forEach((r) => {
            const hit = r.dataset.k.includes(key);
            r.classList.toggle('hit', hit);
            r.classList.toggle('dim', !hit);
          });
          await wait(1900);
          rows.forEach((r) => r.classList.remove('hit', 'dim'));
          while (sq.textContent) { sq.textContent = sq.textContent.slice(0, -1); await wait(35); }
          await wait(500);
        }
      })();
    }
  }

  // ---------- Closing card: labels follow the mouse a little ----------
  const cta = $('.cta');
  if (cta && finePointer && !still) {
    const icons = $$('.cta-float img', cta);
    cta.addEventListener('pointermove', (e) => {
      const r = cta.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      icons.forEach((img) => {
        const z = parseFloat(getComputedStyle(img).getPropertyValue('--z')) || 1;
        img.style.translate = `${(x * 40 * z).toFixed(1)}px ${(y * 30 * z).toFixed(1)}px`;
      });
    });
    cta.addEventListener('pointerleave', () => icons.forEach((img) => { img.style.translate = ''; }));
  }

  // ---------- FAQ: staggered entrance and smooth open / close ----------
  const faqs = $$('#faq details');
  faqs.forEach((d, i) => { d.classList.add('fq'); d.style.setProperty('--delay', (i * 0.06).toFixed(2) + 's'); });
  if (still) faqs.forEach((d) => d.classList.add('in'));
  else {
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.1 });
    faqs.forEach((d) => io.observe(d));

    faqs.forEach((d) => {
      const summary = $('summary', d);
      let anim = null;
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        if (anim) anim.cancel();
        const opts = { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' };
        const start = d.offsetHeight;
        if (d.open) {
          const end = summary.offsetHeight + (d.offsetHeight - d.clientHeight);
          anim = d.animate({ height: [start + 'px', end + 'px'] }, opts);
          d.classList.add('closing');
          anim.onfinish = () => { d.open = false; d.classList.remove('closing'); anim = null; };
        } else {
          d.open = true;
          const end = d.offsetHeight;
          anim = d.animate({ height: [start + 'px', end + 'px'] }, opts);
          const p = $('p', d);
          if (p) p.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 500, delay: 80, easing: 'ease-out', fill: 'backwards' });
          anim.onfinish = () => { anim = null; };
        }
      });
    });
  }
})();
