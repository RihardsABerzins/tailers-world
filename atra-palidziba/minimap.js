// Karte: gaišs pilsētas plāns (ielas, mājas, parki, dīķi) ar noapaļotām līnijām; naktī tumšs. Mazā seko mašīnai, lielā rāda visu pilsētu.
// Ielādē pirms game.js; pilsētas dati (N, G, blocks, jams, M, amb …) tiek lasīti tikai zīmējot.
'use strict';
window.KMap = (() => {
  const K = .3, PAD = 170, cache = {}; // pamatkartes mērogs (pikseļi uz pasaules vienību) un mala ap pilsētu
  const C = { d: { land: '#dfe6f2', edge: '#c3cde0', road: '#ffffff', house: '#c2cce0', park: '#a9dd86', tree: '#86c765', water: '#8fcdf5', lot: '#cfd8e8', jam: '#ff5a5f' },
    n: { land: '#1d2645', edge: '#141b34', road: '#4a588a', house: '#303c66', park: '#28563f', tree: '#347050', water: '#2b5c91', lot: '#27325a', jam: '#ff5a5f' } };
  const X = v => (v + PAD) * K;
  function base(k) {
    if (cache[k]) return cache[k]; const P = C[k], c = document.createElement('canvas'); c.width = c.height = Math.ceil((S + PAD * 2) * K); const g = c.getContext('2d');
    g.fillStyle = P.land; g.fillRect(0, 0, c.width, c.height); g.setTransform(K, 0, 0, K, PAD * K, PAD * K); g.lineCap = 'round';
    [[158, P.edge], [138, P.road]].forEach(([w, col]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < N; i++) { g.moveTo(0, i * G); g.lineTo(S, i * G); g.moveTo(i * G, 0); g.lineTo(i * G, S); } g.stroke(); });
    const rr = (x0, y0, x1, y1, r) => { g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.fill(); };
    blocks.forEach(b => {
      if (b.kind === 'park') { g.fillStyle = P.park; rr(b.x0 - 6, b.y0 - 6, b.x1 + 6, b.y1 + 6, 46); b.items.forEach(i => { if (i.t === 'pond') { g.fillStyle = P.water; g.beginPath(); g.arc(i.x, i.y, i.r * 1.3, 0, 7); g.fill(); } }); g.fillStyle = P.tree; b.trees.forEach((t, n) => { if (n % 2) return; g.beginPath(); g.arc(t.x, t.y, 17, 0, 7); g.fill(); }); return; }
      if (b.kind === 'parking' || b.kind === 'plaza') { g.fillStyle = P.lot; rr(b.x0 + 20, b.y0 + 20, b.x1 - 20, b.y1 - 20, 36); return; }
      b.greens.forEach(([x0, y0, x1, y1]) => { g.fillStyle = P.park; rr(x0, y0, x1, y1, 22); });
      b.items.forEach(i => { if (i.t !== 'bld') return; g.fillStyle = P.house; rr(i.x0, i.y0, i.x1, i.y1, 20); }); });
    g.strokeStyle = P.jam; g.lineWidth = 46; g.beginPath(); jams.forEach(k_ => { const h = k_[0] === 'h', i = +k_.slice(1, k_.indexOf('_')) * G, s = +k_.slice(k_.indexOf('_') + 1) * G, a = s + 120, e = s + G - 120; if (h) { g.moveTo(a, i); g.lineTo(e, i); } else { g.moveTo(i, a); g.lineTo(i, e); } }); g.stroke();
    return cache[k] = c;
  }
  function draw(t) {
    const g = mctx, MW = mini.width, big = mini.classList.contains('big'), B = base(isNight() ? 'n' : 'd'), u = big ? MW / 380 : MW / 116; // u – viens ekrāna pikselis
    const z = big ? MW / B.width : u * .245, cx = big ? 0 : MW / 2 - X(amb.x) * z, cy = big ? 0 : MW / 2 - X(amb.y) * z, px = v => X(v) * z + cx, py = v => X(v) * z + cy;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = C[isNight() ? 'n' : 'd'].land; g.fillRect(0, 0, MW, MW); g.drawImage(B, cx, cy, B.width * z, B.height * z);
    if (M.route && (M.state === 'toPatient' || M.state === 'toHospital')) { g.lineJoin = g.lineCap = 'round'; [[8, '#ffffff'], [5.5, '#ffab00']].forEach(([w, c]) => { g.strokeStyle = c; g.lineWidth = w * u * (big ? .8 : 1); g.beginPath(); M.route.pts.forEach((p, n) => n ? g.lineTo(px(p.x), py(p.y)) : g.moveTo(px(p.x), py(p.y))); g.stroke(); }); }
    // apaļa zīme; ja vieta ārpus mazās kartes – paliek pie malas
    const pin = (x, y, r, col, ico, keep) => { let a = px(x), b = py(y); const m = (r + 5) * u; if (!big) { if (!keep && (a < -m || b < -m || a > MW + m || b > MW + m)) return; if (keep) { a = clamp(a, m, MW - m); b = clamp(b, m, MW - m); const q = 24 * u, k = MW - q, ex = a < q ? q : a > k ? k : a, ey = b < q ? q : b > k ? k : b, d = Math.hypot(a - ex, b - ey); if (d > q - m) { a = ex + (a - ex) * (q - m) / d; b = ey + (b - ey) * (q - m) / d; } } }
      g.save(); g.translate(a, b); g.scale(u, u); g.fillStyle = '#0b153040'; g.beginPath(); g.arc(0, 1.5, r + 2.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r + 2, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#fff'; ico(r); g.restore(); };
    const cross = r => { g.fillRect(-r * .18, -r * .58, r * .36, r * 1.16); g.fillRect(-r * .58, -r * .18, r * 1.16, r * .36); }, fuel = r => { g.beginPath(); g.moveTo(0, -r * .62); g.bezierCurveTo(r * .2, -r * .25, r * .45, 0, r * .45, r * .2); g.arc(0, r * .2, r * .45, 0, Math.PI); g.bezierCurveTo(-r * .45, 0, -r * .2, -r * .25, 0, -r * .62); g.fill(); }, bang = r => { g.beginPath(); g.roundRect(-r * .15, -r * .6, r * .3, r * .72, r * .15); g.fill(); g.beginPath(); g.arc(0, r * .43, r * .18, 0, 7); g.fill(); };
    const low = amb.fuel < 25; FUEL.forEach(f => pin((f.b.x0 + f.b.x1) / 2, (f.b.y0 + f.b.y1) / 2, (big ? 7.5 : 8) + (low ? Math.sin(t * 6) * 1.5 : 0), low ? '#ff9f1a' : '#22b66c', fuel));
    pin((hospBlock.x0 + hospBlock.x1) / 2, (hospBlock.y0 + hospBlock.y1) / 2, big ? 9 : 9.5, '#ff4d5e', cross, M.state === 'toHospital');
    if (M.state === 'toPatient' || M.state === 'call') pin(M.px, M.py, 9 + Math.sin(t * 5), '#ff2d44', bang, true);
    // spēlētājs – zila bulta ar baltu malu
    g.save(); g.translate(px(amb.x), py(amb.y)); g.scale(u * (big ? .9 : 1.05), u * (big ? .9 : 1.05)); g.rotate(amb.a); g.lineJoin = 'round'; g.beginPath(); g.moveTo(11, 0); g.lineTo(-8, -8.5); g.lineTo(-4, 0); g.lineTo(-8, 8.5); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1f8bff'; g.fill(); g.restore();
    return true;
  }
  return { on: () => true, draw };
})();
