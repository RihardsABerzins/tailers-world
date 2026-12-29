// Lido – lidojuma likumi (bez grafikas; to pašu lieto spēle un _parbaude.js). x – uz priekšu, y – augšup, viss vienā plaknē.
const PL = (() => {
  const G = 24, V = 7.7, R = .42, DT = 1 / 120, TOP = 11.6, WN = 25, GAP0 = 9; // V – spārnu vēziena ātrums, WN – logi vienā posmā, GAP0 – pirmā loga vieta
  // vietas: logu malu forma pf = [puse platumā, no malas, līdz] (0 = loga mala)
  const W = [
    { t: 'Krītiņu pļava', i: '🖍', pf: [[.42, 0, .8], [.76, .75, 14]] }, { t: 'Saldumu ieleja', i: '🍬', pf: [[1, 0, .6], [.66, .5, 14]] },
    { t: 'Ledus aiza', i: '🧊', pf: [[.8, 0, 14]] }, { t: 'Zvaigžņu pilsēta', i: '🌌', pf: [[.95, 0, .36], [.58, .3, 14]] },
    { t: 'Jūras dzelme', i: '🐠', pf: [[.9, 0, .55], [.66, .5, 14]] }, { t: 'Karstais tuksnesis', i: '🌵', pf: [[.95, 0, .5], [.76, .45, 14]] },
    { t: 'Džungļi', i: '🌿', pf: [[.85, 0, .4], [.62, .35, 14]] }, { t: 'Vulkāns', i: '🌋', pf: [[.86, 0, 14]] },
    { t: 'Klucīšu pilsēta', i: '🧱', pf: [[.78, 0, 14]] }, { t: 'Mākoņu pils', i: '🏰', pf: [[.95, 0, .5], [.62, .45, 14]] } ];
  const RN = ['', 'saulriets', 'nakts', 'ziemeļblāzma'], KD = ['Logi stāv uz vietas.', 'Logi brauc augšā un lejā.', 'Logi te plašāki, te šaurāki.', 'Logi nāk pa pāriem.', 'Logi lēkā: augšā, lejā, augšā.', 'Logi brauc ātrāk.', 'Logi brauc un raujas šaurāki.', 'Logu pāri, un tie brauc.', 'Kāpnes: augšup un tad lejup.', 'Viss kopā!'];
  // putna redzamais veids (no sāniem, sagāžas līdzi): ķermenis, galva, knābis, aste, braucējs [uz priekšu, augšup, rādiuss] – mazākais pieskāriens = kritiens
  const BODY = [[0, 0, R], [.33, .22, .32], [.76, .16, .09], [-.62, .12, .12], [-.18, .4, .24], [-.18, .66, .24]];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, mix = (q, k) => q[0] + (q[1] - q[0]) * k, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // 999 logi = 40 posmi pa 25. Posms st: vieta w = st % 10, diennakts daļa rd = st / 10; grūtums p aug no 0 līdz 1 visā garumā
  const MAX = 999, SN = 40, stOf = n => Math.min(SN - 1, Math.floor(n / WN)), info = st => { const w = st % 10, rd = Math.floor(st / 10); return { st, w, rd, k: w, t: W[w].t + (rd ? ' · ' + RN[rd] : ''), i: W[w].i, d: w === 0 && rd ? 'Logi mazliet kustas, un tie ir šaurāki.' : KD[w], a: st * WN + 1, b: Math.min(MAX, (st + 1) * WN) }; };
  // loga īpašības: gap – augstums, sp – ātrums, am/om – braukšana, br – raušanās, pr – pāri
  function rule(n) { const st = stOf(n), k = st % 10, rd = Math.floor(st / 10), j = (n % WN) / (WN - 1), p = Math.min(1, (st + j * .8) / (SN - 1)), am = k === 1 ? .5 + .75 * p : k === 5 ? .5 + .35 * p : k === 6 ? .4 + .45 * p : k === 7 ? .35 + .4 * p : k === 9 ? .4 + .3 * p : .12 * rd;
    return { st, k, p, w: k, am: st === 1 ? am * (.6 + .4 * j) : am, om: k === 5 ? 1.7 + .5 * p : 1.1 + .35 * p, br: k === 2 ? .35 + .45 * p : k === 6 ? .3 + .3 * p : k === 9 ? .3 + .1 * p : 0, pr: k === 3 || k === 7 || k === 9, gap: 5.65 - 1.3 * Math.pow(p, .62) + (k === 2 || k === 6 ? .25 : 0), sp: 3.65 + 1.05 * Math.pow(p, .8) }; }
  class Sim {
    constructor(st = 0, seed = Date.now()) { this.r = rng(seed); this.w0 = st; this.n0 = st * WN; this.g = []; this.x = 0; this.y = 6; this.vy = 0; this.t = 0; this.sc = this.n0; this.co = 0; this.rot = 0; this.dead = false; this.won = false; this.on = false; this.ev = []; this.i = 0; this.fl = 9; while (this.g.length < 24 && this.add()); }
    add() { const n = this.n0 + this.g.length; if (n >= MAX) return null; const r = this.r, q = rule(n), p = this.g[this.g.length - 1], sw = p && p.st !== q.st, first = !p, m = n - this.n0, pr = p && !sw && q.pr && n % 3 === 2, easy = cl(m / 8, .35, 1), c = n % WN; // pr – pāra otrais logs
      const x = first ? GAP0 : p.x + (sw ? 10 : pr ? 4.5 : 6.5), lo = q.gap / 2 + 1.3 + q.am, hi = TOP - q.gap / 2 - 1 - q.am, y0 = first ? 6 : p.y; let y;
      if (pr) y = y0 + (r() * 2 - 1) * .7; else if (q.k === 4 && !first) y = 5.9 + (c % 2 ? 1 : -1) * (1 + .5 * q.p + r() * .4) * easy; else if (q.k === 8 && !first) y = 5.9 + (Math.abs((c % 8) - 4) - 2) * (1 + .2 * q.p) * easy + (r() - .5) * .5; else y = y0 + (r() * 2 - 1) * (2.9 + .7 * q.p) * easy; y = cl(y, lo, hi);
      const g = { n, st: q.st, w: q.w, x, y, gap: q.gap, am: q.am, br: q.br, om: q.om, ph: r() * 6.283, pr: !!pr, c: null, v: Math.floor(r() * 6), done: false, sp: q.sp, sw }; if (pr) { g.am = p.am; g.om = p.om; g.ph = p.ph; }
      if (m > 0 && m % 3 === 0) g.c = [[0, 0]]; if (sw) g.c = [[-6.4, 0], [-5.2, .4], [-4, 0]]; this.g.push(g); return g; }
    cy(g, t = this.t) { return g.y + g.am * Math.sin(t * g.om + g.ph); }
    hg(g, t = this.t) { return g.gap / 2 + g.br * Math.sin(t * 1.7 + g.ph) * .5; }
    flap() { if (this.dead) return; this.on = true; this.vy = V; this.fl = 0; this.ev.push(['flap']); }
    hit(g) { const c = this.cy(g), h = this.hg(g), cs = Math.cos(this.rot), sn = Math.sin(this.rot); if (Math.abs(this.x - g.x) > 2.2) return false; for (const [bx, by, r] of BODY) { const x = this.x + bx * cs - by * sn, y = this.y + bx * sn + by * cs, dx = Math.abs(x - g.x); for (const s of [1, -1]) for (const [hw, a, b] of W[g.w].pf) { const e = c + s * h, ya = s > 0 ? e + a : e - b, yb = s > 0 ? e + b : e - a, qx = Math.max(0, dx - hw), qy = Math.max(ya - y, 0, y - yb); if (qx * qx + qy * qy < r * r) return true; } } return false; }
    low() { const cs = Math.cos(this.rot), sn = Math.sin(this.rot); let m = 9; for (const [bx, by, r] of BODY) m = Math.min(m, this.y + bx * sn + by * cs - r); return m; }
    die(k) { this.dead = true; this.vy = Math.min(this.vy, -2); this.ev.push(['die', k]); }
    step() { this.t += DT; this.fl += DT; if (!this.on) return; if (this.won) { this.x += 5 * DT; this.y += (8 - this.y) * DT * 1.5; this.vy = 1; if (this.fl > .28) this.fl = 0; return; } const nx = this.g[this.i]; if (this.g.length - this.i < 18) this.add();
      if (this.dead) { this.vy = Math.max(-16, this.vy - G * DT); this.y = Math.max(R, this.y + this.vy * DT); return; }
      this.vy = Math.max(-11, this.vy - G * DT); this.x += nx.sp * DT; this.y += this.vy * DT; { const tr = cl(this.vy * .075, -.95, .5); this.rot += (tr - this.rot) * Math.min(1, (tr > this.rot ? 18 : 7) * DT); } if (this.y > TOP) { this.y = TOP; this.vy = Math.min(0, this.vy); }
      for (let j = Math.max(0, this.i - 1); j <= this.i + 1; j++) { const g = this.g[j]; if (!g || g.x - this.x > 8) break; if (g.c) for (const c of g.c) if (!c[2] && Math.hypot(g.x + c[0] - this.x, this.cy(g) + c[1] - this.y) < .95) { c[2] = 1; this.co++; this.ev.push(['coin', g.x + c[0], this.cy(g) + c[1]]); }
        if (this.hit(g)) { this.die(0); return; } }
      if (this.low() <= 0) { this.die(1); return; }
      if (this.x > nx.x) { nx.done = true; this.i++; this.sc++; const q = this.g[this.i]; this.ev.push(['gate', this.sc]); if (!q) { this.won = true; this.ev.push(['win']); } else if (q.st !== nx.st) this.ev.push(['world', q.st, this.sc]); } }
  }
  // automātiskais spēlētājs ar cilvēka kļūdām: er – cik neprecīzi mērķē, lag – reakcijas laiks (s)
  function play(w0, o = {}) { const S = new Sim(w0, o.seed || 1), r = rng((o.seed || 1) * 77 + 5), er = o.er ?? 0, lag = o.lag ?? .05, mx = o.max || 1000; let e = 0, gi = -1, wait = 0; S.flap(); while (!S.dead && !S.won && S.sc - S.n0 < mx) { const g = S.g[S.i]; if (gi !== S.i) { gi = S.i; e = (r() + r() + r() - 1.5) * er; } if (wait > 0) { wait -= DT; if (wait <= 0) S.flap(); } else { const p = S.i ? S.g[S.i - 1] : null, in0 = p && S.x - p.x < 1.25, q = in0 ? p : g, tt = Math.max(0, (q.x - S.x) / q.sp), aim = S.cy(q, S.t + Math.min(tt, .5)) - .84 + (in0 ? 0 : e), yy = S.y + S.vy * lag - G * lag * lag / 2; if (yy < aim && S.vy < 2.5) wait = lag * (.7 + r() * .6) + 1e-4; } S.step(); S.ev.length = 0; } return S; }
  return { W, WN, MAX, SN, RN, G, V, R, DT, TOP, Sim, play, info, stOf, rule, rng };
})();
