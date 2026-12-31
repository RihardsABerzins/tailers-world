// Tailerija – atvērtā pasaule (3. persona, three.js r128): skraidi pa pilsētu, pie spēļu dēļiem ieej citās spēlēs, ferma, Krāsu tuneļi, darbiņi.
// core.js – palīgi, saglabāšana, logi, skaņa, renderētājs, modeļu ielāde un ģeometriju „cepšana”. Teksti latviski.
// Dati: users/{uid}/pasaule (progress), presence/pasaule/{uid} (citi spēlētāji), chat/pasaule (frāzes), nauda – kopīgais maciņš, tēls – users/{uid}/look.
'use strict';
const $ = id => document.getElementById(id), T3 = THREE;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Līmeņi 1–70 (kā WoW Classic): līdz 10. viegli (~40 min), tad katrs prasa vairāk; līdz 70. ~40 h spēlēšanas. XPN(l) – cik XP vajag no l uz l+1.
const LMAX = 70, XPN = l => l < 10 ? [60, 90, 120, 150, 180, 200, 220, 240, 260][l - 1] : Math.round((280 + 26 * (l - 10) + .75 * (l - 10) ** 2) / 10) * 10, XPT = [0, 0]; for (let l = 1; l < LMAX; l++) XPT[l + 1] = XPT[l] + XPN(l); // XPT[l] – kopā līdz līmenim l
let lvX = -1, lvR = null; const levelOf = xp => { if (xp === lvX) return lvR; let l = 1; while (l < LMAX && xp >= XPT[l + 1]) l++; const need = XPN(l), max = l >= LMAX; lvX = xp; return lvR = { l, cur: max ? need : Math.floor(xp - XPT[l]), need, max }; };
const lvOk = l => l <= 1 || (save.all && l < 20) || levelOf(save.xp).l >= l; // vai līmenis atver šo lietu (atverts.js)
// vecā līkne (līdz 2026-12-25) → jaunā: līmenis un josla paliek, kā bija; virs 70 → 70
const xpMig = s => { if (s.xv) return; let x = s.xp || 0, l = 1, n = 100; while (x >= n) { x -= n; l++; n = 100 + 26 * (l - 1); } if ((s.tut || 0) >= 3 || l >= 5 || (s.pets || []).length || Object.keys(s.veh || {}).length || s.homeOwn || (s.st && s.st.harvest)) s.all = 1; s.xp = l >= LMAX ? XPT[LMAX] : Math.round(XPT[l] + x / n * (XPN(l) - 1)); s.xv = 2; };
const viewH = () => window.TW && TW.viewH ? TW.viewH() : innerHeight;
const eur = n => (n < 0 ? '−€' : '€') + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, ' ');
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const nowMs = () => window.TW && TW.now ? TW.now() : Date.now();

// ================= Saglabāšana =================
const SAVE0 = () => ({ v: 1, xp: 0, farm: { plots: {}, size: 6, seeds: { burkans: 3 }, bag: {}, water: 0, hen: 0, egg: 0, tut: 0 }, tun: { best: 0, runs: 0, paint: 0, up: {} }, pets: [], pet: -1, eggs: {}, veh: {}, home: {}, homeOwn: 0,
  stars: {}, obby: 0, obbyT: 0, quests: null, st: { harvest: 0, jobs: 0, fish: 0, goals: 0, stars: 0, freed: 0, boss: 0, hatch: 0, km: 0, games: 0, water: 0 }, fishLog: {}, dex: {}, pos: null, tut: 0 });
let save = SAVE0(), wallet = 0, UID = null, NAME = '', NICK = '';
let LOOK = { ch: 'male-a', skin: '#f2c9a0', hood: 'auto', hat: 'cap', cap: 'orig', mask: 'none', pants: 'orig' };
let OPT = { gfx: true, sens: 1, inv: false }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('paOpt')) || {}); } catch (e) {}
const saveOpt = () => { try { localStorage.setItem('paOpt', JSON.stringify(OPT)); } catch (e) {} };
const LKEY = () => 'paSave' + (UID ? ':' + UID : '');
const fixSave = () => { LOADED = 1; const d = SAVE0(); save = Object.assign(d, save || {}); xpMig(save); ['farm', 'tun', 'st'].forEach(k => save[k] = Object.assign(SAVE0()[k], save[k] || {})); ['pets'].forEach(k => { if (!Array.isArray(save[k])) save[k] = Object.values(save[k] || {}); }); /* rūķi agrāk kļūdaini dalīja lauku gn ar dienas vārtiem */ if (save.gn && typeof save.gn === 'object') { save.ruk = Object.assign({}, save.gn, save.ruk); save.gn = 0; }
  ['plots', 'seeds', 'bag'].forEach(k => { save.farm[k] = save.farm[k] || {}; }); ['eggs', 'veh', 'home', 'stars', 'fishLog', 'dex'].forEach(k => { save[k] = save[k] || {}; }); save.tun.up = save.tun.up || {}; { const S = save.tun; S.cp = Object.values(S.cp || {}).filter(q => q && q.w && q.f > 1 && q.n > 0).map(q => Object.assign(q, { c: Object.values(q.c || {}) })); S.best = Math.max(S.best || 0, ...S.cp.map(q => (q.w - 1) * 30 + q.f - 1)); if (!S.w) { S.w = Math.min(6, 1 + Math.floor(S.best / 30)); if (S.best >= 10) S.gift = 3; } /* vecie bezgalīgie tuneļi → pasaules pa 30 */ } /* rekords skaitās arī tad, ja no tuneļa vienkārši aizgāja */ if (save.quests && !Array.isArray(save.quests.q)) save.quests.q = Object.values(save.quests.q || {});
  // Firebase skaitliskas atslēgas (0,1,2…) atdod kā masīvu ar tukšumiem – atpakaļ par objektu
  [[save.farm, 'plots'], [save, 'stars']].forEach(([o, k]) => { const n = {}; for (const i in o[k]) if (o[k][i]) n[i] = o[k][i]; o[k] = n; }); };
// Saglabāšana. Ierīcē – uzreiz, serverī – ik pēc dažām sekundēm ar transakciju. BASE = servera versija, no kuras šī spēle turpina (save.b);
// ja serverī ir jaunāka versija no citas ierīces/cilnes (cits sid), šī NEKO nepārraksta, bet apstājas (saveLock) – citādi aizmirsta cilne nodzēstu progresu.
let LOADED = 0; // 1 = progress ielādēts (fixSave). Līdz tam NEKO nesaglabā – citādi, aizverot lapu ielādes brīdī, tukšs progress pārrakstītu īsto
let dirty = 0, lastSave = 0, BASE = 0, LOCKED = 0, sending = 0, sendT = 0, locT = 0, savedAt = 0; const SID = Math.random().toString(36).slice(2, 8);
const saveRef = () => firebase.database().ref('users/' + UID + '/pasaule');
function saveLocal() { clearTimeout(locT); locT = 0; if (LOCKED || !LOADED) return; save.t = nowMs(); save.b = BASE; save.sid = SID; try { localStorage.setItem(LKEY(), JSON.stringify(save)); } catch (e) {} }
function persist(now) { dirty = 1; if (now) flush(); else if (!locT) locT = setTimeout(saveLocal, 300); }
function flush() { if (!dirty || LOCKED || !LOADED) return; dirty = 0; lastSave = performance.now(); saveLocal(); if (!UID) return; if (sending && performance.now() - sendT < 20000) { dirty = 1; return; }
  const c = JSON.parse(JSON.stringify(save)), id = ++sending; sendT = performance.now();
  saveRef().transaction(v => v && v.sid && v.sid !== SID && (v.t || 0) > BASE ? undefined : c, null, false).then(r => { if (sending === id) sending = 0; if (r.committed) { BASE = Math.max(BASE, c.t); savedAt = Date.now(); } else saveLock(); }).catch(() => { if (sending === id) sending = 0; dirty = 1; }); }
function saveLock() { if (LOCKED) return; LOCKED = 1; paused = true; clearTimeout(locT); if (window.joyReset) joyReset(); sheet('<h2>📱 Tu jau spēlē citur!</h2><p>Pilsēta ir vaļā vēl kaut kur, citā telefonā vai logā. Lai nekas nepazustu, šeit uzliku pauzi.</p><button class="main green" id="lkGo">Spēlēt šeit</button>', { noX: 1 }); $('lkGo').onclick = () => location.reload(); }
// ielāde: servera un ierīces kopija; ierīces kopiju ņem tikai tad, ja tā turpina to pašu servera versiju. Ja serveri nesasniedz un kopijas nav – nesāk no nulles.
async function loadSave() { let l = null, v, ok = false, u = {}; try { l = JSON.parse(localStorage.getItem(LKEY())); } catch (e) {}
  for (let i = 0; i < 3 && !ok; i++) try { v = (await Promise.race([firebase.database().ref('users/' + UID).get(), new Promise((r, j) => setTimeout(() => j(new Error('laiks')), 7000))])).val(); ok = true; } catch (e) { firebase.database().goOnline(); await new Promise(r => setTimeout(r, 900)); }
  if (ok) { u = v || {}; let s = u.pasaule, ot = s && s.t || 0, os = s && s.sid; if (!s) save = l || save; else {
      // „pieteicos”: serverī uzreiz ieraksta šo cilni kā aktīvo – vecā cilne vai cita ierīce apstājas (saveLock) pati
      try { const r = await Promise.race([saveRef().transaction(c => { if (!c) return c; ot = c.t || 0; os = c.sid; return Object.assign({}, c, { sid: SID, t: nowMs() }); }, null, false), new Promise((q, j) => setTimeout(() => j(new Error('laiks')), 5000))]); if (r.snapshot.val()) s = r.snapshot.val(); } catch (e) {}
      const same = l && (l.b == null || l.b === ot || l.sid === os); save = same && (l.t || 0) > ot ? l : s; BASE = s.t || 0; if (save === l) dirty = 1; } } else if (l) { save = l; BASE = l.b || l.t || 0; } else return null; return u; }
function saveWatch() { saveRef().on('value', s => { const v = s.val(); if (v && v.sid && v.sid !== SID && (v.t || 0) > BASE) saveLock(); }, () => {}); }
setInterval(() => { if (dirty && performance.now() - lastSave > 3000) flush(); }, 1000);
// capture: jāpaspēj pirms tw-common.js, kas paslēpjot lapu atslēdz savienojumu
addEventListener('pagehide', () => { dirty = 1; flush(); }, true); document.addEventListener('visibilitychange', () => { if (document.hidden) { dirty = 1; flush(); } }, true);
// maciņš uzreiz mainās ekrānā; serverim sūta pa vienai transakcijai, un kamēr tā ceļā, jaunās summas krājas wPend (citādi veca atbilde uz brīdi noņemtu tikko paņemto monētu)
let wPend = 0, wBusy = false; const walletGot = v => { wallet = v + wPend; hudDirty(); };
function walletSend() { if (wBusy || !wPend) return; const d = wPend; wPend = 0; wBusy = true; const end = () => { wBusy = false; walletSend(); }; TW.wallet.add(UID, d).then(v => { walletGot(v); end(); }).catch(e => { if (e && e.message === 'maxretry') { wPend += d; setTimeout(end, 1500); } else end(); }); }
// quiet: 1/true – klusi, tieši tik (atgriezta nauda, stāsta un medaļu balvas); 2 – vienreizēja lielā balva (bez dienas algas likmes); 3 – summa jau izrēķināta ar paid()
const paid = m => TW.earn(m * (1 + (window.tal ? tal('cash') : 0)));
function walletAdd(m, quiet) { m = Math.round(m > 0 && !quiet ? paid(m) : m > 0 && quiet === 2 && window.tal ? m * (1 + tal('cash')) : m); if (!m) return; wallet += m; hudDirty(); if ((!quiet || quiet > 1) && m > 0) { floatTxt('+' + eur(m), '#ffd34d'); sfx('coin'); }
  if (UID) { wPend += m; walletSend(); } else try { localStorage.setItem('paWalletDev', wallet); } catch (e) {} }
// pirkums: pietiek naudas + jautājums (TW.buyOk, tw-common.js); el – poga, ko pēc „Jā” nospiež vēlreiz
const buyOk = (p, name, el, i, o) => !(p > 0) || (canPay(p) && TW.buyOk(p, wallet, name, el, Object.assign({ i }, o)));
function canPay(p) { if (wallet >= p) return true; toast(`💰 Pietrūkst ${eur(p - wallet)}`); sfx('bad'); return false; }
// XP dienas temps: 4000 pilnā apmērā, līdz 10 000 – 40 %, tālāk 5 % → 70. līmenis čaklam spēlētājam 2–3 nedēļās, nevis vienā dienā. save.xd = [diena, cik šodien nopelnīts]
const XPT_ = [[4000, 1], [10000, .4], [Infinity, .05]], xpF = r => { let s = 0, a = 0; for (const [b, k] of XPT_) { if (r <= a) break; s += (Math.min(r, b) - a) * k; a = b; } return s; };
const xpDay = n => { const d = dayKey(); if (!Array.isArray(save.xd) || save.xd[0] !== d) save.xd = [d, 0]; const r = save.xd[1], q = save.xd[1] = Math.round((r + n) * 10) / 10; if (r < 4000 && q >= 4000) TW.note('⭐ Šodien jau daudz iemācījies! Līmeņi tagad aug lēnāk. Rīt atkal pilnā ātrumā.'); return xpF(q) - xpF(r); };
function addXp(n) { const a = levelOf(save.xp).l; save.xp = Math.round((save.xp + xpDay(n * (1 + (window.tal ? tal('xp') : 0)))) * 10) / 10; const b = levelOf(save.xp).l; hudDirty(); persist(); if (b > a) { levelUp(a, b); setTimeout(() => { medals(); if (window.netMe) netMe(); }, 900); } }
function bump(k, n = 1) { save.st[k] = (save.st[k] || 0) + n; persist(); if (window.questEvent) questEvent(k, n); }
function medals() { if (!UID || !window.TWA) return; const S = save.st;
  TWA.sync(UID, { paHarvest: S.harvest, paJobs: S.jobs, paFish: S.fish, paStars: S.stars, paFreed: S.freed, paBoss: S.boss, paPets: save.pets.length, paObby: save.obby, paGoals: S.goals, paLevel: levelOf(save.xp).l, paKm: Math.floor(S.km / 1000), paDepth: save.tun.best, paSocks: typeof sockN === 'function' ? sockN() : 0, paTasks: S.fav || 0, paMini: S.mini || 0 })
    .then(n => n.forEach((m, i) => setTimeout(() => { toast(`🏅 Jauna medaļa!<br><span style="font-size:28px">${m.i}</span> ${TWA.title ? TWA.title(m) : m.t}`); sfx('win'); }, 3600 * i + 1500))).catch(() => {}); }
setInterval(() => { if (UID) medals(); }, 60000);

// ================= Logi un teksti =================
let toastT = 0; function toast(h, ms = 2800) { const t = $('toast'); t.innerHTML = h; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
let banT = 0; function banner(h, ms, go) { if (h && h.slice(0, 2) !== '🎆' && window.slShow && slShow()) return; const b = $('banner'); if (!h) { b.classList.remove('on', 'tap'); return; } b.innerHTML = h; b.classList.add('on'); b.classList.toggle('tap', !!go); b.onclick = go ? () => { b.classList.remove('on', 'tap'); sfx('tick'); go(); } : null; clearTimeout(banT); if (ms) banT = setTimeout(() => b.classList.remove('on', 'tap'), ms); }
let sheetOn = false, onSheetClose = null;
function sheet(h, o = {}) { const s = $('sheet'); s.className = 'sheet' + (o.cls ? ' ' + o.cls : ''); s.innerHTML = (o.noX ? '' : '<button class="xBtn" aria-label="Aizvērt">✕</button>') + h; s.scrollTop = o.keep ? o.keep : 0; $('ov').classList.remove('clr'); $('ov').classList.add('on'); sheetOn = true; onSheetClose = o.onClose || null; if (window.joyReset) joyReset();
  const x = s.querySelector('.xBtn'); if (x) x.onclick = () => { sfx('tick'); closeSheet(); }; return s; }
function closeSheet() { $('ov').classList.remove('on'); sheetOn = false; const f = onSheetClose; onSheetClose = null; if (f) f(); }
// logu var aizvērt, pavelkot to uz leju
{ let y0 = null, x0 = 0, dy = 0; const s = $('sheet'), port = () => innerHeight > innerWidth; s.addEventListener('touchstart', e => { y0 = null; if (e.touches.length > 1 || !port() || s.scrollTop > 0 || s.classList.contains('mapF') || !s.querySelector('.xBtn') || e.target.closest('input,canvas,.wS,.tabs')) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; }, { passive: true }); s.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy < 0 || !s.classList.contains('drag') && Math.abs(e.touches[0].clientX - x0) > Math.abs(dy)) { y0 = null; s.classList.remove('drag'); s.style.transform = ''; return; } if (dy > 8) { s.classList.add('drag'); s.style.transform = `translateY(${dy - 8}px)`; } }, { passive: true }); const end = () => { if (y0 == null) return; y0 = null; s.classList.remove('drag'); s.style.transform = ''; if (dy > 110 && sheetOn) s.querySelector('.xBtn').click(); }; s.addEventListener('touchend', end); s.addEventListener('touchcancel', () => { dy = 0; end(); }); }
function floatTxt(t, c = '#fff') { const d = document.createElement('div'); d.className = 'flt'; d.textContent = t; d.style.color = c; d.style.left = 50 + rnd(-6, 6) + '%'; $('fx').appendChild(d); setTimeout(() => d.remove(), 1300); }
let bigAt = 0; /* lielie uzraksti rindā, nevis viens otram pa virsu */ function bigTxt(t) { const n = performance.now(), cd = String(t).length < 2 /* atskaite 3-2-1 */, w = cd ? 0 : Math.min(4800, Math.max(0, bigAt - n)); bigAt = n + w + (cd ? 900 : 1600); const f = () => { $('fx').querySelectorAll('.big1').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'big1'; d.innerHTML = t; $('fx').appendChild(d); setTimeout(() => d.remove(), 2200); }; if (w) setTimeout(f, w); else f(); }

// ================= Skaņa =================
let FXV = 1; try { FXV = +(localStorage.getItem('paFx') ?? 1); } catch (e) {}
let AC = null;
function audioInit() { if (window.TWRadio) TWRadio.start(); if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function tone(f0, f1, d, type = 'sine', vol = .1, delay = 0) { if (!AC || !FXV) return; const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + d);
  g.gain.setValueAtTime(Math.max(.0011, vol * FXV), t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + d + .05); }
function noise(d, vol, f0, delay = 0) { if (!AC || !FXV) return; const t0 = AC.currentTime + delay, n = AC.createBuffer(1, Math.floor(AC.sampleRate * d), AC.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
  const s = AC.createBufferSource(); s.buffer = n; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = f0; const g = AC.createGain(); g.gain.value = vol * FXV; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t0); }
const SFX = { tick: () => tone(900, 1200, .06, 'sine', .07), bad: () => tone(300, 200, .28, 'triangle', .1), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .25, 'triangle', .1, i * .1)), coin: () => { tone(988, 988, .08, 'square', .04); tone(1319, 1319, .2, 'square', .04, .08); },
  jump: () => tone(260, 520, .16, 'sine', .08), step: () => noise(.05, .05, 700), land: () => noise(.1, .12, 500), pop: () => tone(500, 900, .09, 'triangle', .1), plant: () => { noise(.12, .18, 900); tone(300, 420, .1, 'sine', .06); }, water: () => { noise(.4, .12, 2600); },
  harvest: () => { tone(500, 900, .1, 'triangle', .1); tone(900, 1300, .12, 'triangle', .08, .08); }, shoot: () => tone(700 + Math.random() * 120, 260, .09, 'triangle', .045), splat: () => { noise(.12, .14, 1400); tone(300, 160, .1, 'sine', .06); }, hurt: () => { tone(220, 110, .25, 'sawtooth', .07); }, splash: () => { noise(.6, .3, 1800); },
  horn: () => { tone(420, 420, .16, 'square', .035); tone(420, 420, .2, 'square', .035, .22); }, kick: () => { tone(160, 70, .12, 'triangle', .2); noise(.06, .15, 1500); }, reel: () => { for (let i = 0; i < 5; i++) tone(1400, 1300, .03, 'square', .025, i * .05); }, star: () => [880, 1175, 1568].forEach((f, i) => tone(f, f, .18, 'sine', .09, i * .07)), whoosh: () => noise(.45, .18, 1700), boss: () => [160, 130, 100].forEach((f, i) => tone(f, f * .8, .5, 'sawtooth', .08, i * .25)) };
function sfx(k) { if (AC && SFX[k]) try { SFX[k](); } catch (e) {} }

// ================= Renderētājs =================
let W = innerWidth, H = viewH();
const renderer = new T3.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });

renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
// ---- gaiss: migla debesu krāsā (biezāka pie zemes, silta pret sauli), ēnu malas izgaist, krāsas drusku sulīgākas ----
// AIR.d – saules virziens, AIR.c – saules puses miglas krāsa, AIR.k – [migla sākas (m), blīvums, 1 / augstums, saules spīdums], AIR.m – [laiks (jūras viļņiem), brīvs]. Float32Array: visi materiāli dala vienu un to pašu.
const AIR = { d: new Float32Array([0, 1, 0]), c: new Float32Array([1, .95, .8]), k: new Float32Array([26, 0, .06, 0]), m: new Float32Array([0, 0]), hz: .003 };
{ for (const k in T3.ShaderLib) { const u = T3.ShaderLib[k].uniforms; if (u && u.fogColor) { u.airD = { value: AIR.d }; u.airC = { value: AIR.c }; u.airK = { value: AIR.k }; u.airM = { value: AIR.m }; } }
  const C = T3.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vAir = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor, airD, airC; uniform vec4 airK; uniform vec2 airM; varying vec3 vAir; uniform float fogNear, fogFar;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
  { float aD = length(vAir), aH = max(0., cameraPosition.y + vAir.y), aF = smoothstep(fogNear, fogFar, aD), aZ = (1. - exp(-max(0., aD - airK.x) * airK.y)) * exp(-aH * airK.z); float aS = pow(max(0., dot(vAir / max(aD, .001), airD)), 6.) * airK.w;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, airC, aS), 1. - (1. - aF) * (1. - aZ)); }
#endif`;
  const end = 'return shadow;\n\t}', P_ = C.shadowmap_pars_fragment, i = P_.indexOf(end, P_.indexOf('float getShadow(')); if (i > 0) C.shadowmap_pars_fragment = P_.slice(0, i) + 'vec2 eS = abs(shadowCoord.xy - .5) * 2.; return mix(shadow, 1., smoothstep(.82, .98, max(eS.x, eS.y)));\n\t}' + P_.slice(i + end.length);
  C.tonemapping_fragment = C.tonemapping_fragment.replace('toneMapping( gl_FragColor.rgb );', 'toneMapping( gl_FragColor.rgb ); gl_FragColor.rgb = max(vec3(0.), mix(vec3(dot(gl_FragColor.rgb, vec3(.3, .59, .11))), gl_FragColor.rgb, 1.16));'); }
const scene = new T3.Scene(); scene.background = new T3.Color(0x8fd0ff); scene.fog = new T3.Fog(0xbfe3ff, 105, 300);
const camera = new T3.PerspectiveCamera(60, 1, .2, 420);
const hemi = new T3.HemisphereLight(0xeaf6ff, 0x8a9a6a, .9); scene.add(hemi);
const sun = new T3.DirectionalLight(0xfff1d6, 1.1); scene.add(sun, sun.target);
const SHR = 36, SHN = matchMedia('(pointer:coarse)').matches ? 1536 : 2048; /* ēnas ap spēlētāju: rādiuss (m) un izšķirtspēja */ sun.shadow.mapSize.set(SHN, SHN); { const c = sun.shadow.camera; c.left = -SHR; c.right = SHR; c.top = SHR; c.bottom = -SHR; c.near = 10; c.far = 220; } sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
renderer.shadowMap.type = T3.PCFSoftShadowMap;
function setGfx(hi) { OPT.gfx = hi; renderer.shadowMap.enabled = hi; sun.castShadow = hi; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }
function resize() { W = innerWidth; H = viewH(); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < H ? 68 : 56; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); setInterval(() => { if (innerWidth !== W || viewH() !== H) resize(); }, 1000);
// izšķirtspēja: kopīgais asuma sargs (tw-common.js)
const DYN = twSharp({ set: pr => { renderer.setPixelRatio(pr); resize(); }, low: () => OPT.gfx && (setGfx(false), () => setGfx(true)) }); renderer.setPixelRatio(DYN.pr);

// ================= Ģeometriju cepšana: daudzas detaļas → viens zīmējums =================
const lin = h => new T3.Color(h).convertSRGBToLinear();
const m4 = new T3.Matrix4(), q0 = new T3.Quaternion(), e0 = new T3.Euler(), v3 = new T3.Vector3(), v4 = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0);
const TRS = (p, r, s) => new T3.Matrix4().compose(new T3.Vector3(p[0], p[1], p[2]), new T3.Quaternion().setFromEuler(new T3.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), Array.isArray(s) ? new T3.Vector3(s[0], s[1], s[2]) : new T3.Vector3(s || 1, s || 1, s || 1));
// Batch krāj ģeometrijas (pozīcija, normāle, uv, krāsa) un beigās dod vienu BufferGeometry
class Batch { constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.n = 0; }
  add(g, mx, color, uvFix, lit) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, gc = g.attributes.color, nm = new T3.Matrix3().getNormalMatrix(mx), c = color == null ? null : color.isColor ? color : lin(color), b = this.n;
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(mx); this.P.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.N.push(v3.x, v3.y, v3.z);
      if (uvFix && u) { const w = uvFix(u.getX(i), u.getY(i)); this.U.push(w[0], w[1]); } else if (lit) this.U.push(WLIT[0], WLIT[1]); else this.U.push(WHITE[0], WHITE[1]);
      if (gc) this.C.push(gc.getX(i) * (c ? c.r : 1), gc.getY(i) * (c ? c.g : 1), gc.getZ(i) * (c ? c.b : 1)); else if (c) this.C.push(c.r, c.g, c.b); else this.C.push(1, 1, 1); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(g.index.getX(i) + b); else for (let i = 0; i < p.count; i++) this.I.push(i + b);
    this.n += p.count; return this; }
  geo() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return g; } }
const flat = g => { const x = g.index ? g.toNonIndexed() : g; x.computeVertexNormals(); return x; };
const G = { box: new T3.BoxGeometry(1, 1, 1), cyl: new T3.CylinderGeometry(1, 1, 1, 12), cyl6: flat(new T3.CylinderGeometry(1, 1, 1, 6)), cone: new T3.ConeGeometry(1, 1, 12), cone4: flat(new T3.ConeGeometry(1, 1, 4)), cone6: flat(new T3.ConeGeometry(1, 1, 6)), sph: new T3.SphereGeometry(1, 14, 10), ico: flat(new T3.IcosahedronGeometry(1, 1)), ico0: flat(new T3.IcosahedronGeometry(1, 0)), tor: new T3.TorusGeometry(1, .22, 8, 20), dome: new T3.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  prism: (() => { const s = new T3.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath(); return flat(new T3.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5)); })() };
// īsraksts modeļiem no pamatformām: [forma, krāsa, [x,y,z], izmērs, [rotācija]]
const bake = parts => { const b = new Batch(); parts.forEach(([g, c, p, s, r]) => b.add(typeof g === 'string' ? G[g] : g, TRS(p || [0, 0, 0], r, s), c)); return b.geo(); };
// kopīgā tekstūra: kreisā puse – KayKit pilsēta, labā – KayKit mežs, apakšējais stūris – balts (krāsai no virsotnēm)
const WHITE = [.998, .002], WLIT = [.998, .0092]; // WLIT – balts punkts logiem, kas naktī spīd
 const uvCity = (u, v) => [u * .5, v], uvForest = (u, v) => [.5 + u * .5, v];
const ATLAS = new T3.Texture(); ATLAS.encoding = T3.sRGBEncoding; ATLAS.flipY = false; ATLAS.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
/* VCI – tikai instancēm ar setColorAt (r128 nedrīkst vienu materiālu dalīt ar parastām mēģēm) */ const VCI = new T3.MeshLambertMaterial({ vertexColors: true }); const NIGHTU = { value: 0 }, SNOWU = { value: 0 }, MAT = new T3.MeshLambertMaterial({ map: ATLAS, vertexColors: true }), VC = new T3.MeshLambertMaterial({ vertexColors: true }), VCT = new T3.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false });
// naktī daļa logu iedegas (KayKit stikla krāsas laukums atlantā + WLIT logi)
const CAU = { value: camera.position }, PLU = { value: new T3.Vector3() }; MAT.onBeforeCompile = s => { s.uniforms.uN = NIGHTU; s.uniforms.uSnow = SNOWU; s.uniforms.uPl = PLU; s.uniforms.uCa = CAU; s.vertexShader = 'varying vec3 vWP; varying vec3 vWQ; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = position; vWQ = (modelMatrix * vec4(position, 1.)).xyz; vWN = normal;'); s.fragmentShader = 'varying vec3 vWP; varying vec3 vWQ; varying vec3 vWN; uniform float uN, uSnow; uniform vec3 uPl, uCa;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 // koku lapotne starp kameru un spēlētāju izgaist (kamera nekad nav „kokā”); meža faktūra = atlanta labā puse
 if (vUv.x > .5 && vUv.x < .99) { vec3 ab = uPl - uCa; float q = dot(vWP - uCa, ab) / dot(ab, ab); if (q < .92) { float r = length(vWP - uCa - ab * q); if (r < 1.7 || (r < 2.3 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.)) discard; } }
  // tas pats ar markīzēm, jumtiņiem un stabiem virs galvas: kamera tos neredz kā šķērsli, tāpēc tie izgaist
  if (vWQ.y > uPl.y + .55) { vec3 ab = uPl - uCa; float q = dot(vWQ - uCa, ab) / dot(ab, ab); if (q > 0. && q < .95) { float r = length(vWQ - uCa - ab * q), R = .9 + 1.1 * q; if (r < R || (r < R + .5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.)) discard; } }
  { float up = abs(normalize(vWN).y); diffuseColor.rgb *= 1. - .34 * (1. - smoothstep(.0, 1.5, vWP.y)) * (1. - smoothstep(.3, .7, up)); } // sienas pie zemes tumšākas
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .88, 1.), uSnow * smoothstep(.6, .9, normalize(vWN).y) * (vWP.y < .16 ? (all(lessThan(abs(vWP.xz - vec2(120., 202.)), vec2(30.1, 20.1))) || all(lessThan(abs(vWP.xz - 48.), vec2(15.6))) ? .1 : .62) : .94)); // futbola laukumi notīrīti; ziemā – sniegs uz visa, kas skatās augšup`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if ((vUv.x < .125 && vUv.y > .75) || (vUv.x > .99 && vUv.y > .0075 && vUv.y < .013)) { float h = fract(sin(dot(floor(vWP * vec3(.5, .4, .5)), vec3(12.98, 78.23, 37.71))) * 43758.545); totalEmissiveRadiance += mix(vec3(.95, .5, .12), vec3(.9, .66, .3), h) * uN * step(.42, h); }`); };
const mesh = (g, m, sh = true) => { const o = new T3.Mesh(g, m || VC); o.castShadow = sh; o.receiveShadow = true; return o; };
const glow = (c, o) => new T3.MeshBasicMaterial(Object.assign({ color: lin(c) }, o || {}));
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
// uzraksts 3D pasaulē
function signTex(txt, o = {}) { return canvasTex(o.w || 512, o.h || 128, (g, w, h) => { if (o.bg) { g.fillStyle = o.bg; g.beginPath(); const r = o.r ?? 24; g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill(); if (o.bd) { g.lineWidth = 10; g.strokeStyle = o.bd; g.stroke(); } }
  const L = txt.split('\n'); let s = o.s || h * .62 / L.length; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${s}px system-ui,sans-serif`; const mw = Math.max(...L.map(x => g.measureText(x).width)); if (mw > w * .92) { s *= w * .92 / mw; g.font = `900 ${s}px system-ui,sans-serif`; }
  L.forEach((l, i) => { const y = h / 2 + (i - (L.length - 1) / 2) * s * 1.12; if (o.ol) { g.lineWidth = s * .16; g.lineJoin = 'round'; g.strokeStyle = o.ol; g.strokeText(l, w / 2, y); } g.fillStyle = o.c || '#fff'; g.fillText(l, w / 2, y); }); }); }
function signMesh(txt, w, h, o = {}) { const t = signTex(txt, Object.assign({ w: 512, h: Math.round(512 * h / w) }, o)); const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 })); if (o.two) { const b = new T3.Mesh(m.geometry, m.material); b.rotation.y = Math.PI; m.add(b); } /* no aizmugures arī lasāms, nevis spoguļrakstā */ return m; }

// ================= Modeļi =================
const V = '1', KK = {}, PPL = {};
const getGLB = u => new Promise(r => new T3.GLTFLoader().load(u, r, undefined, () => r(null)));
const imgLoad = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
async function loadModels(prog) {
  const [c, t, p] = await Promise.all([getGLB('../atra-palidziba/models/kk/city.glb?v=1'), getGLB('../atra-palidziba/models/kk/trees.glb?v=1'), getGLB('../rampa/models/bgpeople.glb?v=1')]); prog(.6);
  let ci = null, ti = null; const grab = (g, k) => { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.computeBoundingBox(); KK[o.name.replace(/\.\d+$/, '')] = { geo, w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z, uv: k }; const im = o.material.map && o.material.map.image; if (k === uvCity) ci = ci || im; else ti = ti || im; }); };
  if (c) grab(c, uvCity); if (t) grab(t, uvForest);
  if (p) p.scene.traverse(o => { if (!o.isMesh) return; let g = o.geometry; if (!g.attributes.normal) g = flat(g); PPL[o.name] = g; });
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 2048, 1024); if (ci) g.drawImage(ci, 0, 0, 1024, 1024); if (ti) g.drawImage(ti, 1024, 0, 1024, 1024); g.fillStyle = '#fff'; g.fillRect(2032, 0, 16, 12); ATLAS.image = cv; ATLAS.needsUpdate = true; prog(.75);
}
// dators: parastais peles ritenītis ritina arī horizontālās rindas (kartes kartītes, filtri, frāzes)
{ let t = 0; document.addEventListener('wheel', e => { if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; let n = e.target; while (n && n !== document.body && !(n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX))) n = n.parentElement; if (!n || n === document.body || n.scrollHeight > n.clientHeight + 4) return; if (n.id !== 'kmS') { n.scrollLeft += e.deltaY; return; } if (e.timeStamp - t < 160) return; t = e.timeStamp; n.scrollBy({ left: Math.sign(e.deltaY) * (n.firstElementChild ? n.firstElementChild.offsetWidth + 10 : 280), behavior: 'smooth' }); }, { passive: true }); }
