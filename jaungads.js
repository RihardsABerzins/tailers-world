// jaungads.js – Jaunā 2027. gada sveiciens sākumlapā: salūts uzzīmē „2027”, tad parādās novēlējums.
// Rādās katrā atvēršanā līdz 2027. gada 10. janvārim (svētdienai) ieskaitot; pēc tam pats izslēdzas, un failu var dzēst.
// Pirmais pieskāriens animācijas laikā to pabeidz, nākamais aizver.
(() => {
  if (Date.now() >= new Date(2027, 0, 11).getTime()) return;
  let en = false; try { en = (localStorage.getItem('twLang') || window.TW_LANG) === 'en'; } catch (e) {}
  const TX = en ? ['Happy New Year!', 'May this year bring lots of time for games, friends and parties 🥳', 'Tap to close'] : ['Laimīgu Jauno gadu!', 'Lai šogad daudz laika spēlēm, draugiem un ballītēm 🥳', 'Pieskaries, lai aizvērtu'];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, COL = [[255, 90, 138], [255, 201, 51], [64, 170, 255], [60, 224, 130]], ALL = [...COL, [190, 120, 255], [255, 255, 255]];
  const st = document.createElement('style'); st.textContent = `
  #jg{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(120% 90% at 50% 30%,#131c44f2,#050816fa 70%);cursor:pointer;overflow:hidden;animation:jgIn .5s both;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;font-family:var(--fun,system-ui,sans-serif);color:#fff;text-align:center;border:0}
  #jg canvas{position:absolute;inset:0;width:100%;height:100%}
  #jg .jt{position:absolute;left:0;right:0;padding:0 max(20px,env(safe-area-inset-right)) 0 max(20px,env(safe-area-inset-left))}
  #jg h2{margin:0;font-size:clamp(26px,7.6vmin,54px);font-weight:900;line-height:1.1;color:#ffd34d;text-shadow:0 3px 0 #7a4a00,0 0 26px #ffb92e88;opacity:0;animation:jgPop .6s 1.75s cubic-bezier(.2,1.6,.4,1) forwards}
  #jg p{margin:12px auto 0;max-width:17em;font-size:clamp(20px,5.4vmin,36px);font-weight:800;line-height:1.28;text-shadow:0 2px 10px #000a}
  #jg p span{display:inline-block;opacity:0;animation:jgPop .45s cubic-bezier(.2,1.6,.4,1) forwards}
  #jg .jc{position:absolute;left:0;right:0;bottom:calc(20px + env(safe-area-inset-bottom));font-size:17px;font-weight:800;color:#dfe6ff;opacity:0;pointer-events:none}
  #jg .jc b{display:inline-block;padding:11px 22px;border-radius:24px;background:#ffffff1f}
  #jg.ok .jc{animation:jgUp .4s forwards}#jg.ok .jc b{animation:jgBeat 1.5s .4s ease-in-out infinite}
  #jg.fast h2,#jg.fast p span{animation:none;opacity:1}
  #jg.bye{opacity:0;transition:opacity .35s}
  @keyframes jgIn{from{opacity:0}}@keyframes jgPop{from{opacity:0;transform:scale(.3) translateY(18px)}to{opacity:1;transform:none}}@keyframes jgUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes jgBeat{50%{transform:scale(1.06)}}
  @media (orientation:landscape) and (max-height:520px){#jg p{max-width:none;margin-top:6px}#jg .jc{bottom:calc(8px + env(safe-area-inset-bottom));font-size:14px}#jg .jc b{padding:7px 18px}}`;
  const o = document.createElement('div'); o.id = 'jg'; o.tabIndex = 0; o.setAttribute('data-notr', ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', `${TX[0]} 2027. ${TX[1]}`);
  o.innerHTML = `<canvas aria-hidden="true"></canvas><div class="jt"><h2>${TX[0]}</h2><p>${TX[1].split(' ').map((w, i) => `<span style="animation-delay:${(2.25 + i * .15).toFixed(2)}s">${w}</span>`).join(' ')}</p></div><div class="jc"><b>${TX[2]}</b></div>`;
  document.head.appendChild(st); document.body.appendChild(o); const ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; try { o.focus({ preventScroll: true }); } catch (e) {}

  const cv = o.querySelector('canvas'), g = cv.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a); let W = 0, H = 0, D = [], fs = 0, cy = 0, T = 0, last = 0, next = 2.4, run = true, ok = false;
  // spīdoša dzirksts katrā krāsā, uzzīmēta vienreiz
  const SP = ALL.map(c => { const k = document.createElement('canvas'); k.width = k.height = 32; const q = k.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16), s = a => `rgba(${c},${a})`; r.addColorStop(0, '#fff'); r.addColorStop(.18, s(1)); r.addColorStop(.45, s(.32)); r.addColorStop(1, s(0)); q.fillStyle = r; q.fillRect(0, 0, 32, 32); return k; });
  const R = [], P = [], dot = (c, x, y, r, a) => { g.globalAlpha = a; g.drawImage(SP[c], x - r, y - r, r * 2, r * 2); };
  function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); const wide = W > H && H < 520; fs = Math.min(W * .385, H * (wide ? .46 : .3), 270); cy = wide ? H * .27 : H * .34; o.querySelector('.jt').style.top = cy + fs * (wide ? .46 : .56) + 'px';
    // cipari: teksta punkti, pa kuriem nostājas dzirkstis
    const k = document.createElement('canvas'), w = Math.ceil(fs * .68), h = Math.ceil(fs * 1.1); k.width = w; k.height = h; const q = k.getContext('2d', { willReadFrequently: true }), stp = Math.max(4, fs / 21); q.font = `900 ${fs}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
    const old = D; D = [...'2027'].map((c, i) => { q.clearRect(0, 0, w, h); q.fillText(c, w / 2, h / 2); const px = q.getImageData(0, 0, w, h).data, L = [], x0 = W / 2 + (i - 1.5) * fs * .6; let n = 0; for (let y = stp / 2; y < h; y += stp) { n++; for (let x = (n % 2 ? .25 : .75) * stp; x < w; x += stp) if (px[((y | 0) * w + (x | 0)) * 4 + 3] > 120) L.push({ x: x0 + x - w / 2, y: cy + y - h / 2, p: rnd(0, 6.3), v: rnd(.55, 1), a: rnd(0, 6.3), d: rnd(.3, 1.15) * fs }); } return { x: x0, L, at: .75 + i * .22, hit: old[i] ? old[i].hit : 0, c: i }; }); }
  const boom = (x, y, c, n, s) => { for (let i = 0; i < n && P.length < 420; i++) { const a = rnd(0, 6.3), v = s * Math.sqrt(Math.random()); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.7, 1.5), T: 1.5, c: Math.random() < .2 ? 5 : c, r: rnd(3.5, 7.5) }); } };
  const ease = k => 1 - Math.pow(1 - k, 3);
  function draw(now) { if (!run) return; requestAnimationFrame(draw); const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; T += dt; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (const d of D) { const k = T - d.at; if (k < 0) { const q = 1 + k / .75; if (q > 0) { const y = H + 10 - (H + 10 - cy) * ease(q); for (let i = 0; i < 9; i++) dot(i ? d.c : 5, d.x + Math.sin(T * 30 + i) * 1.5, y + i * 9 * (1.1 - q), 9 - i * .8, 1 - i / 10); } continue; }
      if (!d.hit) { d.hit = 1; boom(d.x, cy, d.c, 34, fs * 1.9); } if (k < .22) dot(5, d.x, cy, fs * (.5 + k * 3), 1 - k / .22);
      for (const p of d.L) { const q = Math.min(1, k / (1.05 * p.v)), e = ease(q), b = Math.sin(q * Math.PI) * .55, x = d.x + (p.x - d.x) * e + Math.cos(p.a) * p.d * b, y = cy + (p.y - cy) * e + Math.sin(p.a) * p.d * b, tw = .72 + Math.sin(T * 4 + p.p) * .28; dot(d.c, x, y, fs * .044 * (.8 + tw * .35), tw); } }
    // salūts fonā
    if (T > next) { next = T + rnd(.35, .8); R.push({ x: rnd(W * .08, W * .92), y: H + 8, e: rnd(H * .07, H * .6), c: Math.random() * 5 | 0, v: rnd(.75, 1.05) * H }); }
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.y -= r.v * dt; r.v *= 1 - .5 * dt; for (let j = 0; j < 6; j++) dot(r.c, r.x, r.y + j * 7, 5 - j * .6, .7 - j * .11); if (r.y < r.e) { R.splice(i, 1); boom(r.x, r.y, r.c, 44, Math.min(W, H) * .5); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if ((p.t -= dt) <= 0) { P.splice(i, 1); continue; } p.vx *= 1 - 1.7 * dt; p.vy = p.vy * (1 - 1.7 * dt) + 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt; dot(p.c, p.x, p.y, p.r * (.5 + p.t / p.T), Math.min(1, p.t * 1.8)); } }
  const done = () => { if (ok) return; ok = true; o.classList.add('ok'); };
  const close = () => { if (!run || o.classList.contains('bye')) return; o.classList.add('bye'); document.documentElement.style.overflow = ov; removeEventListener('resize', size); setTimeout(() => { run = false; o.remove(); st.remove(); }, 380); };
  const tap = e => { e.preventDefault(); e.stopPropagation(); if (ok) { close(); return; } o.classList.add('fast'); T = Math.max(T, 3); for (const d of D) d.hit = 1; done(); };
  o.addEventListener('click', tap); o.addEventListener('keydown', e => { if (['Enter', ' ', 'Escape'].includes(e.key)) tap(e); });
  addEventListener('resize', size); size(); if (calm) { T = 9; next = 1e9; for (const d of D) d.hit = 1; o.classList.add('fast'); done(); } else setTimeout(done, 4300); requestAnimationFrame(draw);
})();
