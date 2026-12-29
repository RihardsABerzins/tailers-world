// Ripo! – pasaules un līmeņi. Katrs līmenis – ceļš no gabaliem (fizika.js Lv): s – taisni, t – stūris, ferry – prāmis, sway – šūpojas, spin – rotējoša kāja, jump – lēciens, end – vārti.
// PAR – zelta laiks sekundēs (automātiskā spēlētāja laiks ar rezervi; pārrēķina ripo/_parbaude.js).
(function (root) {
const W = [
  { t: 'Pļavu salas', i: '🌿', L: [
    ['Pirmā ripošana', b => { b.rail = 1; b.s(12, { c: 4 }).s(10, { c: 3 }).end(); }],
    ['Līkumiņš', b => { b.rail = 1; b.s(9, { c: 3 }).t('R').s(8, { c: 3 }).t('F').s(8, { c: 3 }).end(); }],
    ['Kalniņš', b => { b.rail = 1; b.s(7).s(8, { dy: 2, c: 3 }).s(5, { c: 2 }).s(9, { dy: -2.5, c: 3 }).s(6).end(); }],
    ['Bez maliņām', b => { b.w = 7; b.s(10, { c: 3 }).t('L').s(9, { c: 3 }).t('F').s(10, { c: 4 }).end(); }],
    ['Atsperīgie stabi', b => { b.w = 8; b.rail = 1; b.s(8, { c: 2 }).s(16, { bump: [[.2, -1.8], [.4, 1.6], [.62, -1.2], [.85, 1.8]], c: 5, cs: t => Math.sin(t * 12) * 2.4 }).s(6).end(); }],
    ['Hop!', b => { b.w = 6; b.rail = 1; b.s(8, { c: 2 }).jump({ l: 7, c: 3 }).s(10, { c: 3 }).jump({ l: 8, dy: 1.5, c: 3 }).s(8).end(); }],
    ['Tiltiņš', b => { b.w = 6; b.s(8, { c: 2 }).s(10, { w: 3, c: 4 }).cp().s(6).t('R').s(9, { w: 3, c: 3 }).t('F').s(6, { c: 2 }).end(); }],
    ['Prāmis', b => { b.w = 6; b.rail = 1; b.s(9, { c: 3 }).ferry({ tr: 7, T: 7.5, c: 2 }).cp().s(8, { c: 3 }).t('L').s(8, { c: 2 }).end(); }] ] },
  { t: 'Ledus kalni', i: '🧊', L: [
    ['Slidens', b => { b.w = 7; b.rail = 1; b.s(7).s(14, { k: 'ice', c: 5 }).t('R', { k: 'ice' }).s(8, { c: 3 }).end(); }],
    ['Vējš no sāniem', b => { b.w = 7; b.rail = 'R'; b.s(8, { c: 2 }).s(16, { wind: 4.2, c: 5, cs: -1.2 }).s(6).end(); }],
    ['Ledus kalniņš', b => { b.w = 6; b.rail = 1; b.s(6).s(9, { dy: 2.5, c: 3 }).cp().s(4).s(14, { dy: -4, k: 'ice', c: 5 }).s(9, { c: 2 }).t('L').s(6).end(); }],
    ['Šūpoles', b => { b.w = 6; b.s(9, { c: 3 }).sway({ a: 2.6, T: 5.5, c: 1 }).cp().s(7, { c: 2 }).sway({ a: 3, T: 5, p: .3, c: 1 }).s(8, { c: 2 }).end(); }],
    ['Brāzmas', b => { b.w = 5; b.s(8, { c: 2 }).s(12, { w: 5, wind: 5.5, wT: 4, c: 4 }).t('R').s(8, { c: 2 }).t('F').s(12, { wind: -5.5, wT: 4, c: 4 }).end(); }],
    ['Ledus taka', b => { b.w = 5; b.s(8, { rail: 1, c: 2 }).s(12, { k: 'ice', w: 4, c: 4 }).s(5, { rail: 1 }).t('L').s(10, { k: 'ice', w: 4, c: 3 }).t('F').s(6, { c: 2 }).end(); }],
    ['Trampolīnu kāpnes', b => { b.w = 6; b.rail = 1; b.s(7, { c: 2 }).jump({ l: 5, dy: 2, c: 2 }).cp().s(7, { c: 2 }).jump({ l: 5, dy: 2, c: 2 }).s(7, { c: 2 }).jump({ l: 10, dy: -3, c: 3 }).s(9).end(); }],
    ['Sniega vētra', b => { b.w = 6; b.s(8, { rail: 1, c: 2 }).s(12, { k: 'ice', wind: 2.6, rail: 'R', c: 4 }).ferry({ tr: 7, T: 7, c: 2 }).cp().s(7, { c: 2 }).sway({ a: 2.6, T: 5, c: 1 }).s(9, { c: 2 }).end(); }] ] },
  { t: 'Saldumu fabrika', i: '🍬', L: [
    ['Karuselis', b => { b.w = 6; b.s(9, { rail: 1, c: 3 }).spin({ r: 6, v: .8, c: 6 }).s(9, { c: 3 }).end(); }],
    ['Ātruma josla', b => { b.w = 6; b.rail = 1; b.s(7, { c: 1 }).s(8, { k: 'boost', c: 3 }).s(10, { dy: 3, c: 3 }).s(6).t('R').s(8, { k: 'boost', c: 2 }).s(9, { c: 3 }).end(); }],
    ['Konfekšu bīdītāji', b => { b.w = 7; b.rail = 0; b.s(8, { c: 2 }).s(18, { push: 3, pT: 4.6, c: 5 }).s(7, { c: 2 }).end(); }],
    ['Drupačas', b => { b.w = 5; b.s(8, { rail: 1, c: 2 }).s(10, { crumb: 1, c: 4 }).s(6, { c: 1 }).t('L').s(10, { crumb: 1, c: 4 }).end(); }],
    ['Lifts', b => { b.w = 6; b.rail = 1; b.s(8, { c: 2 }).ferry({ tr: 1.2, up: 4, T: 7, l: 4.5, w: 5 }).cp().s(9, { c: 3 }).t('R').s(6, { c: 2 }).jump({ l: 9, dy: -3, c: 3 }).s(9).end(); }],
    ['Dubultais karuselis', b => { b.w = 6; b.s(8, { rail: 1, c: 2 }).spin({ r: 5.5, v: 1, c: 5 }).cp().s(6, { c: 1 }).spin({ r: 6, v: -.7, n: 2, c: 6 }).s(8, { c: 2 }).end(); }],
    ['Flipera galds', b => { b.w = 9; b.rail = 1; b.s(7, { c: 2 }).s(24, { dy: -3, bump: [[.12, -2.6], [.14, 2.4], [.32, 0], [.5, -2.9], [.52, 2.9], [.7, -.8], [.86, 2.2], [.88, -3]], c: 7, cs: t => Math.cos(t * 14) * 2.8 }).s(6).end(); }],
    ['Fabrikas maiņa', b => { b.w = 6; b.s(8, { rail: 1, c: 2 }).s(8, { k: 'boost', rail: 1 }).s(10, { crumb: 1, w: 5, c: 4 }).cp().s(6).t('L').s(12, { push: 2, pT: 4.6, c: 3 }).ferry({ tr: 7, T: 7, c: 2 }).cp().s(7, { c: 2 }).end(); }] ] },
  { t: 'Zvaigžņu ceļš', i: '🌌', L: [
    ['Šaurā taka', b => { b.w = 5; b.s(8, { c: 2 }).s(10, { w: 2.4, c: 4 }).cp().s(5).t('R').s(9, { w: 2.4, c: 3 }).t('F').s(10, { w: 2.4, c: 4 }).s(5).end(); }],
    ['Komētas lēciens', b => { b.w = 5; b.rail = 0; b.s(7, { c: 1 }).jump({ l: 11, c: 4 }).cp().s(7, { c: 1 }).jump({ l: 9, dy: 2.5, c: 3 }).s(7, { c: 1 }).jump({ l: 14, dy: -3, c: 4 }).s(10, { w: 7 }).end(); }],
    ['Trīs šūpoles', b => { b.w = 5; b.s(8, { c: 2 }).sway({ a: 2.4, T: 5.4, l: 5, c: 1 }).s(4.5, { c: 1 }).sway({ a: 2.8, T: 5, p: .5, l: 5, c: 1 }).cp().s(4.5, { c: 1 }).sway({ a: 3, T: 4.6, l: 5, c: 1 }).s(8, { c: 2 }).end(); }],
    ['Saules vējš', b => { b.w = 5; b.s(8, { c: 2 }).s(10, { w: 4, wind: 5, wT: 3.6, c: 3 }).t('L').s(10, { crumb: 1, c: 4 }).t('F').s(10, { w: 4, wind: -5, wT: 3.6, c: 3 }).end(); }],
    ['Mēness slidotava', b => { b.w = 6; b.s(7, { rail: 1, c: 1 }).s(10, { dy: 3, c: 3 }).t('R', { k: 'ice' }).cp().s(10, { k: 'ice', c: 3 }).t('F', { k: 'ice' }).s(12, { k: 'ice', w: 4.5, c: 4 }).s(6, { rail: 1 }).end(); }],
    ['Satelīts', b => { b.w = 5; b.s(8, { c: 2 }).spin({ r: 5.5, n: 2, v: .7, c: 6 }).cp().s(5).ferry({ tr: 8, T: 7, l: 3.6, w: 4, c: 2 }).s(6, { c: 1 }).spin({ r: 5.5, v: -1.1, c: 5 }).s(8, { c: 2 }).end(); }],
    ['Meteorīti', b => { b.w = 7; b.s(8, { c: 2 }).s(16, { push: 3, pT: 4, c: 4 }).jump({ l: 9, c: 3 }).cp().s(12, { w: 8, bump: [[.25, -1.8], [.5, 1.5], [.75, -1.6]], c: 4, cs: t => Math.sin(t * 9) * 2.2 }).t('R').s(8, { w: 3, c: 3 }).end(); }],
    ['Zvaigžņu vārti', b => { b.w = 5; b.s(8, { rail: 1, c: 2 }).s(8, { k: 'boost', rail: 1 }).jump({ l: 10, dy: 2, c: 3 }).cp().s(7, { c: 1 }).sway({ a: 2.8, T: 5, l: 5, c: 1 }).s(5).t('L').s(10, { crumb: 1, c: 4 }).t('F').cp().s(5).spin({ r: 6, n: 2, v: .7, c: 6 }).s(6, { c: 1 }).ferry({ tr: 8, up: 2, T: 7, c: 2 }).s(8, { c: 2 }).end(); }] ] } ];
const PAR = {"0-0":11,"0-1":16,"0-2":15,"0-3":17,"0-4":14,"0-5":14,"0-6":20,"0-7":25,"1-0":15,"1-1":13,"1-2":21,"1-3":21,"1-4":20,"1-5":20,"1-6":16,"1-7":30,"2-0":16,"2-1":19,"2-2":16,"2-3":17,"2-4":28,"2-5":22,"2-6":21,"2-7":31,"3-0":22,"3-1":17,"3-2":27,"3-3":19,"3-4":22,"3-5":34,"3-6":23,"3-7":48};
root.RL = { W, PAR, make(w, l) { const b = new RP.Lv(); W[w].L[l][1](b); const q = b.B[0].h[0] * 2; b.d = 'R'; b.box([0, .55, .15], q + .6, .3, { H: .55, b: { k: 'r', rs: .35 } }); b.d = b.d0; return b; } };
})(typeof window !== 'undefined' ? window : globalThis);
