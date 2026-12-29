// zinas.js – pilsētas ziņas: vienā brīdī visiem (servera laiks). Ik pēc 10 min: kopīga mazā spēle (pusē ciklu – vistas), pa vidu monētu lietus; dārgumu lādei savs laiks (notikumi.js).
// Poga „Es arī!” aizved uz vietu, un visi, kas piespieda, sāk vienā sekundē (pyGo, komanda.js). Kas aizņemts (spēlē, tunelī, bēg no policijas), tajā pašā brīdī redz tikai īsu ziņu bez pogas.
// ZNG: [ikona no SPOTG, teksts]; kārta pēc cikla numura, tāpēc visiem vienāda. Jaunu spēli pievieno beigās.
const ZN = { T: 600000, at: 60, pre: 25, c: -1, end: 0, s: -1, i: '', t: '' }, ZNG = [['🐔', 'Vistas ir izbēgušas! Ķeram visi kopā!'], ['🔨', 'Kurmji lien ārā! Dzenam atpakaļ!'], ['🍕', 'No debesīm līs picas! Ķeram!'], ['🐧', 'Pingvīni sauc uz sumo!']];
const znGame = c => ZNG[c % 2 ? 1 + ((c - 1) / 2) % (ZNG.length - 1) : 0];
const znBusy = () => pyBusy() || sheetOn || PAL.C.length || PAL.hid || PAL.wait || AFK.on || PY.go || PY.box || me.frozen > 0;
// i – ikona, t – teksts, end – kad sākas (servera ms), go – ko dara poga
function znShow(i, t, end, btn, go) { const e = $('znB'), sm = znBusy(); ZN.end = end; ZN.s = -1; ZN.sm = sm; e.className = 'glass on' + (sm ? ' sm' : ''); e.innerHTML = `<span>${i} <b>${t}</b><small id="znS"></small></span>${sm ? '' : `<div><button data-y="1">${btn}</button><button data-y="0" class="no">Nē</button></div>`}`; if (sm) ZN.off = performance.now() + 5000; else { sfx('star'); $('jnB').classList.remove('on'); } e.querySelectorAll('button').forEach(b => b.onclick = () => { sfx('tick'); znHide(); if (b.dataset.y === '1') go(); }); }
function znHide() { ZN.end = 0; $('znB').classList.remove('on'); }
function znTick() { const n = nowMs(), c = Math.floor(n / ZN.T), t = (n % ZN.T) / 1000;
  if (ZN.end) { const s = Math.ceil((ZN.end - n) / 1000); if (s <= 2 || (ZN.sm ? performance.now() > ZN.off : pyBusy() || sheetOn)) znHide(); else if (s !== ZN.s) { ZN.s = s; $('znS').textContent = `pēc ${s} s`; } }
  if (!save.st.mini && !lvOk(2)) return; if (window.slShow && slShow()) return; const k = t < 200 ? 'g' : 'm', left = (k === 'g' ? ZN.at : MR.at) - t; if (left > ZN.pre || left < 5 || ZN.k === c + k) return; ZN.k = c + k; const end = Math.round(n + left * 1000);
  if (k === 'm') { znShow('🪙', 'Laukumā līs monētas!', end, 'Skrienam!', () => { if (Math.hypot(me.x, me.z) > 25) { const a = rnd(0, 6.283), d = rnd(9, 13); goTo({ x: Math.cos(a) * d, z: Math.sin(a) * d, t: 'Monētu lietus' }); } }); return; }
  const g = znGame(c), G = pyGame('m', g[0]), P = G && PLACES.find(p => p.t === G.t); if (!G || (P && !pOpen(P))) return; znShow(g[0], g[1], end, 'Es arī!', () => pyGo(G, end)); }
window.znInit = () => { document.body.insertAdjacentHTML('beforeend', '<div id="znB" class="glass"></div>'); TICKS.push(znTick); };
