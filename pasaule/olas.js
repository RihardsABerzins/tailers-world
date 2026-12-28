// olas.js – ligzdas: olu ieliek ligzdā un izšķiļ, izpildot tās uzdevumus. Reizē sildās 2 olas, un viens darbs skaitās abām.
// save.nest = [{k: ola, q: [{i: uzdevums, n: vajag, c: izdarīts}]}]. Notikumi nāk no questEvent (main.js), metri – no player.js.
// NQ: ikona, teksts, skaits pa olām [parasta, sudraba, zelta]
const NQ = {
  km: ['👟', n => `Noskrien ${nf(n).replace(/ /g, '\u00a0')}\u00a0m`, [1200, 2500, 4500]],
  mini: ['🎮', n => `Izspēlē ${n} mazās spēles`, [2, 4, 6]],
  coins: ['💰', n => `Savāc ${n} monētas uz ielas`, [20, 40, 70]],
  goals: ['⚽', n => `Iesit ${n} vārtus`, [3, 5, 8]],
  cannon: ['💥', n => `Izšaujies no lielgabala ${n} reizes`, [2, 3, 5]],
  rq: ['🤝', n => n > 1 ? `Palīdzi ${n} iedzīvotājiem` : 'Palīdzi vienam iedzīvotājam', [1, 2, 3]],
  fish: ['🎣', n => `Noķer ${n} zivis`, [2, 4, 7]],
  jobs: ['📦', n => `Aizved ${n} sūtījumus`, [2, 3, 5]],
  harvest: ['🥕', n => `Novāc ražu ${n} reizes`, [5, 12, 24]] };
const NTI = ['parasta', 'sudraba', 'zelta'], NMAX = 2;
const nests = () => save.nest = Object.values(save.nest || {}).filter(e => e && EGGS[e.k] && e.q).map(e => (e.q = Object.values(e.q).filter(q => q && NQ[q.i]), e)), nRdy = e => e.q.every(q => q.c >= q.n), nRdyN = () => (save.nest ? nests() : []).filter(nRdy).length;
// pirmajai olai – īsāks skrējiens un viena spēle
function nestMake(k) { const T = NTI.indexOf(k), first = !save.st.hatch && !nests().length, used = nests().flatMap(e => e.q.map(q => q.i)), q = [{ i: 'km', n: first ? 500 : NQ.km[2][T], c: 0 }];
  if (first) q.push({ i: 'mini', n: 2, c: 0 }); else { const L = Object.keys(NQ).filter(i => i !== 'km' && evOk(i)); while (q.length < T + 2) { const F = L.filter(i => !q.some(o => o.i === i)), N = F.filter(i => !used.includes(i)), i = pick(N.length ? N : F); if (!i) break; q.push({ i, n: NQ[i][2][T], c: 0 }); } } return { k, q }; }
function nestPut(k) { if (!save.eggs[k]) return false; if (nests().length >= NMAX) { toast('Abas ligzdas ir pilnas. Vispirms izšķil kādu olu!'); sfx('bad'); return false; } const e = nestMake(k); save.eggs[k]--; nests().push(e); persist(true); sfx('star'); nestBdg(); return true; }
function nestEv(k, n = 1) { if (!save.nest || !NQ[k]) return; let ch = 0; for (const e of nests()) { const was = nRdy(e); for (const q of e.q) if (q.i === k && q.c < q.n) { ch = 1; q.c = Math.min(q.n, Math.round(q.c + n)); if (q.c >= q.n && !nRdy(e)) toast(`${EGGS[e.k].i} Izdarīts: ${NQ[k][1](q.n)}. Olai vēl ${e.q.filter(o => o.c < o.n).length}!`); }
    if (!was && nRdy(e)) { sfx('win'); bigTxt('🐥 Ola ir gatava!'); if (!sheetOn) toast(`${EGGS[e.k].t} kustas! Atver somu 🎒 un izšķil to.`, 5000); } } if (ch) { dirty = 1; nestBdg(); } }
window.nestEv = nestEv;
// skaitlis uz somas: gatavās olas un neatvērtās kastes
let nbT = -1; function nestBdg() { const b = $('bBag'), r = nRdyN(), n = r + (save.box || 0); if (!b || nbT === n * 9 + r) return; nbT = n * 9 + r; b.innerHTML = '🎒' + (n ? `<em>${n > 99 ? '99+' : n}</em>` : ''); b.classList.toggle('rdy', r > 0); }
const eggOdds = E => `<span class="odd">${E.o.map((o, i) => `<span class="${o ? '' : 'z'}" style="--c:${RAR[i].c}"><b>${String(o).replace('.', ',')}%</b>${RAR[i].t}</span>`).join('')}</span>`;
function nestGo(i) { if (i === 'mini') { closeSheet(); openMap(); return; } const f = i === 'cannon' ? () => CN : MTO[i], p = f && f(); if (i === 'km' || !p) { closeSheet(); toast(i === 'km' ? 'Skrien, kur gribi! Braucot metri neskaitās.' : NQ[i][0] + ' Meklē pilsētā!'); return; } if (JOB.on || RC.on || MG.on) { toast('Vispirms pabeidz to, ko dari.'); sfx('bad'); return; } closeSheet(); travel({ t: '', x: p.x, z: p.z }); }
function nestHTML() { const N = nests(), own = NTI.filter(k => save.eggs[k]); let h = '<div class="nsts">';
  for (let i = 0; i < NMAX; i++) { const e = N[i]; if (!e) { h += `<div class="nst em"><i><span class="oE nE"></span></i><div><b>Brīva ligzda</b><small>${own.length ? 'Ieliec šeit kādu olu' : 'Vajag olu. To var nopirkt vai atrast kastēs'}</small></div></div>`; continue; } const E = EGGS[e.k], r = nRdy(e);
    h += `<div class="nst ${r ? 'rdy' : ''}"><div class="nsh"><i>${E.i}</i><div><b>${E.t}</b><small>${r ? 'Kāds tur skrāpējas!' : `Vēl ${e.q.filter(q => q.c < q.n).length} no ${e.q.length} uzdevumiem`}</small></div></div>${eggOdds(E)}${r ? `<button class="main green" data-ht="${i}">🐥 Izšķilt!</button>` : e.q.map(q => { const d = q.c >= q.n; return `<button class="nq ${d ? 'ok' : ''}" data-nq="${q.i}"><i>${d ? '✅' : NQ[q.i][0]}</i><span>${NQ[q.i][1](q.n)}<s><q style="width:${q.c / q.n * 100}%"></q></s></span><em>${d ? '' : `${nf(q.c)}/${nf(q.n)}`}</em></button>`; }).join('')}</div>`; }
  h += `</div>${own.length ? `<h3>Olas somā</h3><div class="eggL">${own.map(k => `<div><i>${EGGS[k].i}</i><span><b>${EGGS[k].t} ×${save.eggs[k]}</b></span><button class="main ${N.length < NMAX ? 'green' : 'ghostB'}" data-np="${k}">${N.length < NMAX ? 'Ligzdā' : 'Gaida'}</button>${eggOdds(EGGS[k])}</div>`).join('')}</div>` : ''}<p class="sm">Abas olas sildās reizē: viens darbs skaitās abām. Pieskaries uzdevumam, un es parādīšu, kur to darīt.</p><button class="main ghostB" id="nShop">🥚 Uz olu veikalu</button>`; return h; }
function nestBind(redo) { document.querySelectorAll('#sheet [data-ht]').forEach(b => b.onclick = () => { const e = nests()[+b.dataset.ht]; if (e && nRdy(e)) hatch(e.k, e); }); document.querySelectorAll('#sheet [data-nq]').forEach(b => b.onclick = () => { if (b.classList.contains('ok')) return; sfx('tick'); nestGo(b.dataset.nq); }); document.querySelectorAll('#sheet [data-np]').forEach(b => b.onclick = () => { if (nestPut(b.dataset.np)) redo(); });
  const s = $('nShop'); if (s) s.onclick = () => { const p = PLACES.find(q => q.t === 'Olu veikals'); if (!pOpen(p)) { toast(`Olu veikals atveras ${PLV[p.t]}. līmenī. Olas reizēm ir arī kastēs.`); sfx('bad'); return; } if (JOB.on || RC.on || MG.on) { toast('Vispirms pabeidz to, ko dari.'); return; } closeSheet(); travel(p); }; }
window.nestInit = () => { nests(); nestBdg(); let t = 0; TICKS.push(dt => { if ((t += dt) > 1.5) { t = 0; nestBdg(); } }); };
