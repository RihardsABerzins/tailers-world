// atverts.js – kas kurā līmenī atveras (jaunam spēlētājam viss nāk pakāpeniski). 1.–5. līmenī tikai mazās spēles, tad uzdevumi, ferma, stāsts…
// UN: [līmenis, ikona, nosaukums, īss teksts, PLACES nosaukums vai saraksts]. Jaunu vietu vai fīču ieraksti te; INTER darbības pogas slēdz pēc virsraksta (ILV).
// save.all = 1 – spēlētājs no laika pirms līmeņu slēdzenēm: viss līdz 20. līmenim paliek vaļā. lvOk(l) – core.js.
const UN = [
  [1, '🛷', 'Ragavas', 'Brauc lejā no mākoņa un ķer dāvanas', 'Ragavas'], [1, '🎹', 'Milzu klavieres', 'Noklausies un atkārto dziesmu', 'Milzu klavieres'], [1, '🍕', 'Picu lietus', 'Ķer krītošās picas', 'Picu lietus'],
  [2, '🐧', 'Pingvīnu sumo', 'Nogrūd pingvīnus no ledus', 'Pingvīnu sumo'], [2, '🥏', 'Frisbija golfs', 'Met frisbiju grozā, sargi logus', 'Frisbija golfs'],
  [3, '🔨', 'Kurmju bungas', 'Lec kurmjiem uz ķiverēm', 'Kurmju bungas'], [3, '🎨', 'Krāsu grīda', 'Stāvi uz pareizās krāsas', 'Krāsu grīda'], [3, '📸', 'Foto kabīne', 'Nofotografējies smieklīgās cepurēs', 'Foto kabīne'],
  [4, '🐔', 'Vistu ķeršana', 'Noķer 8 izbēgušas vistas', 'Vistu ķeršana'], [4, '⛄', 'Šautuve', 'Met pikas pa sniegavīriem', 'Šautuve'], [4, '🏁', 'Sacīkstes', 'Skrien vai brauc apkārt pilsētai uz laiku', 'Sacīkstes'],
  [5, '☃️', 'Sniega bumba', 'Vel bumbu, lai pielīp pēc iespējas vairāk', 'Sniega bumba'], [5, '🥔', 'Karstais kartupelis', 'Atdod kartupeli citam, pirms tas sprāgst', 'Karstais kartupelis'], [5, '🫵', 'Kurš izliekas?', 'Atrodi Pelēčus, kas izliekas par lietām', 'Kurš izliekas?'], [5, '💥', 'Lielgabals', 'Izšauj sevi un trāpi uz plosta', 'Lielgabals'], [5, '⚽', 'Lielais stadions', 'Spēlē futbolu ar citiem', 'Futbols'],
  [6, '❗', 'Uzdevumi', 'Palīdzi cilvēkiem ar ❗ un dabū naudu un XP'], [6, '💈', 'Frizētava un drēbes', 'Maini matus, drēbes un cepures', ['Frizētava', 'Drēbes']],
  [7, '🏝️', 'Tava saliņa ar fermu', 'Stādi sēklas, novāc ražu un pārdod to', ['Mana saliņa', 'Tirgus']],
  [8, '🔥', 'Dienas spēle', 'Katru dienu vienā spēlē dabū dubultu naudu'], [8, '🌈', 'Krāsu tuneļi', 'Šauj krāsas un tiec stāvu pēc stāva tālāk', 'Krāsu tuneļi'],
  [8, '😈', 'Palaidnības', 'Grūsties, krāso sienas un bēdz no policijas'],
  [9, '📦', 'Kurjera darbs', 'Aiznes paciņu laikā un dabū naudu', 'Kurjers'], [9, '🎣', 'Makšķerēšana', 'Ķer zivis un pārdod tās', 'Makšķerēšana'],
  [10, '👵', 'Omītes Birutas stāsts', 'Garāks stāsts ar uzdevumiem un balvām', ],
  [11, '🥚', 'Mājdzīvnieki', 'Nopērc olu un izpildi tās uzdevumus. Mīlulis seko tev un palīdz', 'Olu veikals'], [11, '🏇', 'Zvēru skrējiens', 'Sacenties, jājot uz sava mīluļa', 'Zvēru skrējiens'],
  [12, '🛵', 'Garāža', 'Nopērc skrejriteni vai mopēdu', 'Garāža'], [12, '🌳', 'Es esmu krūms', 'Izliecies par krūmu un lasi konfektes', 'Es esmu krūms'], [12, '🌊', 'Cunami skrējiens', 'Skrien no viļņa un glāb mantas', 'Cunami skrējiens'],
  [13, '🗼', 'Debesu tornis', 'Lec pa plāksnēm līdz pašai augšai', 'Debesu tornis'], [13, '🏢', 'Augstās mājas', 'Uzskrien pa kāpnēm uz jumtu uz laiku', ['Skrējiens uz jumtu', 'Viesnīca „Mākonis”']],
  [14, '🔨', 'Mājas būve', 'Uzcel savu māju uz saliņas'],
  [15, '🍦', 'Karalis Plombīrs', 'Met pikas, līdz milzu saldējums izkūst', 'Karalis Plombīrs'],
  [20, '🪪', 'Autoskola', 'Nokārto eksāmenu un drīksti vadīt auto', 'Autoskola'] ];
const PLV = {}; UN.forEach(u => [].concat(u[4] || []).forEach(t => PLV[t] = u[0])); Object.assign(PLV, { 'NESPIED!': 3, 'Salūta pults': 3 });
const pOpen = p => lvOk(PLV[p.t] || 1) && (!p.cond || p.cond()); /* cond – vieta vēl nav atrasta */
// iekārtas, kam vajag līmeni, un notikumi (questEvent), kas bez tām nav izdarāmi
const FE = { rq: 6, farm: 7, day: 8, story: 10, pal: 8, chest: 6, ride: 12, build: 14 }, fOk = k => lvOk(FE[k]);
const EVL = { harvest: 7, water: 7, jobs: 9, fish: 9, freed: 8, obby: 13, wave: 12, talk: 6, wc: 6, bin: 6, drink: 6, foto: 3, plombirs: 15, tel: 8, rq: 6, sock: 10, hens: 4, snowmen: 4, moles: 3, floor: 3, cannon: 5, target: 5, izliekas: 5, kartupelis: 5, bumba: 5, krums: 12, skrejiens: 11, pal: 8, esc: 8, golf: 2, ace: 2, goals: 5, sumo: 2, hatch: 11 }, evOk = k => lvOk(EVL[k] || 1);
// darbības pogas: [virsraksta sākums, līmenis, 1 = slēgta nerādās nemaz]
const ILV = [['Krāsu tuneļi', 8], ['Sēklu veikals', 7], ['Pārdošana', 7], ['Pārdot ražu', 7], ['Uz savu saliņu', 7], ['Piegādāt paciņu', 9], ['Makšķerēt', 9], ['Pārdot lomu', 9], ['Garāža', 12], ['Kafejnīca', 6, 1], ['Dzērienu automāts', 6, 1], ['Lifts', 13, 1], ['Skrējiens uz jumtu', 13], ['Olu veikals', 11], ['Zvēru skrējiens', 11], ['Būvēt māju', 14], ['Sacīkstes', 4], ['Dienas dāvana', 3], ['Foto kabīne', 3], ['Kurmju bungas', 3], ['Salūts', 3], ['NESPIED!', 3], ['Parunāt', 6, 1], ['Burvju tualete', 6, 1], ['Parakņāties', 6, 1], ['Zeķu aukla', 10, 1], ['Pacel klausuli', 8, 1], ['Pingvīnu sumo', 2], ['Frisbija golfs', 2], ['Ķert vistas', 4], ['Sniegavīru šautuve', 4], ['Sniega bumba', 5], ['Karstais kartupelis', 5], ['Kurš te izliekas', 5], ['Līst lielgabalā', 5], ['Es esmu krūms', 12], ['Karalis Plombīrs', 15], ['Autoskola', 20], ['Frizētava', 6], ['Drēbju veikals', 6]];
const iLock = I => I.lk && !lvOk(I.lk);
// apļi un izkārtnes pie slēgtām vietām nav redzami, kamēr vieta nav atvērta
const UNV = []; function unlShow() { for (const v of UNV) { const on = lvOk(v.l); if (on !== v.on) { v.on = on; if (on) scene.add(v.o); else scene.remove(v.o); } } const B = document.body.classList; B.toggle('noBag', !fOk('rq')); B.toggle('noIsl', !fOk('farm') && !Object.keys(IS.rq).length && !Object.keys(IS.fr).length); }
window.unlInit = () => { for (const I of INTER) { let t = ''; try { t = String(typeof I.t === 'function' ? I.t() : I.t); } catch (e) {} const r = ILV.find(q => t.startsWith(q[0])); if (r) { I.lk = r[1]; I.hid = r[2]; } }
  const L = INTER.filter(I => I.lk && I.x < 376), nr = (o, d) => L.find(I => Math.hypot(I.x - o.position.x, I.z - o.position.z) < d); RINGS.forEach(r => { const I = nr(r.o, 3.2); if (I) UNV.push({ o: r.o, l: I.lk, on: true }, { o: r.b, l: I.lk, on: true }); }); BILL.forEach(s => { const I = nr(s, 6); if (I) UNV.push({ o: s, l: I.lk, on: true }); }); unlShow(); let t = 0; TICKS.push(dt => { if ((t += dt) > 1) { t = 0; unlShow(); } }); };
// kas jauns starp diviem līmeņiem un kas gaida tālāk
const unlNew = (a, b) => UN.filter(u => u[0] > a && u[0] <= b && !(save.all && u[0] < 20));
const unlNext = () => { const u = UN.find(q => !lvOk(q[0])); return u ? { l: u[0], L: UN.filter(q => q[0] === u[0]) } : null; };
window.unlLine = () => { const n = unlNext(); return n ? `<div class="unN">🔒 <b>${n.l}. līmenī</b> ${n.L.map(u => `<span>${u[1]} ${u[2]}</span>`).join('')}</div>` : ''; };
// pirmajos līmeņos bulta ved no spēles uz spēli: vispirms jaunās, tad tās, kurās medaļa vēl zemāka
function gdNow() { const L = UN.filter(u => u[4] && lvOk(u[0])).map(u => { const g = DGL.find(q => q[1] === u[4]); return g && { id: g[0], p: PLACES.find(p => p.t === u[4]) }; }).filter(g => g && g.p); let b = null, bs = 99, bq = 99; const rc = Array.isArray(save.mgL) ? save.mgL : []; L.forEach(g => { const n = (save.mg || {})[g.id], s = n == null ? 0 : 1 + mdTier(g.id); if (s > 3) return; const q = s - (s ? Math.min(1, n / MDL[g.id][0][s - 1]) * .9 : 0) + (rc.includes(g.id) ? .95 - rc.indexOf(g.id) * .2 : 0); /* nesen spēlētās piedāvā vēlāk; vienādas – tā, kurai līdz medaļai vismazāk */ if (q < bq) { bq = q; bs = s; b = g; } }); if (!b) return null; const T = MDL[b.id][0], n = (save.mg || {})[b.id] || 0; return { id: b.id, i: b.p.i, t: bs ? b.p.t : `Uzspēlē: ${b.p.t}`, c: n, n: bs ? T[bs - 1] : 0, med: 1, p: b.p, g: () => ({ x: b.p.x, z: b.p.z }) }; }
const hintOk = () => lvOk(8); // paziņojumi par notikumiem pilsētā (telefoni, rūķi, salūts…) – tikai kad pamati zināmi
