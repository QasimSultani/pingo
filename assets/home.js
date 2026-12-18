// Pingo home page motion. No libraries, no network, no tracking.
// Each drawn phone plays its little story only while it is on screen; people who ask for less motion get still screens.
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const usd = (n, sign = '') => sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  /** Counts a number shown in `el` from `from` to `to`. */
  function count(el, from, to, ms, show) {
    if (!el) return;
    if (still) { el.textContent = show(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      el.textContent = show(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const flash = (el, cls) => { if (!still) replay(el, cls); };

  /** Runs `story` in a loop while `el` is on screen. The story checks `alive()` between steps. */
  function whileSeen(el, story) {
    if (!el) return;
    let on = false, running = false;
    const go = async () => {
      if (running) return;
      running = true;
      while (on) { try { await story(() => on); } catch (e) { break; } }
      running = false;
    };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !still) go(); }, { threshold: 0.35 }).observe(el);
  }

  /** Gold coins and a "+$" that float up from `host`. */
  function burst(host, text, good, at = { right: '18px', top: '40px' }) {
    const b = document.createElement('div');
    b.className = 'burst';
    b.textContent = text;
    b.style.color = good ? '#86EFAC' : '#FF9A8F';
    Object.assign(b.style, at);
    host.appendChild(b);
    setTimeout(() => b.remove(), 1700);
    if (good) for (let i = 0; i < 10; i++) {
      const c = document.createElement('i');
      c.className = 'coin';
      c.style.left = '50%'; c.style.top = '55%';
      c.style.setProperty('--dx', (Math.cos(i / 10 * 6.28) * 80).toFixed(0) + 'px');
      c.style.setProperty('--dy', (Math.sin(i / 10 * 6.28) * 50 - 20).toFixed(0) + 'px');
      host.appendChild(c);
      setTimeout(() => c.remove(), 1200);
    }
  }

  // ---------- Scroll progress bar ----------
  const bar = $('#progress');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      journeyTick();
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // ---------- Reveal on scroll + count-ups + bars ----------
  const seen = new IntersectionObserver((list) => {
    for (const e of list) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      el.classList.add('in');
      $$('[data-count]', el).concat(el.matches('[data-count]') ? [el] : []).forEach((c) => {
        const to = parseFloat(c.dataset.count), dec = +(c.dataset.dec || 0);
        count(c, 0, to, 1400, (v) => (c.dataset.pre || '') + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (c.dataset.suf || ''));
      });
      $$('[data-w]', el).forEach((b) => { b.style.width = b.dataset.w + '%'; });
      $$('[data-h]', el).filter((b) => !b.closest('#jPhone')).forEach((b) => { b.style.height = b.dataset.h + '%'; });
      seen.unobserve(el);
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
  $$('.rv, .stat, .phone').forEach((el) => seen.observe(el));
  if (still) $$('.rv').forEach((el) => el.classList.add('in'));

  // ---------- 3D tilt with a light glare (mouse only) ----------
  if (finePointer && !still) $$('.phone.tilt').forEach((ph) => {
    const host = ph.parentElement;
    host.addEventListener('pointermove', (e) => {
      const r = ph.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      ph.classList.add('tilting');
      ph.style.transform = `rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg) translateZ(0)`;
      ph.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(0) + '%');
      ph.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(0) + '%');
    });
    host.addEventListener('pointerleave', () => { ph.classList.remove('tilting'); ph.style.transform = ''; });
  });

  // ---------- Spotlight on small cards ----------
  $$('.gcard').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  // ---------- Hero: bank alerts arrive, the balance moves ----------
  const H = { bal: 2486.40, inn: 4200, out: 1713.60 };
  const heroEvents = [
    { t: '$60.00 at Olive Garden', s: 'Visa •• 4821 · Who was this for?', amt: -60, tap: 0 },
    { t: 'Salary +$3,200.00', s: 'Money in · Chase ••7703', amt: 3200 },
    { t: '€25.00 at Spotify ≈ $27.03', s: 'Counted in USD at today\'s rate', amt: -27.03, tap: 0 },
    { t: 'Mike sent you $22.50', s: 'Matched: pizza night · cleared', amt: 22.5 },
    { t: '$45.20 at Shell', s: 'Fuel · Who was this for?', amt: -45.2, tap: 2 },
  ];
  const heroCard = $('#heroCard');
  whileSeen($('#heroPhone'), async (alive) => {
    for (const e of heroEvents) {
      if (!alive()) return;
      const acts = $$('#heroActs span');
      acts.forEach((a) => a.classList.remove('go'));
      $('#heroActs').style.display = e.tap === undefined ? 'none' : '';
      $('#heroNotifT').textContent = e.t; $('#heroNotifS').textContent = e.s;
      $('#heroNotif').classList.add('show');
      await wait(1300);
      if (e.tap !== undefined) { acts[e.tap].classList.add('go'); await wait(500); }
      $('#heroNotif').classList.remove('show');
      await wait(350);
      const b0 = H.bal; H.bal += e.amt;
      count($('#heroBal'), b0, H.bal, 1100, (v) => usd(v));
      if (e.amt > 0) { const i0 = H.inn; H.inn += e.amt; count($('#heroIn'), i0, H.inn, 1100, (v) => usd(v)); flash($('#heroBal'), 'flash-in'); }
      else { const o0 = H.out; H.out -= e.amt; count($('#heroOut'), o0, H.out, 1100, (v) => usd(v)); flash($('#heroBal'), 'flash-out'); }
      burst(heroCard, usd(e.amt, e.amt > 0 ? '+' : '−'), e.amt > 0);
      await wait(2300);
    }
    const b0 = H.bal, i0 = H.inn, o0 = H.out;
    Object.assign(H, { bal: 2486.40, inn: 4200, out: 1713.60 });
    count($('#heroBal'), b0, H.bal, 900, (v) => usd(v));
    count($('#heroIn'), i0, H.inn, 900, (v) => usd(v));
    count($('#heroOut'), o0, H.out, 900, (v) => usd(v));
    await wait(1600);
  });

  // ---------- Journey: the phone follows the step you are reading ----------
  const steps = $$('.jstep'), screens = $$('.jscr');
  const jTab = $('#jTabbar'), jBub = $('#jBub');
  let cur = -1, run = 0;
  function journeyTick() {
    if (!steps.length) return;
    const mobile = innerWidth <= 980;
    const line = mobile ? 600 : innerHeight * 0.55;
    let k = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) k = i; });
    const col = $('.steps-col').getBoundingClientRect();
    const rail = $('#rail');
    if (rail) rail.style.height = Math.max(0, Math.min(100, (line - col.top) / col.height * 100)) + '%';
    if (k !== cur) show(k);
  }
  function show(k) {
    const prev = cur;
    cur = k;
    steps.forEach((s, i) => { s.classList.toggle('on', i === k); s.classList.toggle('done', i < k); });
    screens.forEach((s, i) => { s.classList.toggle('on', i === k); s.classList.toggle('past', i < k); });
    $('#jcount').textContent = `Step ${k + 1} of ${steps.length}`;
    jTab.classList.toggle('hide', k < 6);
    const tab = k === 7 ? 1 : 0;
    jBub.style.setProperty('--i', tab);
    $$('.ico', jBub).forEach((ic) => ic.classList.toggle('on', +ic.dataset.t === tab));
    [...jTab.children].forEach((c, i) => c.classList.toggle('on', i === tab));
    if (prev !== k) story(k, ++run);
  }
  const live = (id) => () => id === run;
  async function story(k, id) {
    const ok = live(id);
    const settle = still ? 0 : 1;
    if (k === 1) {
      const cs = $$('#jCountries .country');
      cs.forEach((c) => c.classList.remove('pick')); $('#jCountrySave').classList.add('off');
      await wait(500 * settle); if (!ok()) return;
      cs[0].classList.add('pick');
      await wait(450 * settle); if (!ok()) return;
      cs[0].classList.remove('pick'); cs[2].classList.add('pick');
      $('#jCountrySave').classList.remove('off');
    }
    if (k === 2) {
      const sw = $('#jSwitch'), rows = $$('.jscr[data-s="2"] .bankrow');
      sw.classList.remove('on'); rows.forEach((r) => r.classList.remove('show'));
      await wait(600 * settle); if (!ok()) return;
      sw.classList.add('on');
      for (const r of rows) { await wait(320 * settle); if (!ok()) return; r.classList.add('show'); }
    }
    if (k === 3) {
      const n = $('#jNotif'), acts = $$('#jActs span');
      n.classList.remove('show'); acts.forEach((a) => a.classList.remove('go'));
      if (!still) { replay($('#jCard'), 'go'); await wait(800); if (!ok()) return; replay($('#jWave'), 'go'); await wait(700); }
      if (!ok()) return;
      n.classList.add('show');
      await wait(1300 * settle); if (!ok()) return;
      acts[2].classList.add('go');
    }
    if (k === 4) {
      const ch = $$('#jChoices span');
      ch.forEach((c) => c.classList.remove('pick'));
      $('#jSplit').classList.remove('show'); $('#jSaved').classList.remove('show');
      await wait(700 * settle); if (!ok()) return;
      const o = ch[2], tap = $('#jTap');
      tap.style.left = (o.offsetLeft + o.offsetWidth / 2 - 18) + 'px';
      tap.style.top = (o.offsetTop + o.offsetHeight / 2 - 18) + 'px';
      replay(tap, 'go');
      o.classList.add('pick');
      $('#jSplit').classList.add('show');
      await wait(1300 * settle); if (!ok()) return;
      replay($('#jSave'), 'press');
      setTimeout(() => $('#jSave').classList.remove('press'), 250);
      $('#jSaved').classList.add('show');
    }
    if (k === 5) {
      const b = $$('#jChat .msg'), ty = $('#jTyping');
      b.forEach((x) => x.classList.remove('show')); ty.classList.remove('show');
      await wait(300 * settle); if (!ok()) return;
      b[0].classList.add('show');
      await wait(900 * settle); if (!ok()) return;
      ty.classList.add('show');
      await wait(1100 * settle); if (!ok()) return;
      ty.classList.remove('show'); b[1].classList.add('show');
      await wait(800 * settle); if (!ok()) return;
      b[2].classList.add('show');
    }
    if (k === 6) {
      const pl = $('#jMikePl');
      $('#jPaid').classList.remove('show');
      pl.className = 'pl pl-out'; pl.textContent = 'Owes';
      $('#jMikeSub').textContent = 'Owes $42.10 · Whole Foods';
      $('#jBal').textContent = '$2,402.20'; $('#jIn').textContent = '$4,200.00'; $('#jOwe').textContent = '$72.10';
      await wait(800 * settle); if (!ok()) return;
      $('#jPaid').classList.add('show');
      await wait(900 * settle); if (!ok()) return;
      count($('#jBal'), 2402.20, 2444.30, 1100, (v) => usd(v));
      count($('#jIn'), 4200, 4242.10, 1100, (v) => usd(v));
      count($('#jOwe'), 72.10, 30, 1100, (v) => usd(v));
      flash($('#jBal'), 'flash-in');
      if (!still) burst($('#jCard7'), '+$42.10', true);
      pl.className = 'pl pl-in'; pl.textContent = 'Paid';
      $('#jMikeSub').textContent = 'Paid you back · cleared';
      await wait(1800 * settle); if (!ok()) return;
      $('#jPaid').classList.remove('show');
    }
    if (k === 7) {
      const ring = $('#jRing'), bars = $$('#jBars [data-h]');
      ring.style.strokeDashoffset = '176'; bars.forEach((b) => { b.style.height = '0'; });
      await wait(250 * settle); if (!ok()) return;
      ring.style.strokeDashoffset = String(176 * (1 - 0.68));
      count($('#jPct'), 0, 68, 1400, (v) => Math.round(v) + '%');
      bars.forEach((b) => { b.style.height = b.dataset.h + '%'; });
    }
  }
  journeyTick();

  // ---------- Live ledger ----------
  const pool = [
    { l: 'food', n: 'Chipotle', s: 'Food · Me', a: -14.85 },
    { l: 'salary', n: 'Freelance invoice', s: 'Money in', a: 650 },
    { l: 'groceries', n: 'Trader Joe\'s', s: 'Groceries · Me + Sara', a: -62.10 },
    { l: 'transport', n: 'Uber', s: 'Transport · Me', a: -18.40 },
    { l: 'payback', n: 'Sara paid you back', s: 'Clears dinner at Nobu', a: 30 },
    { l: 'entertainment', n: 'Spotify (€10.99)', s: 'Converted at today\'s rate', a: -11.88 },
    { l: 'fuel', n: 'Shell', s: 'Fuel · Me', a: -45.20 },
    { l: 'shopping', n: 'Amazon', s: 'Shopping · Mike', a: -39.99 },
    { l: 'refund', n: 'Refund · Zara', s: 'Money in', a: 49.90 },
    { l: 'bills', n: 'Internet', s: 'Bill paid · ticked off', a: -60 },
  ];
  const ledger = $('#ledger');
  let L = 2486.40, li = 0;
  function rowFor(p) {
    const d = document.createElement('div');
    d.className = 'lrow new';
    d.innerHTML = `<span class="lab c-${p.l}"><img src="assets/labels/${p.l}.svg" alt=""></span><div class="grow"><b></b><div class="sub"></div></div><span class="amt ${p.a > 0 ? 'in-t' : 'out-t'}"></span>`;
    d.querySelector('b').textContent = p.n;
    d.querySelector('.sub').textContent = p.s;
    d.querySelector('.amt').textContent = usd(p.a, p.a > 0 ? '+' : '−');
    return d;
  }
  if (ledger) {
    for (let k = 0; k < 4; k++) { const r = rowFor(pool[k]); r.classList.remove('new'); ledger.appendChild(r); }
    li = 4;
    whileSeen(ledger, async (alive) => {
      await wait(1400);
      if (!alive()) return;
      const p = pool[li++ % pool.length];
      ledger.prepend(rowFor(p));
      while (ledger.children.length > 4) ledger.lastElementChild.remove();
      const from = L; L += p.a;
      const bal = $('#liveBal');
      count(bal, from, L, 1000, (v) => usd(v));
      bal.style.color = p.a > 0 ? 'var(--in)' : 'var(--out)';
      setTimeout(() => { bal.style.color = ''; }, 900);
      await wait(1400);
    });
  }

  // ---------- Records: new rows slide in ----------
  const recPool = [
    { l: 'groceries', n: 'Whole Foods', s: 'Groceries · now', a: -84.20, who: 'ME', p: ['', 'Me'] },
    { l: 'payback', n: 'Mike paid you back', s: 'Money in · now', a: 22.50, p: ['pl-in', 'In'] },
    { l: 'entertainment', n: 'Spotify', s: '€25.00 · now', a: -27.03, who: 'ME', p: ['', 'Me'] },
    { l: 'food', n: 'Sushi with Sara', s: 'Food · now', a: -64.00, who: 'SA', p: ['c-food', 'Me + Sara'] },
  ];
  const R = { out: 1713.60, inn: 4200, day: -12.40 };
  whileSeen($('#recPhone'), async (alive) => {
    const list = $('#recList');
    for (const p of recPool) {
      await wait(1800);
      if (!alive()) return;
      const d = document.createElement('div');
      d.className = 'item new';
      d.innerHTML = `<span class="lab c-${p.l}"><img src="assets/labels/${p.l}.svg" alt="">${p.who ? `<b class="who${p.who === 'ME' ? '' : ' f'}">${p.who}</b>` : ''}</span><div class="grow"><div class="ttl"></div><div class="sub"></div></div><div class="rt"><span class="amt ${p.a > 0 ? 'in-t' : 'out-t'}"></span><span class="pl ${p.p[0]}">${p.p[1]}</span></div>`;
      d.querySelector('.ttl').textContent = p.n;
      d.querySelector('.sub').textContent = p.s;
      d.querySelector('.amt').textContent = usd(p.a, p.a > 0 ? '+' : '−');
      list.prepend(d);
      while (list.children.length > 4) list.lastElementChild.remove();
      const o0 = R.out, i0 = R.inn, d0 = R.day;
      if (p.a < 0) R.out -= p.a; else R.inn += p.a;
      R.day += p.a;
      count($('#recOut'), o0, R.out, 900, (v) => usd(v));
      count($('#recIn'), i0, R.inn, 900, (v) => usd(v));
      count($('#recLeft'), i0 - o0, R.inn - R.out, 900, (v) => usd(v));
      count($('#recDay'), d0, R.day, 900, (v) => usd(v, v < 0 ? '−' : '+'));
      $('#recDay').className = R.day < 0 ? 'out-t' : 'in-t';
    }
    await wait(2600);
  });

  // ---------- Split: friends pay back one by one ----------
  whileSeen($('#splitPhone'), async (alive) => {
    const rows = $$('#splitList [data-p]');
    const set = (paid) => {
      rows.forEach((r, i) => {
        const pl = r.querySelector('.pl'), ok = i < paid;
        pl.className = 'pl ' + (ok ? 'pl-in' : 'pl-out');
        pl.textContent = ok ? 'Paid' : 'Owes';
        r.querySelector('.sub').textContent = ok ? 'Paid you back' : 'Owes you';
      });
      $('#splitBar').style.width = (paid / 3 * 100) + '%';
      $('#splitPaid').textContent = `${usd(paid * 30)} of $90.00`;
    };
    set(1);
    for (let p = 2; p <= 3; p++) {
      await wait(2000);
      if (!alive()) return;
      set(p);
      replay(rows[p - 1], 'new');
    }
    await wait(2600);
  });

  // ---------- Currency: other money, counted in dollars ----------
  const fx = [
    { pic: 'entertainment', n: 'Spotify', s: 'Subscription · Visa •• 4821', o: '−€25.00', h: -27.03, r: '1 € = $1.08 · today\'s rate' },
    { pic: 'travel', n: 'Hotel in London', s: 'Travel · Visa •• 4821', o: '−£40.00', h: -50.63, r: '1 £ = $1.27 · today\'s rate' },
    { pic: 'shopping', n: 'Daraz order', s: 'Shopping · paid in rupees', o: '−Rs 2,500', h: -9.02, r: '$1 = Rs 277.26 · today\'s rate' },
    { pic: 'gifts', n: 'Gift in Dubai', s: 'Gifts · Mastercard •• 1190', o: '−AED 120.00', h: -32.68, r: '1 AED = $0.27 · today\'s rate' },
  ];
  let left = 2486.40;
  whileSeen($('#fxPhone'), async (alive) => {
    for (const f of fx) {
      if (!alive()) return;
      const flips = ['#fxOrig', '#fxHome', '#fxRate'].map((s) => $(s));
      flips.forEach((x) => x.classList.add('out'));
      await wait(320);
      $('#fxBand').className = `band c-${f.pic}`;
      $('#fxPic').src = `assets/labels/${f.pic}.svg`;
      $('#fxName').textContent = f.n; $('#fxSub').textContent = f.s;
      flips[0].textContent = f.o; flips[1].textContent = usd(f.h, '−'); flips[2].textContent = f.r;
      flips.forEach((x) => x.classList.remove('out'));
      const l0 = left; left = left + f.h < 1500 ? 2486.40 : left + f.h;
      count($('#fxLeft'), l0, left, 900, (v) => usd(v));
      flash($('#fxLeft'), 'flash-out');
      await wait(2600);
    }
  });

  // ---------- Cash spent: type, pick a label, save ----------
  const cashRuns = [{ v: '12.50', l: 3 }, { v: '4.75', l: 0 }, { v: '38', l: 6 }];
  whileSeen($('#cashPhone'), async (alive) => {
    const amt = $('#cashAmt'), tiles = $$('#cashGrid span'), save = $('#cashSave'), pic = $('#cashPic');
    for (const run of cashRuns) {
      amt.textContent = ''; save.classList.add('off');
      for (const ch of run.v) { await wait(260); if (!alive()) return; amt.textContent += ch; }
      save.classList.remove('off');
      await wait(600);
      const t = tiles[run.l];
      tiles.forEach((x) => x.classList.toggle('pick', x === t));
      $('#cashBox').className = `band c-${t.dataset.l}`;
      pic.src = `assets/labels/${t.dataset.l}.svg`;
      pic.style.transform = 'scale(1.3) rotate(-10deg)';
      setTimeout(() => { pic.style.transform = ''; }, 350);
      $('#cashName').textContent = t.dataset.n;
      await wait(1000);
      replay(save, 'press');
      setTimeout(() => save.classList.remove('press'), 250);
      $('#cashSaved').classList.add('show');
      await wait(1100);
      $('#cashSaved').classList.remove('show');
      await wait(300);
    }
  });
})();
