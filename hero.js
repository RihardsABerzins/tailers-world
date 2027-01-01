// hero.js – sākumlapas augšas aina: nakts pilsēta, spēļu plakātu rinda, kas lēnām slīd pa apli, un tēli priekšā.
// Slāņi: debesis (CSS) → kanva ar zvaigznēm → pilsēta (pasaule/hero-tals*.webp) → plakāti .dl (hero-deli.webp, 5×5 dēļi) → asi tēli (hero-teli*.webp, #worldImg).
// Līdz 10.01.2027. ieskaitot (FEST): salūts, cipari „2027” un svētku bildes; pēc tam tās pašas ainas bez cepurēm un eglītēm (-p). Ielādē index.html tieši aiz #worldImg.
(() => {
  const im = document.getElementById('worldImg'), hero = im.parentElement, now = new Date();
  const FEST = now < new Date(2027, 0, 11), PX = FEST ? '' : '-p';
  const st = document.createElement('style'); st.textContent = `
  .hero.nk{background:linear-gradient(#060a2b,#141a5a 34%,#3a2a86 58%,#8a3f8f 78%)}
  .hero.nk>img{object-position:50% 100%;animation:none}
  .hero.nk>canvas,.hero.nk>.bk,.hero.nk>.dl{position:absolute;inset:0;width:100%;height:100%;z-index:-3;pointer-events:none}
  .hero.nk>.bk{background:50% 100%/cover no-repeat}
  .hero.nk>.dl{overflow:hidden}.dl i{position:absolute;left:0;top:0;background:url(pasaule/hero-deli.webp?v=1) 0 0/500% 500% no-repeat;will-change:transform}
  .hero.nk .cloud,.hero.nk .fly{display:none}
  .hero.nk.nt .tag{display:none}
  .hero.nk::after{height:34%;z-index:-3}
  @media (orientation:landscape) and (max-height:520px){.hero.nk .heroIn>div:first-child{margin-top:-46px}}`;
  document.head.appendChild(st); hero.classList.add('nk');
  // plats ekrāns / stāvs telefons: [vārda beigas, platums, augstums, kur bildē sākas plakātu augša, plakāta augstums]
  const WIDE = ['', 1440, 900, .455, .2], TALL = ['-t', 800, 1360, .395, .15], N = 25, CELL = 440 / 278, TALLC = 372 / 278, SPEED = 20; // SPEED – px sekundē
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); hero.insertBefore(cv, im); const mk = c => { const e = document.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); hero.insertBefore(e, im); return e; }, bk = mk('bk'), dl = mk('dl');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, COL = [[255, 90, 138], [255, 201, 51], [64, 180, 255], [60, 224, 130], [190, 120, 255], [255, 255, 255]], rnd = (a, b) => a + Math.random() * (b - a);
  const SP = COL.map(c => { const k = document.createElement('canvas'); k.width = k.height = 32; const q = k.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16), s = a => `rgba(${c},${a})`; r.addColorStop(0, '#fff'); r.addColorStop(.18, s(1)); r.addColorStop(.45, s(.32)); r.addColorStop(1, s(0)); q.fillStyle = r; q.fillRect(0, 0, 32, 32); return k; });
  const dot = (c, x, y, r, a) => { g.globalAlpha = a; g.drawImage(SP[c], x - r, y - r, r * 2, r * 2); };
  let W = 0, H = 0, sky = null, D = [], R = [], P = [], F = [], T = 0, last = 0, ls = 0, next = .3, vis = true, raf = 0;
  const layer = f => { const k = document.createElement('canvas'), d = cv.width / W; k.width = cv.width; k.height = cv.height; const q = k.getContext('2d'); q.scale(d, d); f(q); return k; };
  function size() {
    const r = hero.getBoundingClientRect(); if (!r.width || !r.height) return; const w = Math.round(r.width), h = Math.round(r.height), S = w / h < .82 ? TALL : WIDE; const fs0 = `pasaule/hero-teli${PX}${S[0]}.webp?v=1`; if (im.getAttribute('src') !== fs0) { im.src = fs0; bk.style.backgroundImage = `url(pasaule/hero-tals${PX}${S[0]}.webp?v=1)`; }
    hero.classList.remove('nt'); const top = e => { const q = e && e.getBoundingClientRect(); return q && q.height ? q.bottom - r.top : 0; }, sc = Math.max(w / S[1], h / S[2]), by = h - S[2] * sc * (1 - S[3]), tt = hero.querySelector('.wt'), wt = tt.offsetTop + tt.offsetHeight + tt.offsetWidth * .022, tg = top(hero.querySelector('.tag'));
    // vieta cipariem: no virsraksta apakšas līdz plakātiem (apakšmala paslēpjas aiz tiem); ja šauri – bez apakšvirsraksta, ja pavisam šauri – „20” pa kreisi, „27” pa labi
    const fit = y => Math.min(w * .37, 300, (by - y - 6) / .61); let y0 = tg || wt, fs = fit(y0), two = 0; if (!FEST) fs = 92; else if (fs < Math.min(w * .3, 190)) { hero.classList.add('nt'); y0 = wt; fs = fit(y0); } if (fs < 92) { two = 1; hero.classList.remove('nt'); fs = Math.min(h * (h < 520 ? .28 : .34), w * .17); }
    strip(w, by, S[2] * sc * S[4]);
    const d = Math.min(1.5, devicePixelRatio || 1); W = w; H = h; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    const cy = two ? by - fs * .3 : by + fs * .13 - fs * .36, X = i => two ? w * (i < 2 ? .135 : .865) + (i % 2 - .5) * fs * .6 : w / 2 + (i - 1.5) * fs * .62, font = `900 ${fs}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`;
    sky = layer(q => { for (let i = 0; i < w * h / 5200; i++) { q.globalAlpha = rnd(.25, .9); q.fillStyle = Math.random() < .2 ? '#ffe9b0' : '#fff'; q.beginPath(); q.arc(rnd(0, w), rnd(0, by), rnd(.5, 1.5), 0, 7); q.fill(); } q.globalAlpha = 1; });
    if (!FEST) { D = []; D.by = by; if (calm || !vis) draw(0); return; }
    const num = layer(q => { q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; [...'2027'].forEach((c, i) => { const C = COL[i]; q.shadowColor = `rgb(${C})`; q.shadowBlur = fs * .28 * d; q.strokeStyle = `rgb(${C})`; q.lineWidth = fs * .085; q.strokeText(c, X(i), cy); q.shadowBlur = 0; q.fillStyle = `rgb(${C.map(v => v * .5 | 0)})`; q.fillText(c, X(i), cy); }); }); D.num = num;
    const k = document.createElement('canvas'), kw = Math.ceil(fs * .7), kh = Math.ceil(fs * 1.1); k.width = kw; k.height = kh; const q = k.getContext('2d', { willReadFrequently: true }), sp = Math.max(4, fs / 17); q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle';
    const L = []; [...'2027'].forEach((c, i) => { q.clearRect(0, 0, kw, kh); q.fillText(c, kw / 2, kh / 2); const px = q.getImageData(0, 0, kw, kh).data; let n = 0; for (let y = sp / 2; y < kh; y += sp) { n++; for (let x = (n % 2 ? .25 : .75) * sp; x < kw; x += sp) if (px[((y | 0) * kw + (x | 0)) * 4 + 3] > 128) L.push([X(i) + x - kw / 2, cy + y - kh / 2, i, rnd(0, 6.3), rnd(1.5, 4)]); } }); L.num = num; L.r = fs * .05; L.by = by; D = L; if (calm || !vis) draw(0);
  }
  // plakātu rinda: tikai tik dēļu, cik redzami; kurš aizslīd pa kreisi, atgriežas labajā pusē ar nākamo spēli
  let C = [], cw = 0, off = 0; const slide = dt => { off = (off + SPEED * dt) % (cw * N * C.length || 1); const f = Math.floor(off / cw); for (let j = 0; j < C.length; j++) { const n = f + j, e = C[n % C.length], k = n % N; if (e.k !== k) { e.k = k; e.style.backgroundPosition = `${k % 5 * 25}% ${(k / 5 | 0) * 25}%`; } e.style.transform = `translate3d(${(n * cw - off).toFixed(2)}px,0,0)`; } };
  const strip = (w, y, ph) => { const o = cw ? off / cw : .35, K = Math.ceil(w / (ph * CELL)) + 1; cw = ph * CELL; off = o * cw; if (K !== C.length) { dl.textContent = ''; C = Array.from({ length: K }, () => dl.appendChild(document.createElement('i'))); } for (const e of C) e.style.cssText = `width:${cw}px;height:${ph * TALLC}px;top:${y}px`, e.k = -1; slide(0); };
  const boom = (x, y, c, n, s) => { F.push([x, y, c, 1, s]); for (let i = 0; i < n && P.length < 300; i++) { const a = rnd(0, 6.3), v = s * (Math.random() < .55 ? rnd(.9, 1) : Math.sqrt(Math.random())); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.9, 1.7), c: Math.random() < .18 ? 5 : c, r: rnd(2.6, 5.5) }); } };
  function draw(dt) {
    T += dt; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); if (!sky) return; g.drawImage(sky, 0, 0, W, H); g.globalCompositeOperation = 'lighter';
    if (FEST && !calm && T > next) { next = T + rnd(.45, 1.1); R.push({ x: W * (Math.random() < .5 ? rnd(.04, .36) : rnd(.64, .96)), y: D.by + 10, e: rnd(H * .07, D.by * .72), c: Math.random() * 5 | 0, v: rnd(.55, .8) * H }); }
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.y -= r.v * dt; r.v *= 1 - .6 * dt; for (let j = 0; j < 6; j++) dot(r.c, r.x, r.y + j * 6, 4.5 - j * .5, .7 - j * .11); if (r.y < r.e || r.v < 60) { R.splice(i, 1); boom(r.x, r.y, r.c, 46, Math.min(W, H) * rnd(.2, .34)); } }
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if ((f[3] -= dt * 1.5) <= 0) { F.splice(i, 1); continue; } dot(f[2], f[0], f[1], f[4] * 2.1, f[3] * .32); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if ((p.t -= dt) <= 0) { P.splice(i, 1); continue; } p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 46 * dt; p.x += p.vx * dt; p.y += p.vy * dt; dot(p.c, p.x, p.y, p.r * (.45 + p.t / 1.7), Math.min(1, p.t * 1.6)); }
    if (D.num) { g.globalAlpha = .9 + Math.sin(T * 2) * .1; g.drawImage(D.num, 0, 0, W, H); } for (const p of D) { const k = Math.sin(T * p[4] + p[3]); dot(p[2], p[0], p[1], D.r * (1 + k * .35), .55 + k * .4); }
  }
  const loop = t => { raf = requestAnimationFrame(loop); if (document.getElementById('jg') && !document.querySelector('#jg.bye')) { last = ls = t; return; } slide(Math.min(.06, (t - ls) / 1000)); ls = t; if (t - last < 30) return; const dt = Math.min(.06, (t - last) / 1000); last = t; draw(dt); }; // kamēr atvērts sveiciens, fons gaida
  const go = () => { cancelAnimationFrame(raf); raf = 0; if (!calm && vis && !document.hidden) { last = ls = performance.now(); raf = requestAnimationFrame(loop); } };
  const start = () => { size(); draw(.01); new ResizeObserver(() => { const r = hero.getBoundingClientRect(); if (Math.round(r.width) !== W || Math.round(r.height) !== H) size(); }).observe(hero); new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; go(); }).observe(hero); document.addEventListener('visibilitychange', go); go(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (sky) size(); });
})();
