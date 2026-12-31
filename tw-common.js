// Kopīgās funkcijas visām lapām: lomas (admins / moderatori), iesaukas, tiešsaiste.
// Lomas nosaka pēc konta (uid), nevis pēc vārda – tāpēc ar iesauku nevar uzdoties par adminu.
(function(){
  const TW = window.TW = { adminUid: null, admins: {}, mods: {}, off: 0 };
  // Ikonas (emocijzīmes): Windows fontā daudz jaunāko zīmju nav (tukšs kvadrātiņš), karogi ir burti un daļa ir melnbalta. Tur (un vecā Android) ielādē savu fontu
  // fonts/ikonas.woff2 (Noto Color Emoji apakškopa; pēc jaunu zīmju pielikšanas palaist fonts/build.py). Apple ierīces nemaina. Pārbaudei jebkur: ?ikonas=1. TW.emo = solījums, kad fonts gatavs.
  TW.emo = Promise.resolve();
  // Pirkuma jautājums visās spēlēs: if (!TW.buyOk(cena, maciņš, 'Nosaukums', poga, { i: '🥤', quiet })) return; – pirmajā reizē parāda logu un atgriež false,
  // pēc „Jā” pati vēlreiz nospiež to pašu pogu, un tad atgriež true (+ mazs konfeti). Naudas pietiekamību spēle pārbauda pati PIRMS šī.
  let bOk = null; const bEsc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), bEur = n => '€' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  TW.buyOk = (p, have, name, el, o = {}) => { if (!(p > 0)) return true; if (bOk && bOk.el === el && bOk.p === p) { bOk = null; if (!o.quiet) setTimeout(TW.confetti, 30); return true; }
    if (document.getElementById('twBuy')) return false; const en = window.TW_LANG === 'en', d = document.createElement('div'); d.id = 'twBuy'; d.setAttribute('data-notr', ''); d.setAttribute('role', 'dialog');
    d.innerHTML = `<style>#twBuy{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(8,12,34,.3);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:manipulation}#twBuy>div{width:min(272px,100%);max-height:calc(100vh - 16px);overflow:auto;background:#fff;color:#1b2140;border-radius:20px;padding:12px;box-shadow:0 10px 34px rgba(0,0,0,.36);animation:twBu .16s ease-out}@keyframes twBu{from{transform:scale(.88);opacity:0}}#twBuy h3{display:flex;gap:9px;align-items:center;margin:0;font-size:16px;font-weight:800;line-height:1.2;color:#1b2140;text-align:left;text-transform:none;letter-spacing:0}#twBuy i{font-style:normal;font-size:26px;line-height:1;flex:none}#twBuy p{display:flex;justify-content:space-between;gap:8px;margin:8px 0 10px;padding:0 2px;font-size:14.5px;line-height:1.25;color:#4a5275}#twBuy p b{color:#1b2140;white-space:nowrap}#twBuy p u{text-decoration:none}#twBuy p u+u b{color:#0f7f44}#twBuy span{display:flex;gap:8px}#twBuy button{all:unset;box-sizing:border-box;flex:1;min-height:44px;border-radius:13px;font-weight:800;font-size:16px;cursor:pointer;text-align:center;background:#e6eaf7;color:#3a4266}#twBuy button.y{flex:1.5;background:#1fb866;color:#fff}#twBuy button:focus-visible{outline:3px solid #ffb800}</style><div><h3><i>${o.i || '🛒'}</i>${bEsc(o.q || (en ? 'Buy ' : 'Pirkt: ') + name + '?')}</h3><p><u>${en ? 'Price' : 'Cena'} <b>${bEur(p)}</b></u><u>${en ? 'You keep' : 'Tev paliks'} <b>${bEur(have - p)}</b></u></p><span><button class="n">${en ? 'No' : 'Nē'}</button><button class="y">${bEsc(o.y || (en ? 'Yes, buy!' : 'Jā, pērku!'))}</button></span></div>`;
    const t1 = performance.now(), stop = e => e.stopPropagation(), key = e => { if (e.key === 'Escape') { e.preventDefault(); end(0); } e.stopPropagation(); }, end = y => { d.remove(); removeEventListener('keydown', key, true); if (y) { bOk = { el, p }; el.click(); bOk = null; } };
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel'].forEach(t => d.addEventListener(t, stop, { passive: true })); d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d || e.target.className === 'n') end(0); else if (e.target.className === 'y' && performance.now() - t1 > 250 /* ne ar dubultklikšķi */) end(1); }); addEventListener('keydown', key, true); document.body.appendChild(d); d.querySelector('.y').focus({ preventScroll: true }); return false; };
  // Dienas alga (kopīga visām spēlēm šajā ierīcē): pirmie €500 pilnā apmērā, līdz €1800 – puse, tālāk desmitā daļa. Tad auto ar uzlabojumiem prasa ap nedēļu, viss lielais – 2–3 nedēļas.
  // Spēle balvu izmaksā ar TW.earn(m) → cik tiešām iedot (centi krājas nākamajai reizei); see = 1 – tikai apskatīt. Vienreizējas balvas un atgrieztu naudu caur šo nelaiž.
  const PAYT = [[500, 1], [1800, .5], [Infinity, .1]], payF = r => { let s = 0, a = 0; for (const [b, k] of PAYT) { if (r <= a) break; s += (Math.min(r, b) - a) * k; a = b; } return s; };
  TW.payTiers = PAYT; TW.earn = (m, see) => { m = Math.round(m || 0); if (m <= 0) return m; let u = 'viesis', o = null; try { u = firebase.auth().currentUser.uid; } catch (e) {} const K = 'twAlga:' + u, d = new Date(Date.now() + (TW.off || 0)).toLocaleDateString('sv'); try { o = JSON.parse(localStorage.getItem(K)); } catch (e) {} if (!o || o.d !== d) o = { d, r: 0, c: 0 };
    const x = payF(o.r + m) - payF(o.r) + o.c, p = Math.floor(x + 1e-6); if (see) return p; const t = r => r < PAYT[0][0] ? 0 : r < PAYT[1][0] ? 1 : 2, t0 = t(o.r); o.r += m; o.c = Math.max(0, x - p); try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} const t1 = t(o.r); if (t1 > t0) TW.note(window.TW_LANG === 'en' || document.documentElement.lang === 'en' ? (t1 === 1 ? '🌙 You earned a lot today! Jobs now pay half. Full pay again tomorrow.' : '🌙 The bank is almost empty today. Full pay again tomorrow!') : t1 === 1 ? '🌙 Šodien jau esi nopelnījis daudz! Tagad maksā uz pusi mazāk. Rīt atkal pilna alga.' : '🌙 Bankā šodien palicis pavisam maz. Rīt atkal būs pilna alga!'); return p; };
  TW.note = s => { const o = document.getElementById('twNote'); if (o) o.remove(); const e = document.createElement('div'); e.id = 'twNote'; e.setAttribute('role', 'status'); e.textContent = s; e.style.cssText = 'position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482000;width:max-content;max-width:min(340px,calc(100vw - 32px));box-sizing:border-box;padding:11px 16px;border-radius:18px;background:#1b2140;color:#fff;font:800 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;box-shadow:0 8px 26px rgba(0,0,0,.4);pointer-events:none'; document.body.appendChild(e); setTimeout(() => e.remove(), 6000); };
  TW.confetti = () => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, C = ['#ff4d6d', '#ffd34d', '#5ee07a', '#4fc3f7', '#b06bff', '#ff9f1a']; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483001';
    const P = Array.from({ length: 46 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.3, v = 260 + Math.random() * 330; return { x: W / 2, y: H * .52, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, w: (Math.random() - .5) * 14, s: 5 + Math.random() * 5, c: C[i % 6] }; }); document.body.appendChild(c); let t0 = 0, l = 0;
    const f = t => { t0 = t0 || t; const dt = Math.min(.04, (t - (l || t)) / 1000), k = (t - t0) / 1300; l = t; if (k >= 1) { c.remove(); return; } g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, (1 - k) * 2.2); for (const p of P) { p.vy += 760 * dt; p.vx *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2 * Math.abs(Math.cos(p.r * 1.7)), p.s, p.s * .6 * Math.abs(Math.cos(p.r * 1.7)) + 1); g.restore(); } requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => c.remove(), 2600); };
  try {
    const miss = () => { const px = t => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.font = '18px sans-serif'; g.fillText(t, 1, 19); return c.toDataURL(); }; return px('\u{1FABF}') === px('\u{1FFFD}'); };
    const ua = navigator.userAgent, base = document.currentScript.src.replace(/tw-common\.js.*$/, '');
    if (window.FontFace && window.CSS && CSS.supports('font-tech(color-COLRv1)') && (/[?&]ikonas=1/.test(location.search) || /Windows/.test(ua) || (/Android/.test(ua) && miss()))) {
      const f = new FontFace('TWIkonas', `url(${base}fonts/ikonas.woff2?v=1) format("woff2")`, { display: 'swap', unicodeRange: 'U+200D,U+20E3,U+2197-2198,U+2328,U+23E9-23EA,U+23F0,U+23F3,U+25AB,U+2601,U+2603-2604,U+2615,U+261D,U+2620,U+2640,U+2693,U+2696,U+26A0-26A1,U+26AA-26AB,U+26BD,U+26C4,U+26CF,U+26D1,U+26F0-26F2,U+26F8,U+26FD,U+2705,U+270A-270D,U+2728,U+274C,U+2753-2754,U+2757,U+2764,U+2795,U+2B50,U+FE0F,U+1F17F,U+1F195,U+1F198,U+1F1E7,U+1F1EC,U+1F1F1,U+1F1FB,U+1F300,U+1F303,U+1F305-1F306,U+1F308,U+1F30A-1F30D,U+1F310,U+1F319,U+1F31F-1F320,U+1F324,U+1F327-1F328,U+1F32C-1F32D,U+1F331-1F333,U+1F335-1F337,U+1F33B,U+1F33D-1F340,U+1F344-1F345,U+1F349,U+1F34B-1F350,U+1F353-1F356,U+1F35E,U+1F366-1F367,U+1F369-1F36C,U+1F36F-1F370,U+1F372-1F373,U+1F375,U+1F379-1F37A,U+1F37D,U+1F37F,U+1F381-1F38A,U+1F392-1F393,U+1F396-1F397,U+1F3A2-1F3A5,U+1F3A7-1F3AA,U+1F3AC-1F3AF,U+1F3B2,U+1F3B5-1F3B6,U+1F3B8-1F3B9,U+1F3C0-1F3C1,U+1F3C3-1F3C7,U+1F3CA,U+1F3CD-1F3CE,U+1F3D0,U+1F3D2,U+1F3D7-1F3D9,U+1F3DB,U+1F3DD,U+1F3E0-1F3E2,U+1F3E5-1F3E6,U+1F3E8,U+1F3EB,U+1F3F0,U+1F3F4-1F3F5,U+1F3F9,U+1F400,U+1F408-1F40A,U+1F40C,U+1F411,U+1F413-1F415,U+1F419-1F41A,U+1F41C-1F420,U+1F425-1F427,U+1F42E,U+1F430-1F432,U+1F436,U+1F438,U+1F43C,U+1F43E,U+1F440-1F441,U+1F444,U+1F446-1F447,U+1F449,U+1F44B-1F44F,U+1F451,U+1F455-1F457,U+1F45F,U+1F462,U+1F464-1F465,U+1F467-1F469,U+1F46B,U+1F46E,U+1F474-1F475,U+1F477,U+1F479,U+1F47B,U+1F47D,U+1F483,U+1F485,U+1F487-1F48A,U+1F48C-1F48E,U+1F493,U+1F496,U+1F49A-1F49B,U+1F4A0-1F4A1,U+1F4A4-1F4AC,U+1F4AF-1F4B0,U+1F4B3,U+1F4B6,U+1F4B8,U+1F4BA,U+1F4BE,U+1F4C1,U+1F4C4-1F4C5,U+1F4C8,U+1F4CA-1F4CD,U+1F4CF-1F4D0,U+1F4D6,U+1F4DA,U+1F4DC-1F4DE,U+1F4E1,U+1F4E4,U+1F4E6-1F4E7,U+1F4F1-1F4F2,U+1F4F7-1F4F8,U+1F4FA-1F4FB,U+1F4FF,U+1F501,U+1F504,U+1F507,U+1F50A,U+1F50C-1F50E,U+1F511-1F514,U+1F522,U+1F524-1F529,U+1F52C-1F52E,U+1F534-1F535,U+1F557,U+1F559,U+1F56F,U+1F573,U+1F575-1F577,U+1F579-1F57A,U+1F58C-1F58D,U+1F590,U+1F5A4,U+1F5BC,U+1F5C3-1F5C4,U+1F5D1,U+1F5D3,U+1F5FA,U+1F5FC,U+1F5FF-1F602,U+1F604-1F605,U+1F607-1F60B,U+1F60E-1F610,U+1F616,U+1F61B-1F61D,U+1F61F-1F620,U+1F622-1F624,U+1F62C-1F62E,U+1F630,U+1F633-1F635,U+1F642-1F643,U+1F647-1F648,U+1F64B-1F64C,U+1F64F,U+1F680-1F682,U+1F684-1F687,U+1F689,U+1F68C,U+1F691,U+1F693,U+1F695,U+1F697,U+1F699-1F69A,U+1F69C,U+1F6A4,U+1F6A7-1F6AB,U+1F6B2,U+1F6B4,U+1F6B6,U+1F6B8,U+1F6BD,U+1F6BF,U+1F6C1,U+1F6CB,U+1F6CD,U+1F6CF,U+1F6D1-1F6D2,U+1F6D7,U+1F6DE,U+1F6E0-1F6E4,U+1F6E9,U+1F6EB-1F6EC,U+1F6F4-1F6F5,U+1F6F7,U+1F6F9,U+1F6FB-1F6FC,U+1F7E0-1F7E3,U+1F7E5-1F7EB,U+1F90F,U+1F911,U+1F914,U+1F916-1F917,U+1F919,U+1F91D,U+1F922,U+1F927-1F928,U+1F92A-1F92B,U+1F92D-1F92F,U+1F932,U+1F937-1F939,U+1F941,U+1F944-1F945,U+1F947-1F949,U+1F94B,U+1F94F-1F950,U+1F954-1F955,U+1F957,U+1F95A-1F95B,U+1F95E,U+1F962-1F964,U+1F966,U+1F969,U+1F96B-1F96D,U+1F971,U+1F973,U+1F975,U+1F977,U+1F97E,U+1F980,U+1F984-1F98A,U+1F993-1F994,U+1F996,U+1F998,U+1F99F,U+1F9AA,U+1F9B4-1F9B8,U+1F9BA,U+1F9C3,U+1F9C8,U+1F9CA-1F9CB,U+1F9CD,U+1F9D1-1F9D2,U+1F9D7-1F9DA,U+1F9E0,U+1F9E3,U+1F9E5-1F9E6,U+1F9E9-1F9EA,U+1F9ED-1F9EE,U+1F9F0-1F9F4,U+1F9F6,U+1F9F8-1F9FD,U+1FA78-1FA7A,U+1FA80-1FA82,U+1FA90-1FA91,U+1FA96,U+1FA99-1FA9A,U+1FA9C-1FA9F,U+1FAA1,U+1FAA3,U+1FAA5,U+1FAAA,U+1FAB2,U+1FAB4-1FAB6,U+1FABD,U+1FABF-1FAC1,U+1FAD6-1FAD7,U+1FAE3,U+1FAE7,U+1FAF1,U+1FAF3,U+1FAF5,U+1FAF8' });
      document.fonts.add(f); TW.emo = Promise.race([f.load().catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
      const st = document.createElement('style'); st.textContent = '*:not(#ptI):not(u){font-family:TWIkonas,ui-rounded,system-ui,"Segoe UI",sans-serif!important}html{scrollbar-color:#8a90a866 transparent}'; document.head.appendChild(st);
      // kanvās: tas pats fonts priekšā jebkuram ctx.font
      const P = CanvasRenderingContext2D.prototype, d = Object.getOwnPropertyDescriptor(P, 'font');
      Object.defineProperty(P, 'font', { configurable: true, enumerable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, /TWIkonas/.test(v) ? v : String(v).replace(/(\d(?:px|em|rem|pt)(?:\/[\d.]+\w*)?)\s+/, '$1 TWIkonas,')); } });
    }
  } catch (e) {}
  // Pilnais redzamais augstums. iOS „no sākuma ekrāna” (standalone) innerHeight / height:100% neietver apakšējo drošo zonu
  // (mājas indikatoru) → spēles kanva par īsu, apakšā tukša josla. TW.viewH() + CSS mainīgais --twH (atjauno pie resize/pagrieziena).
  const standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  TW.viewH = () => { let h = innerHeight;
    if (standalone()) { const land = innerWidth > innerHeight, sh = land ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); if (sh > h && sh - h < 140) h = sh; }
    return Math.round(h); };
  // iPad „no sākuma ekrāna”: iPadOS mēdz ziņot augšējo drošo zonu 0 un innerHeight īsāku par statusa joslu → HUD paliek zem pulksteņa. --twT = trūkstošā augša (tikai pasaule/, kur to lieto).
  const padTop = () => { const el = document.documentElement; if (!/\/pasaule\//.test(location.pathname) || !standalone() || Math.min(screen.width, screen.height) < 700 || !document.body) return; const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)'; document.body.appendChild(p); const t = p.offsetHeight; p.remove(); const d = TW.viewH() - innerHeight; if (t < 15) { el.style.setProperty('--twT', clampT(d) + 'px'); el.style.overflow = 'visible'; document.body.style.overflow = 'visible'; if (scrollY) scrollTo(0, 0); } else el.style.removeProperty('--twT'); };
  const clampT = d => d >= 15 && d <= 60 ? d : 24;
  let twH0 = 0; const setTwH = () => { padTop(); const h = TW.viewH(); if (h !== twH0) { twH0 = h; document.documentElement.style.setProperty('--twH', h + 'px'); } };
  setTwH(); setInterval(setTwH, 1000); addEventListener('resize', setTwH); addEventListener('orientationchange', () => setTimeout(setTwH, 300)); if (window.visualViewport) visualViewport.addEventListener('resize', setTwH);
  const db = firebase.database();
  // ---- pieklājības filtrs (viens visiem): čuksti (TW.clean → ★★★), iesaukas un lietotājvārdi (TW.badName) ----
  // EX – tikai vesels vārds (lai „Episks”, „Sudrabs”, „Kakao”, „kucēns” paliek), ST – vārda sākums, IN – jebkur iesaukā
  const wN = w => w.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), wL = w => /\p{L}/u.test(w) ? w.replace(/[013457@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' })[c]) : w, wC = w => w.replace(/(.)\1+/gu, '$1');
  const EX = 'sex seks sekss seksa seksu seksam dick dicks fuck shit bitch suka huj hui xuj bla ble blja blag blags blad blat bliat pis pist pisa pisas pisies pisties pisiens pisam pisat pisos pizd pidars pidar pederasts mauka maukas mauku maukam pimpis pimpi pimpja pimpim kuce kuces kucei kuci kucu kucem idiots debils dirsa dirsu suds suda sudi sudu sudus sudam sudiem sudos kaka kakas penis vagina nahuj nahui cunt twat cock pussy slut whore rape kys dumjs dumja stulbs stulba бля сука суки суку жопа жопу ебля хуй'.split(' ').map(wN);
  const ST = 'fuck fuk shit bitch porn seksig seksual sexy sexi pizd penis dirs nahu huij hujn bljad blyat bljat bladj pidor pidar pider pedik nigg wank cunt debil kretin idiot sukas sudig ebat jeba jebi jebal ebal motherf dickh asshol mudak хуе хуё хуя хуи пизд бляд блят ебат ебан ебал ебуч ёбан сучк сучар пидор пидар мудак говн залуп гандон шлюх дебил'.split(' ').map(wN);
  const IN = 'fuck shit bitch porn nigg cunt dick sex nazi hitler pizd pidar pidor bljad blyat nahuj idiot debil mulkis mulke хуй пизд бляд сука пидор пидар'.split(' ').map(wN);
  const OKW = /^(kaķa|kuču|fuksij\p{L}*)$/iu, wBad = w => { if (OKW.test(w.normalize('NFC'))) return false; const n = wN(w), l = wL(n); return [n, l, wC(l)].some((v, i) => EX.some(x => v === x && (i < 2 || x.length > 3)) || ST.some(x => v.startsWith(x))); };
  TW.clean = t => String(t || '').replace(/[\p{L}\p{N}@$]+/gu, w => wBad(w) ? '★'.repeat(Array.from(w).length) : w)
    .replace(/(^|[^\p{L}\p{N}])(\p{L}(?:[\s._*\-]{1,3}\p{L}(?![\p{L}\p{N}])){2,})/gu, (q, pre, m) => { const j = m.replace(/[^\p{L}]/gu, ''); return j.length > 3 && wBad(j) || ['sex', 'huj', 'хуй'].includes(j.toLowerCase()) ? pre + '★'.repeat(m.length) : q; }) // „f u c k” (bez lookbehind – vecs iPad to nesaprot)
    .replace(/\p{Nd}(?:[^\p{L}\p{Nd}★]{0,3}\p{Nd}){7,}/gu, m => '★'.repeat(Array.from(m).length)); // telefona numuri (8+ cipari, arī ar punktiem, iekavām, 2️⃣9️⃣)
  TW.badName = n => { const s = String(n || ''), v = wN(s).replace(/[^\p{L}\p{N}]/gu, ''), l = wL(v); return IN.some(x => v.includes(x) || l.includes(x) || wC(l).includes(x)) || wBad(s.replace(/[\s_.\-\d]/g, '')) || s.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').split(/[\s_.\-\d]+/).some(w => w && wBad(w)); };
  TW.ready = (async () => {
    // Admini: lietotājvārdi no TW_ADMINS (tiem jāsakrīt ar firebase/database.rules.json)
    await Promise.all((window.TW_ADMINS || ['tailerboi']).map(async n => { try { const u = (await db.ref('usernames/' + n).get()).val(); if (u) { TW.admins[u] = n; TW.adminUid = TW.adminUid || u; } } catch (e) {} }));
    db.ref('roles').on('value', s => { TW.mods = s.val() || {}; document.dispatchEvent(new Event('tw-roles')); }, () => {});
    db.ref('.info/serverTimeOffset').on('value', s => { TW.off = s.val() || 0; });
  })();
  TW.now = () => Date.now() + TW.off;
  TW.role = uid => !uid ? '' : TW.admins[uid] ? 'admin' : TW.mods[uid] === 'mod' ? 'mod' : '';
  TW.isStaff = uid => !!TW.role(uid);
  TW.badge = role => role === 'admin' ? '👑' : role === 'mod' ? '🛡️' : '';
  // Iesauka: burti (arī latviešu), cipari, atstarpe, _ . - ; bez emoji; 2–16 zīmes
  TW.cleanNick = s => String(s || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  TW.nickProblem = (n, uid) => {
    if (n.length < 2) return 'Iesaukai vajag vismaz 2 burtus.';
    const l = n.toLowerCase().replace(/[\s_.\-]/g, '');
    if (TW.badName(n)) return 'Lūdzu, izvēlies pieklājīgu iesauku.';
    if (/tailer|admin|moder/.test(l) && TW.role(uid) !== 'admin') return 'Šo iesauku nevar izmantot.';
    return '';
  };
  TW.display = (name, nick) => nick || name || '';
  // CSS klase vārdam pēc lomas (gold / neon) vai medaļām: 50+ sarkani spīd, 100+ zili spīd
  TW.nameHTML = (text, uid, medals) => { const r = TW.role(uid), e = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return r === 'admin' ? `👑 <span class="gold">${e(text)}</span>` : r === 'mod' ? `🛡️ <span class="neon">${e(text)}</span>`
      : medals >= 100 ? `<span class="mblue">${e(text)}</span>` : medals >= 50 ? `<span class="mred">${e(text)}</span>` : e(text); };
  { const st = document.createElement('style'); st.textContent = `
    input[type=range]{min-height:34px} /* bērna pirkstam */
    .mred{color:#ff5d6c;font-weight:900;text-shadow:0 0 6px #ff1f3d,0 0 14px #ff1f3d;animation:twRed 1.8s ease-in-out infinite}
    @keyframes twRed{50%{text-shadow:0 0 10px #ff1f3d,0 0 24px #ff4d6a,0 0 34px #ff1f3d88}}
    .mblue{background:linear-gradient(100deg,#2f6bff 0%,#8fd0ff 30%,#ffffff 45%,#8fd0ff 60%,#2f6bff 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;filter:drop-shadow(0 0 6px #3d8bffcc) drop-shadow(0 0 14px #2f6bff88);animation:twBlue 2.4s linear infinite}
    @keyframes twBlue{to{background-position:-166.667% 0}}
    @media (prefers-reduced-motion:reduce){.mred,.mblue{animation:none}}`; document.head.appendChild(st); }
  // Aktīvs = lapa redzama un pēdējās 5 min kaut kas spiests. Fonā (lietotne nolaista/aizvērta) atslēdzam
  // savienojumu – serveris uzreiz izdzēš online/ un presence/ ierakstus (onDisconnect). Neaktīvs → tikai izdzēšam ierakstus.
  const IDLE = 5 * 60 * 1000; let lastInput = Date.now(), wasActive = true;
  TW.active = () => !document.hidden && Date.now() - lastInput < IDLE;
  const recheck = () => { const a = TW.active(); if (a !== wasActive) { wasActive = a; document.dispatchEvent(new Event(a ? 'tw-back' : 'tw-away')); } };
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); if (!wasActive) recheck(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) db.goOffline(); else { lastInput = Date.now(); db.goOnline(); } recheck(); });
  addEventListener('pagehide', () => { db.goOffline(); });
  addEventListener('pageshow', e => { if (e.persisted) { db.goOnline(); recheck(); } });
  setInterval(recheck, 10000);
  // Kopīgā nauda visām spēlēm: wallet/{uid} (skaitlis). Spēle tur savu skaitli un ik pa laikam nosūta starpību ar transakciju,
  // lai divas spēles (vai divas ierīces) viena otru nepārraksta. Katrā spēlē naudu var nopelnīt un iztērēt.
  // Spēles progress no mākoņa (vai šīs ierīces kopijas, ja mākonī vēl nav). Ja tīkls neatbild, NEATGRIEŽAS, bet rāda „Mēģināt vēlreiz”:
  // sākt ar tukšu progresu nedrīkst, jo pirmā saglabāšana pārrakstītu īsto.
  TW.loadSave = async (path, lkey) => {
    for (let i = 0; i < 3; i++) {
      try { const r = await Promise.race([db.ref(path).get(), new Promise((q, j) => setTimeout(() => j(new Error('laiks')), 9000))]), s = r.val(); if (s) return s; try { return JSON.parse(localStorage.getItem(lkey)); } catch (e) { return null; } }
      catch (e) { await new Promise(q => setTimeout(q, 1200)); }
    }
    const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0f1220;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:700 19px system-ui,sans-serif';
    const b = 'border:0;border-radius:16px;padding:15px 26px;min-width:230px;font:900 18px system-ui,sans-serif;cursor:pointer;';
    o.innerHTML = `<div style="font-size:54px">📡</div><div>Internets kaut kur pazudis.<br>Tavs progress ir drošībā.</div><button style="${b}background:#ffd34d;color:#1b1430">Mēģināt vēlreiz</button><button style="${b}background:#2b3150;color:#fff">Uz sākumu</button>`;
    const [x, y] = o.querySelectorAll('button'); x.onclick = () => location.reload(); y.onclick = () => { location.href = '../index.html'; }; document.body.appendChild(o); return new Promise(() => {});
  };
  TW.wallet = {
    get: async uid => (await db.ref('wallet/' + uid).get()).val(),
    // nauda var iet mīnusā (piem. remonts pēc avārijas) – nopelnot parāds nosedzas; pirkumiem spēles pašas prasa pietiekamu naudu
    set: (uid, v) => db.ref('wallet/' + uid).set(Math.round(v || 0)),
    add: (uid, d) => db.ref('wallet/' + uid).transaction(v => Math.round((v || 0) + d)).then(r => r.snapshot.val()),
    watch: (uid, cb) => db.ref('wallet/' + uid).on('value', s => cb(s.val()), () => {}),
  };
  // Tiešsaiste visās spēlēs: online/{uid} (redz admins un moderatori) + playing/{spēle}/{uid} (redz visi ielogotie –
  // „👥 Kas vēl spēlē”: tikai iesauka, līmenis, medaļu skaits un īss statuss). info: {game, where, name, nick, lv}.
  const GAMEKEY = (location.pathname.split('/').filter(Boolean)[0] || '').replace(/\.html$/, '');
  TW.GAMES = { grafiti: ['🎨', 'Graffiti'], 'atra-palidziba': ['🚑', 'Ātrā palīdzība'], skola: ['🏫', 'Skola'], rampa: ['🚀', 'Mega rampa'], ripo: ['🔮', 'Ripo!'], lido: ['🐥', 'Lido'], pasaule: ['🌍', 'Tailerija'] };
  let myMedals = 0;
  TW.heartbeat = (uid, info) => {
    const ref = db.ref('online/' + uid), pref = TW.GAMES[GAMEKEY] ? db.ref('playing/' + GAMEKEY + '/' + uid) : null;
    const medals = () => db.ref('ach/' + uid).get().then(s => { if (window.TWA && TWA.count) myMedals = TWA.count(s.val()); }).catch(() => {});
    const beat = () => { if (!TW.active()) return; const i = typeof info === 'function' ? info() : info;
      ref.set(Object.assign({ t: firebase.database.ServerValue.TIMESTAMP }, i)).catch(() => {});
      if (pref && i && i.name) { const p = { n: String(i.name), lv: Math.max(1, Math.round(+i.lv || +(String(i.where || '').match(/Līm\.?\s*(\d+)/) || [])[1] || 1)), m: myMedals, w: String(i.where || '').slice(0, 40), t: firebase.database.ServerValue.TIMESTAMP };
        if (i.nick) p.nk = String(i.nick).slice(0, 16); pref.set(p).catch(() => {}); } };
    const arm = () => { ref.onDisconnect().remove(); if (pref) pref.onDisconnect().remove(); beat(); };
    document.addEventListener('tw-away', () => { ref.remove().catch(() => {}); if (pref) pref.remove().catch(() => {}); });
    document.addEventListener('tw-back', arm);
    medals(); setInterval(medals, 300000);
    arm(); if (pref) TW.who(uid); return setInterval(beat, 15000);
  };
  // 👥 poga zem 🏠 (spēlēs): cik citu spēlētāju tagad spēlē; uzspiežot – saraksts (šajā spēlē + citās spēlēs).
  TW.who = uid => {
    if (TW.who.on || !document.body) return; TW.who.on = true; let all = {};
    const st = document.createElement('style'); st.textContent = `
      #twWho{position:fixed;left:calc(8px + env(safe-area-inset-left));top:calc(62px + var(--twT,env(safe-area-inset-top)));z-index:2147482500;height:34px;min-width:48px;padding:0 10px;box-sizing:border-box;border-radius:17px;border:2px solid #ffffff44;background:rgba(16,20,36,.78);color:#fff;font:800 14px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:manipulation}
      #twWho.has{border-color:#5ef08a;box-shadow:0 0 0 2px #5ef08a44}
      #twWhoOv{position:fixed;inset:0;z-index:2147482600;background:rgba(8,10,22,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom));box-sizing:border-box;font-family:system-ui,sans-serif;color:#fff}
      #twWhoOv .p{width:min(440px,100%);max-height:100%;overflow:auto;background:#151a30;border:2px solid #ffffff22;border-radius:18px;padding:14px 14px 10px;box-sizing:border-box;box-shadow:0 10px 40px #000a}
      #twWhoOv h3{margin:0 0 8px;font-size:20px}#twWhoOv h4{margin:12px 0 6px;font-size:14px;color:#aab3d8;font-weight:800}
      #twWhoOv .r{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#ffffff0d;margin-bottom:6px;font-size:15px}
      #twWhoOv .r .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}
      #twWhoOv .r .lv{background:#ffd34d;color:#2b1a00;border-radius:10px;padding:2px 8px;font-weight:900;font-size:13px;white-space:nowrap}
      #twWhoOv .r small{display:block;color:#99a3c8;font-weight:600;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #twWhoOv .e{color:#aab3d8;padding:6px 2px}#twWhoOv button{width:100%;min-height:50px;margin-top:8px;border:0;border-radius:14px;background:linear-gradient(160deg,#ffd34d,#ffb020);color:#2b1a00;font:900 18px system-ui,sans-serif}`;
    document.head.appendChild(st);
    const b = document.createElement('button'); b.id = 'twWho'; b.type = 'button'; b.title = 'Kas vēl spēlē'; b.setAttribute('aria-label', 'Kas vēl spēlē'); b.innerHTML = '👥 <b>0</b>'; document.body.appendChild(b);
    const live = () => { const out = [], now = TW.now(); for (const g in all) for (const u in all[g]) { const p = all[g][u]; if (p && now - (p.t || 0) < 60000) out.push(Object.assign({ g, u }, p)); } return out; };
    const e = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const row = p => `<div class="r"><div class="n">${TW.nameHTML(TW.display(p.n, p.nk), p.u, p.m || 0)}${p.u === uid ? ' <span style="color:#99a3c8;font-weight:600">(tu)</span>' : ''}<small>${p.m ? '🏅 ' + (+p.m) + ' · ' : ''}${e(p.w || '')}</small></div><span class="lv">Līm. ${+p.lv || 1}</span></div>`;
    const count = () => { const n = live().filter(p => p.u !== uid).length; b.querySelector('b').textContent = n; b.classList.toggle('has', n > 0); };
    const open = () => { const L = live().sort((a, c) => (c.lv || 0) - (a.lv || 0)), here = L.filter(p => p.g === GAMEKEY), other = L.filter(p => p.g !== GAMEKEY && p.u !== uid);
      const ov = document.createElement('div'); ov.id = 'twWhoOv'; ov.setAttribute('data-notr', '');
      ov.innerHTML = `<div class="p"><h3>👥 Kas vēl spēlē</h3><h4>${e(TW.GAMES[GAMEKEY][0] + ' ' + TW.GAMES[GAMEKEY][1])}</h4>${here.length ? here.map(row).join('') : '<div class="e">Tikai tu.</div>'}
        <h4>Citās spēlēs</h4>${other.length ? Object.keys(TW.GAMES).filter(g => g !== GAMEKEY).map(g => { const ps = other.filter(p => p.g === g); return ps.length ? `<div style="font-size:13px;color:#ffd34d;font-weight:800;margin:6px 2px 4px">${e(TW.GAMES[g].join(' '))}</div>` + ps.map(row).join('') : ''; }).join('') : '<div class="e">Pagaidām neviens – uzaicini draugu!</div>'}
        <button type="button">Labi</button></div>`;
      ov.addEventListener('pointerdown', ev => ev.stopPropagation()); ov.addEventListener('click', ev => { ev.stopPropagation(); if (ev.target === ov || ev.target.closest('button')) ov.remove(); });
      document.body.appendChild(ov); };
    b.addEventListener('pointerdown', ev => ev.stopPropagation()); b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); open(); });
    db.ref('playing').on('value', s => { all = s.val() || {}; count(); }, () => { b.remove(); });
    setInterval(count, 15000);
  };
  // Instrukcija pirms spēles: 3–5 bildes ar dažiem vārdiem, pēc tam „Spēlēt!”. Vienāds izskats visās spēlēs.
  // TW.intro(key, slides, force) → Promise (atrisinās, kad aizver). slides: [{img: 'intro/1.webp' | ico: '🚀', t: 'Īss teksts'}].
  // Pirmajā reizē rāda pats (localStorage twIntro:key); force = true – rāda vienmēr (❓ poga iestatījumos / pauzē).
  // opts.i18n – spēle atbalsta angļu valodu (Graffiti): pogas pēc localStorage twLang, netulko (data-notr).
  TW.intro = (key, slides, force, opts) => new Promise(res => {
    const k = 'twIntro:' + key; let seen = false; try { seen = !!localStorage.getItem(k); } catch (e) {}
    if ((seen && !force) || !slides || !slides.length) return res();
    if (!document.getElementById('twIntroCss')) { const st = document.createElement('style'); st.id = 'twIntroCss'; st.textContent = `
      #twIntro{position:fixed;inset:0;z-index:2147482000;background:rgba(8,10,22,.5);-webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2);display:flex;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 16px calc(12px + env(safe-area-inset-bottom));box-sizing:border-box;font-family:system-ui,sans-serif;color:#fff;touch-action:manipulation;-webkit-user-select:none;user-select:none}
      #twIntro .box{width:min(520px,100%);max-height:100%;display:flex;flex-direction:column;gap:12px;align-items:center}
      #twIntro .pic{width:100%;aspect-ratio:16/10;max-height:52vh;border-radius:18px;background:#1b2140 center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:min(30vw,26vh);line-height:1;box-shadow:0 8px 30px #0008;border:3px solid #ffffff22;overflow:hidden}
      #twIntro .pic img{width:100%;height:100%;object-fit:cover;display:block}
      #twIntro .txt{font:900 clamp(20px,5.5vw,30px)/1.2 system-ui,sans-serif;text-align:center;min-height:2.4em;display:flex;align-items:center;text-shadow:0 2px 8px #000a}
      #twIntro .dots{display:flex;gap:8px}#twIntro .dots i{width:10px;height:10px;border-radius:50%;background:#ffffff44}#twIntro .dots i.on{background:#ffd34d;transform:scale(1.25)}
      @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){#twIntro{background:rgba(8,10,22,.88)}}
      #twIntro .row{display:flex;gap:10px;width:100%}
      #twIntro button{flex:1;min-height:56px;border-radius:16px;border:0;font:900 20px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}
      #twIntro .skip{flex:none;min-height:44px;padding:0 22px;background:#0006;color:#fffd;font-size:16px;border-radius:22px}#twIntro .skip.hide{visibility:hidden}
      #twIntro .next{background:linear-gradient(160deg,#ffd34d,#ffb020);color:#2b1a00;box-shadow:0 4px 0 #b97800}
      #twIntro .next.go{background:linear-gradient(160deg,#5ef08a,#22c55e);color:#062b12;box-shadow:0 4px 0 #15803d}
      @media (orientation:landscape) and (max-height:520px){#twIntro{padding-left:calc(68px + env(safe-area-inset-left))}#twIntro .pic{font-size:40vh}#twIntro .box{width:min(860px,100%);height:100%;display:grid;grid-template-columns:1.6fr 1fr;align-content:center;grid-template-rows:1fr auto auto auto;gap:10px 18px}
        #twIntro .pic{grid-row:1/5;align-self:center;max-height:none;width:100%;height:auto;aspect-ratio:16/10}#twIntro .txt{align-self:end}#twIntro .dots,#twIntro .skip{justify-self:center}}`; document.head.appendChild(st); }
    const ov = document.createElement('div'); ov.id = 'twIntro'; let i = 0, en = false; try { en = !!(opts && opts.i18n) && localStorage.getItem('twLang') === 'en'; } catch (er) {}
    const W = en ? { next: 'Next ▶', play: '▶ Play!', skip: 'Skip' } : { next: 'Tālāk ▶', play: '▶ Spēlēt!', skip: 'Izlaist' };
    const e = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const draw = () => { const s = slides[i], last = i === slides.length - 1;
      ov.innerHTML = `<div class="box"><div class="pic">${s.img ? `<img src="${e(s.img)}" alt="">` : e(s.ico || '')}</div><div class="txt">${e(s.t || '')}</div>
        <div class="dots">${slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="row"><button class="next${last ? ' go' : ''}" type="button" data-notr>${last ? W.play : W.next}</button></div><button class="skip${last ? ' hide' : ''}" type="button" data-notr>${W.skip}</button></div>`; };
    const close = () => { try { localStorage.setItem(k, '1'); } catch (er) {} ov.remove(); res(); };
    ov.addEventListener('pointerdown', ev => ev.stopPropagation());
    ov.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button');
      if (b && b.classList.contains('skip')) return close();
      if (b || ev.target.closest('.pic')) { if (i >= slides.length - 1) return close(); i++; draw(); } });
    draw(); slides.forEach(s => { if (s.img) new Image().src = s.img; });
    const add = () => document.body.appendChild(ov); if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  });
  // 🏠 „Uz sākumu” – visās spēlēs (lapas, kas ielādē ../tw-common.js) vienmēr redzama poga kreisajā augšējā stūrī,
  // virs visiem logiem. Pirmais pieskāriens – „Uz sākumu?”, otrais (3 s laikā) – aiziet uz sākumlapu (lai bērns netīšām neiziet).
  const me = document.currentScript, inGame = me && /^\.\.\//.test(me.getAttribute('src') || '');
  if (inGame) {
    const st = document.createElement('style'); st.textContent = `
      #twHome{position:fixed;left:calc(8px + env(safe-area-inset-left));top:calc(8px + var(--twT,env(safe-area-inset-top)));z-index:2147483000;height:48px;min-width:48px;padding:0 12px;box-sizing:border-box;border-radius:24px;border:2px solid #ffffff55;background:rgba(16,20,36,.82);color:#fff;font:800 15px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 4px 16px #0006;cursor:pointer;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:manipulation}
      #twHome b{font-size:22px;line-height:1}#twHome span{display:none;white-space:nowrap}#twHome.ask{background:linear-gradient(160deg,#ffd34d,#ffb020);color:#2b1a00;border-color:#fff}#twHome.ask span{display:inline}
      #top{left:calc(64px + env(safe-area-inset-left)) !important} #stat > #home{display:none !important} #hud{left:64px !important}`;
    document.head.appendChild(st);
    const add = () => { if (document.getElementById('twHome')) return; const b = document.createElement('button'); b.id = 'twHome'; b.type = 'button'; b.title = 'Uz sākumlapu'; b.setAttribute('aria-label', 'Uz sākumlapu');
      // spēles ir Tailerijas iekšpusē: 🌍 vienmēr ved atpakaļ pilsētā, tajā pašā vietā (sessionStorage twFrom)
      let city = false; try { city = GAMEKEY !== 'pasaule'; if (city) sessionStorage.setItem('twFrom', 'pasaule'); } catch (e) {}
      b.innerHTML = city ? '<b>🌍</b><span>Uz pilsētu?</span>' : '<b>🏠</b><span>Uz sākumu?</span>'; let t = 0;
      const go = e => { e.preventDefault(); e.stopPropagation(); if (b.classList.contains('ask')) { location.href = city ? '../pasaule/index.html' : '../index.html'; return; }
        b.classList.add('ask'); clearTimeout(t); t = setTimeout(() => b.classList.remove('ask'), 3000); };
      b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('pointerup', go); b.addEventListener('click', e => e.preventDefault()); document.body.appendChild(b); };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  }
})();

// ================= Asuma sargs 3D spēlēm =================
// Agrāk katra spēle lēnā brīdī nometa izšķirtspēju līdz ~1× – telefonā ar 3× ekrānu 3D bilde kļuva miglaina, bet logi palika asi.
// Tagad: sāk ar 2×. Ja lēni – izmēģina 1,5×, tad bez ēnām; kas ātrumu neuzlabo (telefons ierobežots uz 30 kadriem vai bremzē kas cits),
// to atliek atpakaļ. Zem 1,5× tikai ļoti lēnam telefonam (1,25×). Ja ātri – kāpj līdz 2,5×.
// set(pr) – uzliek izšķirtspēju; low() – izslēdz ēnas un atgriež funkciju, kas tās ieslēdz atpakaļ (vai false, ja nav ko izslēgt).
window.twSharp = ({ set, low }) => {
  const D = Math.max(1, window.devicePixelRatio || 1), S = { pr: Math.min(2, D), fps: 0 }, MIN = Math.min(1.5, D), FLOOR = Math.min(1.25, D);
  let top = Math.min(2.5, D), last = 0, warm = 0, age = 0, buf = [], sum = 0, slow = 0, fast = 0, tried = null, hold = 0, wait = 45, noRes = false, lowDone = !low;
  const put = pr => { S.pr = pr; set(pr); }, settle = ms => { warm = ms; buf = []; sum = 0; };
  S.reset = () => { last = 0; buf = []; sum = 0; };
  S.tick = now => {
    const d = now - last; last = now; if (d <= 0 || d > 250 || document.hidden) return; // pauze vai ielāde – neskaita
    if (age < 5000) { age += d; return; }                                                // pirmās sekundes vienmēr raustās
    if (warm > 0) { warm -= d; return; }
    buf.push(d); sum += d; if (sum < 2000) return;
    const m = buf.sort((a, b) => a - b)[buf.length >> 1]; S.fps = Math.round(1000 / m); buf = []; sum = 0; if (hold > 0) hold--;
    if (tried) { const t = tried; tried = null;                                           // vai pēdējā maiņa palīdzēja?
      if (t.up ? m > 21 : m > t.m * .93) { t.undo(); settle(1000); if (t.up) top = S.pr; else if (t.res) noRes = true; slow = t.up ? 0 : 1; return; } }
    if (m > 24) { fast = 0; if (hold || ++slow < 2) return; slow = 0; const was = S.pr;
      if (!noRes && was > MIN) { tried = { m, res: 1, undo: () => put(was) }; put(MIN); settle(800); }
      else if (!lowDone) { lowDone = true; const undo = low(); if (undo) { tried = { m, undo }; settle(1500); } }
      else if (!noRes && m > 45 && was > FLOOR) { tried = { m, res: 1, undo: () => put(was) }; put(FLOOR); settle(800); }
      else if (noRes) { noRes = false; hold = wait; wait = Math.min(600, wait * 2); } }    // nekas nepalīdz – paliek asa bilde, vēlāk mēģina vēlreiz
    else { slow = 0; if (m < 18 && S.pr < top) { if (++fast >= 4) { fast = 0; const was = S.pr; tried = { up: 1, m, undo: () => put(was) }; put(Math.min(top, was + .25)); settle(800); } } else fast = 0; }
  };
  return S; };
