// Mega rampa – 3D skats no aizmugures: darbnīca → slīdi lejā pa milzu rampu → atlec, lido/planē pāri pilsētai → nosēšanās vai avārija
// → attālums = nauda (kopīgais maciņš TW.wallet) + XP → uzlabojumi → atkal. Fizika – physics.js (RP), zīmēšana – three.js r128.
// Teksti latviski. Dati Firebase: rampa/saves/{uid}; medaļas – grupa 'rampa'; tēls – users/{uid}/look.
'use strict';
const $ = id => document.getElementById(id);
const T3 = THREE, { VEH, RAMPS, Sim, stats, rampProfile, rampAt, surfAt, roofH, inside, indexWorld, DT, D2R, clamp, wrap } = RP;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const levelOf = xp => { let l = 1, need = 120; while (xp >= need) { xp -= need; l++; need = 120 + 60 * (l - 1); } return { l, cur: xp, need }; };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const viewH = () => window.TW && TW.viewH ? TW.viewH() : innerHeight; // iOS standalone – pilns augstums (tw-common.js)
let W = innerWidth, H = viewH();

// ================= Saglabāšana =================
let save = { xp: 0, flights: 0, veh: 'plane', ramp: 0, own: { plane: { wheel: 0, wing: 0, eng: 0, long: 0 } }, best: { plane: 0, scoot: 0, car: 0 }, st: { landP: 0, landS: 0, landC: 0, crash: 0, flips: 0, roofs: 0 }, first: 0 };
let OPT = { help: true, streaks: true, gfx: true, fp: false }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('rpOpt')) || {}); } catch (e) {}
const saveOpt = () => { try { localStorage.setItem('rpOpt', JSON.stringify(OPT)); } catch (e) {} };
// tēls – kopīgs visās spēlēs (users/{uid}/look, kā Graffiti LOOK0): ch – Kenney Mini Characters id; hood/pants/cap – 'auto'/'orig' vai krāsa
let LOOK = { ch: 'male-a', skin: '#f2c9a0', hood: 'auto', hat: 'cap', cap: 'orig', mask: 'none', pants: 'orig' };

// ================= Pilsēta (vienāda katru reizi – sēkla) =================
const BLK = 70, RD = 14, NZ = 100, NX = 10, CITY_Z = NZ * BLK;
const PAL = [0xd8c3a0, 0xc79f78, 0xb5714f, 0xa9a59c, 0x8fa0b0, 0xe0d2b4, 0x9c6b52, 0x9aa596, 0xcab48e, 0xb0b8c0, 0xc98f63, 0xd4cbb8]; // ķieģelis, smilšakmens, betons…
const KKS = 4.7; // KayKit mērogs: 1 modeļa vienība = 4.7 m (stāvs ≈ 3.3 m)
function genCity() {
  const R = mulberry(20261116), lots = [], parks = [], obs = [], tan26 = Math.tan(26 * D2R);
  for (let k = -8; k < NZ; k++) for (let j = -NX; j <= NX; j++) {
    const cx = j * BLK, z0 = k * BLK + RD / 2, z1 = (k + 1) * BLK - RD / 2, x0 = cx - BLK / 2 + RD / 2, x1 = cx + BLK / 2 - RD / 2, cz = (z0 + z1) / 2;
    const r0 = R(), r1 = R(), r2 = R(), r3 = R();
    if (j === 0 && k <= 0) continue; // rampa un nolaišanās rampa
    if (r0 < .15) { parks.push({ x0, x1, z0, z1 }); continue; }
    const xs = r1 < .6 ? [x0, cx + (r2 * 28 - 14), x1] : [x0, x1], zs = r3 < .5 ? [z0, cz + (R() * 24 - 12), z1] : [z0, z1];
    for (let a = 0; a < xs.length - 1; a++) for (let b = 0; b < zs.length - 1; b++) {
      const L = { x0: xs[a] + 1.5, x1: xs[a + 1] - 1.5, z0: zs[b] + 1.5, z1: zs[b + 1] - 1.5, col: PAL[Math.floor(R() * PAL.length)] };
      let h = 7 + R() * R() * 34 + (R() < .07 ? 30 + R() * 70 : 0); if (k < 5) h = Math.min(h, 9 + Math.max(0, k) * 5);
      const onPath = L.x0 < 1.5 && L.x1 > -1.5;
      if (onPath && k < 30) h = Math.min(h, 14 + k * 1.2);
      L.h = h;
      if (Math.abs(cx) <= 140 && L.z1 - L.z0 >= 18 && R() < .2) { const w = Math.min(h * .55, (L.z1 - L.z0) * tan26); if (h - w >= 4) L.w = w; }
      L.roof = R(); lots.push(L); obs.push(L);
    }
  }
  const landing = { z0: 3, z1: 3 + 15 / Math.tan(28 * D2R), h: 15, landing: true };
  return { lots, parks, world: indexWorld({ obs, landing }) };
}
const CITY = genCity(), WORLD = CITY.world;

// ================= three.js aina =================
// asāka bilde: malu nogludināšana vienmēr; izšķirtspēju pieskata kopīgais asuma sargs (twSharp, tw-common.js)
const renderer = new T3.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
const DYN = twSharp({ set: pr => { renderer.setPixelRatio(pr); renderer.setSize(W, H, false); gfxResize(); }, low: () => { if (!GFX.hi) return false; gfxSet(false); GFX.auto = true; return () => { GFX.auto = false; gfxSet(true); }; } }); renderer.setPixelRatio(DYN.pr); renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; // dabiskākas, ne tik izbalējušas krāsas
const scene = new T3.Scene(); scene.background = new T3.Color(0x9fd3ff); scene.fog = new T3.Fog(0xbfe3ff, 450, 1250); // migla tālāk – tuvumā skaidrāk
const camera = new T3.PerspectiveCamera(62, 1, .3, 1350);
const hemi = new T3.HemisphereLight(0xeaf6ff, 0x6a7d5a, .95); scene.add(hemi); const sun = new T3.DirectionalLight(0xfff4e0, .75); sun.position.set(-.6, 1, -.4); scene.add(sun);
const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; } t.anisotropy = ANISO; return t; };
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
// visām ielādētajām (GLB) tekstūrām – anizotropija, lai slīpumā nav izplūdušas
function sharpenTextures(root) { (root || scene).traverse(o => { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.map && m.map.anisotropy < ANISO) { m.map.anisotropy = ANISO; m.map.needsUpdate = true; } }); }); }
const MATS = {}; const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return MATS[k] || (MATS[k] = new T3.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
const m4 = new T3.Matrix4(), q0 = new T3.Quaternion(), v3 = new T3.Vector3(), col = new T3.Color();

function buildCity() { const n0 = scene.children.length; buildCity0(); chunkCity(scene.children.slice(n0)); }
function buildCity0() {
  // zeme: ielas + ietves (tekstūra viena kvartāla izmērā)
  const gt = tex(256, 256, (g, w) => { const s = w / BLK, r = RD / 2 * s; g.fillStyle = '#4a4f5a'; g.fillRect(0, 0, w, w); g.fillStyle = '#8a9099'; g.fillRect(r, r, w - 2 * r, w - 2 * r);
    g.fillStyle = '#7f858e'; g.fillRect(r + 5, r + 5, w - 2 * r - 10, w - 2 * r - 10); g.fillStyle = '#f2f2f2';
    for (let i = 0; i < w; i += 22) { g.fillRect(i, -1, 11, 2); g.fillRect(i, w - 1, 11, 2); g.fillRect(-1, i, 2, 11); g.fillRect(w - 1, i, 2, 11); }
    g.fillStyle = '#e8e8e8'; for (let i = r + 4; i < w - r - 4; i += 8) { g.fillRect(i, r - 9, 4, 7); } }, true);
  const GX = 21 * BLK, GZ0 = -8 * BLK, GZ = CITY_Z - GZ0 + 600;
  gt.repeat.set(GX / BLK, GZ / BLK); gt.offset.set(.5, 0);
  const ground = new T3.Mesh(new T3.PlaneGeometry(GX, GZ), new T3.MeshLambertMaterial({ map: gt, color: 0x8c8c86 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, GZ0 + GZ / 2); scene.add(ground);
  const far = new T3.Mesh(new T3.PlaneGeometry(9000, 12000), mat(0x6f9a52)); far.rotation.x = -Math.PI / 2; far.position.set(0, -.3, 4000); scene.add(far);
  // mājas – kastes ar KayKit fasādēm (models/kk_facade.png: 6 City Builder Bits māju priekšpuses, alfa = stikls). Šeiderī pēc sienas garuma un augstuma:
  // pirmais stāvs, vidējie stāvi atkārtojas (augstums mazliet pielāgots, lai sakristu ar mājas augstumu), augšējais stāvs; naktī daļa logu spīd. Viens zīmējums visām mājām.
  const bm = new T3.MeshLambertMaterial({ color: 0xffffff }), G2 = renderer.capabilities.isWebGL2;
  bm.onBeforeCompile = s => { s.uniforms.uNight = UNIGHT; s.uniforms.uFac = { value: FACT };
    s.vertexShader = 'varying vec3 vWp; varying float vNy, vA, vLw, vLy, vH, vMod;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor = vec3(instanceColor.g); vMod = instanceColor.r;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), lp = (position + vec3(.5, 0., 0.)) * sc;
      vWp = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vNy = normal.y; vLy = lp.y; vH = sc.y;
      if (abs(normal.z) > .5) { vA = normal.z > 0. ? lp.x : sc.x - lp.x; vLw = sc.x; } else { vA = normal.x > 0. ? sc.z - lp.z : lp.z; vLw = sc.z; }`);
    s.fragmentShader = 'uniform float uNight; uniform sampler2D uFac; varying vec3 vWp; varying float vNy, vA, vLw, vLy, vH, vMod;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += winLit * uNight * vec3(1., .78, .42);').replace('#include <color_fragment>', `#include <color_fragment>
      float winLit = 0.;
      if (vNy > .5) diffuseColor.rgb *= vec3(.2, .21, .235);
      else { const float S = ${KKS.toFixed(2)}, G = .8 * S, T = .65 * S, F = .7 * S;
        float nf = max(0., floor((vH - G - T) / F + .5)), k = vH / (G + T + nf * F), y = vLy / k, t0 = vH / k - T, vu = y < G ? .1 + y / S : y > t0 ? 1.6 + (y - t0) / S : .9 + mod(y - G, F) / S;
        float m = floor(vMod * 8.), mw = (m < .5 ? 1.207 : m < 1.5 ? 1.607 : 2.007) * S, n = max(1., floor(vLw / mw + .5)), ua = vA / vLw * n, u = clamp(fract(ua), .004, .996);
        vec2 cell = vec2(mod(m, 4.), floor(m / 4.)), tuv = vec2((cell.x + u) * .25, 1. - cell.y * .5 - (2.25 - vu) / 4.3);
        vec4 fc = ${G2 ? 'textureGrad(uFac, tuv, vec2(dFdx(ua) * .25, dFdx(y) / (S * 4.3)), vec2(dFdy(ua) * .25, dFdy(y) / (S * 4.3)))' : 'texture2D(uFac, tuv)'};
        diffuseColor.rgb *= max(mix(vec3(dot(fc.rgb, vec3(.3, .59, .11))), fc.rgb, 1.4), 0.) * .66; // piesātinātāk un tumšāk – saulē neizbalē
        float rn = fract(sin(dot(vec3(floor(ua * 2.), floor((y - G) / F), floor(vWp.x * .1 + vWp.z * .07)), vec3(12.9, 78.2, 37.7))) * 437.5);
        winLit = smoothstep(.75, .95, fc.a) * step(.5, rn) * (.6 + .4 * rn); }`); };
  const box = new T3.BoxGeometry(1, 1, 1).translate(0, .5, .5);
  // instanceColor: r – fasādes modulis (0..5), g – krāsas nianse
  const L = CITY.lots, RW = mulberry(17), bI = new T3.InstancedMesh(box, bm, L.length);
  L.forEach((b, i) => { bI.setMatrixAt(i, m4.compose(v3.set((b.x0 + b.x1) / 2, 0, b.z0), q0, new T3.Vector3(b.x1 - b.x0, b.h - (b.w || 0), b.z1 - b.z0))); bI.setColorAt(i, col.setRGB((Math.floor(RW() * 6) + .5) / 8, .9 + RW() * .14, 0)); });
  bI.userData.cast = true; scene.add(bI);
  // jumta mala (dzega) un jumta detaļas – kondicionieri, ūdens tvertnes, izejas būdiņas
  const flat = L.filter(b => !b.w), cI = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1).translate(0, .5, .5), mat(0x3d424a), flat.length);
  flat.forEach((b, i) => cI.setMatrixAt(i, m4.compose(v3.set((b.x0 + b.x1) / 2, b.h - .15, b.z0 - .35), q0, new T3.Vector3(b.x1 - b.x0 + .7, .55, b.z1 - b.z0 + .7)))); scene.add(cI);
  const RR = mulberry(31), ac = [], tank = [];
  flat.forEach(b => { if (b.roof < .55) for (let n = 0; n < 1 + Math.floor(RR() * 3); n++) ac.push([b.x0 + 2 + RR() * (b.x1 - b.x0 - 4), b.h, b.z0 + 2 + RR() * (b.z1 - b.z0 - 4), 1 + RR() * 2.2, .8 + RR() * 1.6]);
    else if (b.roof < .75 && b.h > 14) tank.push([b.x0 + 3 + RR() * (b.x1 - b.x0 - 6), b.h, b.z0 + 3 + RR() * (b.z1 - b.z0 - 6), 1.4 + RR()]); });
  const aI = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1).translate(0, .5, 0), mat(0xb7bcc4), ac.length);
  ac.forEach(([x, y, z, s, h], i) => aI.setMatrixAt(i, m4.compose(v3.set(x, y, z), q0, new T3.Vector3(s, h, s * .8)))); scene.add(aI);
  // ūdenstorņi uz jumtiem – KayKit watertower
  const KM = kkMat(); if (KM && tank.length) { const wt = new T3.InstancedMesh(CITYM.K_watertower.geometry, KM, tank.length); tank.forEach(([x, y, z, s], i) => wt.setMatrixAt(i, m4.compose(v3.set(x, y, z), q0, new T3.Vector3(s * 4, s * 4, s * 4)))); scene.add(wt); }
  // slīpie jumti (nolaišanās rampas uz jumtiem) un lielā nolaišanās rampa
  const wedge = wedgeGeo(), wl = L.filter(b => b.w), wI = new T3.InstancedMesh(wedge, new T3.MeshLambertMaterial({ map: rampTex('steel') }), wl.length + 1);
  wl.forEach((b, i) => wI.setMatrixAt(i, m4.compose(v3.set((b.x0 + b.x1) / 2, b.h - b.w, b.z0), q0, new T3.Vector3(b.x1 - b.x0, b.w, b.z1 - b.z0))));
  const LR = WORLD.landing; wI.setMatrixAt(wl.length, m4.compose(v3.set(0, 0, LR.z0), q0, new T3.Vector3(22, LR.h, LR.z1 - LR.z0))); scene.add(wI);
  // parki: zāliens, dzīvžogs, celiņi krustā, soliņi, dīķi, krūmi; koki un soliņi – KayKit (CC0)
  const P = CITY.parks, pI = new T3.InstancedMesh(new T3.BoxGeometry(1, .3, 1), mat(0x4f9a33), P.length); const trees = [], R = mulberry(77), paths = [], hedges = [], benches = [], ponds = [], bushes = [];
  P.forEach((p, i) => { const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, w = p.x1 - p.x0, d = p.z1 - p.z0;
    pI.setMatrixAt(i, m4.compose(v3.set(cx, .15, cz), q0, new T3.Vector3(w, 1, d)));
    paths.push([cx, cz, 3, d - 2], [cx, cz, w - 2, 3]);
    hedges.push([cx, p.z0 + .6, w, 1.2], [cx, p.z1 - .6, w, 1.2], [p.x0 + .6, cz, 1.2, d], [p.x1 - .6, cz, 1.2, d]);
    benches.push([cx + 3, cz + 6, 0], [cx - 3, cz - 6, Math.PI], [cx + 6, cz - 3, Math.PI / 2]);
    bushes.push([p.x0 + 3, p.z0 + 3], [p.x1 - 3, p.z0 + 3], [p.x0 + 3, p.z1 - 3], [p.x1 - 3, p.z1 - 3], [cx + 4, p.z0 + 2.5], [cx - 4, p.z1 - 2.5]);
    const pond = R() < .35; if (pond) ponds.push([cx + w * .22, cz + d * .22, 5 + R() * 3]);
    for (let n = 0; n < 10; n++) { const x = p.x0 + 4 + R() * (w - 8), z = p.z0 + 4 + R() * (d - 8); if (Math.abs(x - cx) < 3 || Math.abs(z - cz) < 3) continue; if (pond && Math.hypot(x - cx - w * .22, z - cz - d * .22) < 9) continue; trees.push([x, z, 5 + R() * 4, R()]); } });
  scene.add(pI);
  const flatI = (list, geo, c, y) => { const m = new T3.InstancedMesh(geo, mat(c), list.length); list.forEach(([x, z, sx, sz], i) => m.setMatrixAt(i, m4.compose(v3.set(x, y, z), q0, new T3.Vector3(sx, 1, sz)))); scene.add(m); };
  flatI(paths, new T3.BoxGeometry(1, .06, 1), 0xd9c9a0, .32); flatI(hedges, new T3.BoxGeometry(1, 1.1, 1).translate(0, .55, 0), 0x3f8a3a, .3);
  { const pm = new T3.InstancedMesh(new T3.CylinderGeometry(1, 1, .1, 18), mat(0x4aa3df), ponds.length); ponds.forEach(([x, z, r], i) => pm.setMatrixAt(i, m4.compose(v3.set(x, .34, z), q0, new T3.Vector3(r, 1, r)))); scene.add(pm);
    const qq = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0), KM = kkMat(), FM = kkMat('F');
    if (KM) { const bI2 = new T3.InstancedMesh(CITYM.K_bench.geometry, KM, benches.length); benches.forEach(([x, z, r], i) => bI2.setMatrixAt(i, m4.compose(v3.set(x, .3, z), qq.setFromAxisAngle(up, r), new T3.Vector3(4.5, 4.5, 4.5)))); bI2.userData.lod = 'near'; scene.add(bI2); }
    if (FM) { const bu = new T3.InstancedMesh(CITYM.F_Bush_2_A.geometry, FM, bushes.length); bushes.forEach(([x, z], i) => bu.setMatrixAt(i, m4.compose(v3.set(x, .3, z), qq.setFromAxisAngle(up, x + z), new T3.Vector3(3.2, 3.2, 3.2)))); bu.userData.lod = 'near'; scene.add(bu); } }
  // ielu koki gar ietvēm (dažos kvartālos)
  const RT = mulberry(41); CITY.lots.forEach(b => { if (RT() < .12 && Math.abs(b.x0) < 400) trees.push([b.x0 - 1.2, b.z0 + RT() * (b.z1 - b.z0), 4 + RT() * 2, RT()]); });
  // koki: tuvumā KayKit Forest (3 veidi), tālumā – vienkārši tādās pašās krāsās (LOD)
  { const FT = ['F_Tree_1_A', 'F_Tree_2_A', 'F_Tree_4_A'].filter(n => CITYM[n]), FM = kkMat('F'), qq = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0);
    if (FT.length && FM) { const tg = FT.map(() => []); trees.forEach((t, i) => tg[i % FT.length].push(t));
      FT.forEach((n, k) => { const g = CITYM[n].geometry; if (!g.boundingBox) g.computeBoundingBox(); const gh = g.boundingBox.max.y, im = new T3.InstancedMesh(g, FM, tg[k].length);
        tg[k].forEach(([x, z, h], i) => { const s2 = h * 1.35 / gh; im.setMatrixAt(i, m4.compose(v3.set(x, .3, z), qq.setFromAxisAngle(up, (x * 7 + z * 13) % 6.28), new T3.Vector3(s2, s2, s2))); }); im.userData.lod = 'near'; im.userData.cast = true; scene.add(im); }); }
    const tr = new T3.InstancedMesh(new T3.CylinderGeometry(.3, .4, 3, 5).translate(0, 1.5, 0), mat(0xa0623a), trees.length), cr = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), mat(0xffffff), trees.length);
    trees.forEach(([x, z, h, t], i) => { const r = h * .45; tr.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q0, new T3.Vector3(1, 1, 1))); cr.setMatrixAt(i, m4.compose(v3.set(x, 3 + r * .8, z), q0, new T3.Vector3(r, r * 1.2, r))); cr.setColorAt(i, col.set(t < .5 ? 0x5fae3e : 0x7cbf45)); });
    if (FT.length && FM) { tr.userData.lod = cr.userData.lod = 'far'; } scene.add(tr); scene.add(cr); }
  // cilvēki: ietvēs, parkos un skatītāji pie nolaišanās rampas. Ja ielādēti – Quaternius Posed Background Characters (bgpeople.glb, CC0):
  // skatītāji vienmēr, ielās/parkos – tuvumā (LOD near); tālumā – vienkāršie low-poly (3 krāsu slāņi)
  { const people = [], RP2 = mulberry(99), PB = Object.keys(CITYM).some(k => k.startsWith('P_'));
    CITY.lots.forEach(b => { if (Math.abs(b.x0) < 300 && RP2() < .35) people.push([b.x0 - .8, b.z0 + RP2() * (b.z1 - b.z0), RP2() * 6.28]); });
    P.forEach(p => { if (Math.abs(p.x0) < 400) for (let n = 0; n < 4; n++) people.push([(p.x0 + p.x1) / 2 + (RP2() - .5) * 2, p.z0 + 4 + RP2() * (p.z1 - p.z0 - 8), RP2() * 6.28]); });
    const spect = []; for (let n = 0; n < 54; n++) { const sx = n % 2 ? 1 : -1; spect.push([sx * (15 + RP2() * 9), -10 + RP2() * 70, (sx > 0 ? -Math.PI / 2 : Math.PI / 2) + (RP2() - .5) * .8]); }
    if (!PB) people.push(...spect);
    const SK = [0xf2c9a0, 0xe0ac80, 0xc68642, 0x8d5524, 0xffdbac], SH = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0xec407a, 0xfb8c00, 0x8e24aa, 0x26c6da, 0xffffff], PA = [0x2b3a67, 0x37474f, 0x5d4037, 0x212121, 0x1565c0];
    const qq = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0);
    if (PB) { const rm = new T3.MeshLambertMaterial({ vertexColors: true }), sm = new T3.MeshLambertMaterial({ color: 0xffffff });
      const posed = (list, poses, lod) => { const groups = poses.map(() => []); list.forEach((p, i) => groups[i % poses.length].push(p));
        poses.forEach((n, k) => { if (!groups[k].length) return; ['rest', 'shirt'].forEach(part => { const src = CITYM['P_' + n + '_' + part]; if (!src) return;
          const im = new T3.InstancedMesh(src.geometry, part === 'rest' ? rm : sm, groups[k].length);
          groups[k].forEach(([x, z, r], i) => { const h = 1.6 + ((x * 13 + z * 7) % 1 + 1) % 1 * .3; im.setMatrixAt(i, m4.compose(v3.set(x, 0, z), qq.setFromAxisAngle(up, r), new T3.Vector3(h, h, h))); if (part === 'shirt') im.setColorAt(i, col.set(SH[(i * 7 + k * 3) % SH.length])); });
          if (lod) im.userData.lod = lod; if (!lod) im.userData.cast = true; scene.add(im); }); }); };
      posed(spect, ['m_Standing_Waving', 'f_LookingUp', 'm_Standing_Hips', 'f_Standing_Waving', 'm_LookingUp', 'f_Standing_CoveringEyes', 'm_Standing', 'f_Standing_Hips'], null);
      posed(people.filter(p => Math.abs(p[0]) < 160), ['m_Walking', 'f_Walking', 'm_Standing', 'f_Standing', 'm_Running', 'f_LookingUp'], 'near'); }
    const Cy = (r, h, y, x) => new T3.CylinderGeometry(r, r * .9, h, 6).translate(x || 0, y, 0);
    const layers = [[mergeGeos([new T3.SphereGeometry(.17, 7, 5).translate(0, 1.5, 0)]), SK], [mergeGeos([Cy(.2, .55, 1.08), Cy(.06, .5, 1.05, -.27), Cy(.06, .5, 1.05, .27)]), SH], [mergeGeos([Cy(.08, .78, .4, -.1), Cy(.08, .78, .4, .1)]), PA]];
    // vienkāršie: joslā gar ceļu – tikai tālumā (tuvumā Quaternius), ārpus joslas – vienmēr
    (PB ? [[people.filter(p => Math.abs(p[0]) < 160), 'far'], [people.filter(p => Math.abs(p[0]) >= 160), null]] : [[people, null]]).forEach(([list, lod]) => layers.forEach(([g, pal], L) => { if (!list.length) return;
      const im = new T3.InstancedMesh(g, mat(0xffffff), list.length); list.forEach(([x, z, r], i) => { const s = .9 + (i * 37 % 10) / 40; im.setMatrixAt(i, m4.compose(v3.set(x, 0, z), qq.setFromAxisAngle(up, r), new T3.Vector3(s, s, s))); im.setColorAt(i, col.set(pal[(i * (7 + L * 3)) % pal.length])); }); if (lod) im.userData.lod = lod; scene.add(im); })); }
  // ielu lampas (naktī spīd): tuvumā KayKit streetlight (strēle pret ielu), tālumā vienkāršs stabs
  { const lamps = []; for (let z = -400; z < CITY_Z; z += 35) for (let j = -4; j <= 4; j++) lamps.push([j * BLK + BLK / 2 - 7.6, z]);
    const KM = kkMat(), qq = new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.PI), one = new T3.Vector3(1, 1, 1), ks = new T3.Vector3(6.5, 6.5, 6.5);
    const pole = new T3.InstancedMesh(new T3.CylinderGeometry(.09, .12, 6, 5).translate(0, 3, 0), mat(0x5a6170), lamps.length), head = new T3.InstancedMesh(new T3.SphereGeometry(.3, 6, 3).translate(1.35, 5.85, 0), LAMPM, lamps.length);
    lamps.forEach(([x, z], i) => { pole.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q0, one)); head.setMatrixAt(i, m4); }); scene.add(head);
    if (KM) { const sl = new T3.InstancedMesh(CITYM.K_streetlight.geometry, KM, lamps.length); lamps.forEach(([x, z], i) => sl.setMatrixAt(i, m4.compose(v3.set(x, 0, z), qq, ks))); sl.userData.lod = 'near'; pole.userData.lod = 'far'; scene.add(sl); }
    scene.add(pole);
    // luksofori krustojumos (pa vienam katrā, tuvumā) un hidranti pie ietvēm
    if (KM && CITYM.K_trafficlight_A) { const tl = []; for (let k = 1; k < NZ; k++) for (let j = -3; j <= 2; j++) { const c = j * BLK + BLK / 2, z = k * BLK; tl.push((j + k) % 2 ? [c - 7.6, z - 7.6, 0] : [c + 7.6, z + 7.6, Math.PI]); }
      const ti = new T3.InstancedMesh(CITYM.K_trafficlight_A.geometry, KM, tl.length), q2 = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0); tl.forEach(([x, z, r], i) => ti.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q2.setFromAxisAngle(up, r), ks))); ti.userData.lod = 'near'; scene.add(ti); }
    if (KM && CITYM.K_firehydrant) { const RH = mulberry(23), hy = []; CITY.lots.forEach(b => { if (Math.abs(b.x0) < 200 && RH() < .3) hy.push([b.x0 - .9, b.z0 + 1.5 + RH() * (b.z1 - b.z0 - 3)]); });
      const hi = new T3.InstancedMesh(CITYM.K_firehydrant.geometry, KM, hy.length); hy.forEach(([x, z], i) => hi.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q0, new T3.Vector3(4, 4, 4)))); hi.userData.lod = 'near'; scene.add(hi); } }
  // mašīnas ielās
  const RC = mulberry(5), cars = []; for (let i = 0; i < 220; i++) { const along = RC() < .5, lane = RC() < .5 ? -3.5 : 3.5; let x, z, ry;
    if (along) { x = (Math.floor(RC() * 8) - 4) * BLK + BLK / 2 + lane; z = -300 + RC() * 2600; ry = 0; } else { x = (RC() - .5) * 560; z = Math.floor(RC() * 36) * BLK + lane; ry = Math.PI / 2; }
    cars.push([x, z, ry, pick([0xe53935, 0x1e88e5, 0xfdd835, 0xffffff, 0x37474f, 0x43a047, 0xfb8c00])]); }
  // stāvošās mašīnas – tas pats Blendera modelis, kas spēlētāja mašīnai (instancēts)
  const gB = geoOf('CBody', 'paint') || new T3.BoxGeometry(1.8, .9, 4.2).translate(0, .75, 0), gC = geoOf('CCabin', 'glass') || new T3.BoxGeometry(1.6, .6, 2.2).translate(0, 1.5, -.2), gD = geoOf('CBody', 'dark');
  const cb = new T3.InstancedMesh(gB, mat(0xffffff), cars.length), cc = new T3.InstancedMesh(gC, mat(0x3a4a5c), cars.length), cd = gD && new T3.InstancedMesh(gD, mat(0x222222), cars.length);
  const cw = new T3.InstancedMesh(new T3.CylinderGeometry(.36, .36, .3, 6).rotateZ(Math.PI / 2).translate(0, .36, 0), mat(0x1d1d1d), cars.length * 4);
  const qy = new T3.Quaternion(), wv = new T3.Vector3(); cars.forEach(([x, z, ry, c], i) => { qy.setFromAxisAngle(new T3.Vector3(0, 1, 0), ry); m4.compose(v3.set(x, 0, z), qy, new T3.Vector3(1, 1, 1)); cb.setMatrixAt(i, m4); cc.setMatrixAt(i, m4); if (cd) cd.setMatrixAt(i, m4); cb.setColorAt(i, col.set(c));
    [[-.86, -1.3], [.86, -1.3], [-.86, 1.3], [.86, 1.3]].forEach(([wx, wz], k) => { wv.set(wx, 0, wz).applyQuaternion(qy); cw.setMatrixAt(i * 4 + k, m4.compose(v3.set(x + wv.x, 0, z + wv.z), qy, new T3.Vector3(1, 1, 1))); }); });
  if (!kkMat()) { scene.add(cb); scene.add(cc); scene.add(cw); if (cd) scene.add(cd); }
  // KayKit mašīnas – tikai tuvumā (tālumā miglā tās neredz)
  if (kkMat()) { const CN = ['sedan', 'taxi', 'police', 'hatchback', 'stationwagon'].filter(n => CITYM['K_car_' + n]), cg = CN.map(() => []), qk = new T3.Quaternion(), uk = new T3.Vector3(0, 1, 0), kc = new T3.Vector3(4.4, 4.4, 4.4);
    cars.forEach((c, i) => cg[i % CN.length].push(c));
    CN.forEach((n, k) => { if (!cg[k].length) return; const im = new T3.InstancedMesh(CITYM['K_car_' + n].geometry, kkMat(), cg[k].length);
      cg[k].forEach(([x, z, ry], i) => im.setMatrixAt(i, m4.compose(v3.set(x, 0, z), qk.setFromAxisAngle(uk, ry + (i % 2 ? Math.PI : 0)), kc))); im.userData.lod = 'near'; im.userData.cast = true; scene.add(im); }); }
  // mākoņi
  const cl = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 1), CLOUDM, 70), RM = mulberry(9);
  for (let i = 0; i < 70; i++) { const s = 18 + RM() * 30; CLOUDS.push({ x: (RM() - .5) * 1800, y: 160 + RM() * 160, z: -300 + RM() * (CITY_Z + 600), sc: new T3.Vector3(s * 2, s * .55, s * 1.4), v: 1.2 + RM() * 1.6 }); }
  cl.frustumCulled = false; cl.userData.noChunk = true; CLOUDS.mesh = cl; driftClouds(0); scene.add(cl);
  // attāluma zīmes ik pēc 100 m
  for (let z = 100; z <= CITY_Z; z += 100) { const sp = label(`${z} m`, '#ffffff', '#1b2140cc', 26); sp.position.set(-35, 15, z); sp.scale.set(10, 3.4, 1); scene.add(sp);
    const pole = new T3.Mesh(POLE, mat(0x8a8f99)); pole.position.set(-35, 6.5, z); scene.add(pole); }
}
const POLE = new T3.CylinderGeometry(.15, .15, 13, 5);
// mākoņi lēni slīd vējā (pa x, aiz ±900 m – miglā – atgriežas otrā pusē)
const CLOUDS = [];
function driftClouds(dt) { const m = CLOUDS.mesh; if (!m) return; CLOUDS.forEach((c, i) => { c.x += c.v * dt; if (c.x > 900) c.x -= 1800; m.setMatrixAt(i, m4.compose(v3.set(c.x, c.y, c.z), q0, c.sc)); }); m.instanceMatrix.needsUpdate = true; }
// dekoratīvi putnu bariņi tālumā (V formā, vicina spārnus) – bez sadursmēm, viena instancēta mēģa (lēti telefonam)
const DB = { fl: [] };
{ const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([0, 0, .3, -1, .45, -.2, 0, 0, -.15, 0, 0, .3, 0, 0, -.15, 1, .45, -.2], 3));
  DB.m = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ color: 0x2b2f38, side: T3.DoubleSide }), 36); DB.m.frustumCulled = false; scene.add(DB.m);
  for (let f = 0; f < 6; f++) DB.fl.push({ c: new T3.Vector3(), h: 0, sp: 0, ph: Math.random() * 9, init: false }); }
const dbf = new T3.Vector3(), dbq = new T3.Quaternion(), dbe = new T3.Euler(), dbs = new T3.Vector3();
function updateDecoBirds(dt) { camera.getWorldDirection(dbf); dbf.y = 0; if (dbf.lengthSq() < .01) dbf.set(0, 0, 1); dbf.normalize(); const cp = camera.position;
  DB.fl.forEach((f, fi) => { tmp.copy(f.c).sub(cp); const ahead = tmp.x * dbf.x + tmp.z * dbf.z;
    if (!f.init || tmp.length() > 750 || ahead < -150) { const d = rnd(f.init ? 380 : 120, 520), sd = rnd(-260, 260); f.c.set(cp.x + dbf.x * d - dbf.z * sd, Math.max(35, cp.y + rnd(-10, 50)), cp.z + dbf.z * d + dbf.x * sd); f.h = rnd(0, 6.28); f.sp = rnd(6, 10); f.init = true; }
    f.h += Math.sin(performance.now() / 4000 + fi) * .1 * dt; f.c.x += Math.sin(f.h) * f.sp * dt; f.c.z += Math.cos(f.h) * f.sp * dt; f.ph += dt * 7;
    for (let k = 0; k < 6; k++) { const row = Math.ceil(k / 2), sx = k ? (k % 2 ? -1 : 1) * row * 2.2 : 0, sz = -row * 1.8, ch = Math.cos(f.h), sh = Math.sin(f.h);
      v3.set(f.c.x + sx * ch + sz * sh, f.c.y + Math.sin(f.ph * .3 + k) * .4, f.c.z - sx * sh + sz * ch); dbq.setFromEuler(dbe.set(0, f.h, 0)); dbs.set(1.1, Math.sin(f.ph + k * .7), 1.1);
      DB.m.setMatrixAt(fi * 6 + k, m4.compose(v3, dbq, dbs)); } });
  DB.m.instanceMatrix.needsUpdate = true; }
// ---- diena un nakts (kā citās spēlēs: 6 min diennakts, sākas 10:00; naktī 21–6) ----
const DAYLEN = 360; let DAYT = 0; const DAY0 = 10 / 24 * DAYLEN;
const hourNow = () => ((DAYT + DAY0) % DAYLEN) / DAYLEN * 24, isNight = () => { const h = hourNow(); return h >= 21 || h < 6; };
function dayLight() { const h = hourNow(); if (h >= 7 && h < 19) return 1; if (h >= 21 || h < 5) return 0; return h < 12 ? (h - 5) / 2 : 1 - (h - 19) / 2; }
const UNIGHT = { value: 0 }, CLOUDM = new T3.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa7b5 }), SKY = [new T3.Color(0x0b1430), new T3.Color(0x6fa9e0), new T3.Color(0xff9a6a)], FOGC = [new T3.Color(0x1a2440), new T3.Color(0x93aac2)];
const STARS = (() => { const n = 700, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, t = Math.random() * 6.28, r = Math.sqrt(1 - u * u); a[i * 3] = r * Math.cos(t) * 1200; a[i * 3 + 1] = Math.abs(u) * 1200 + 60; a[i * 3 + 2] = r * Math.sin(t) * 1200; }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(a, 3)); const s = new T3.Points(g, new T3.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); s.frustumCulled = false; scene.add(s); return s; })();
let dayKey = -1;
function applyDay() { const d = dayLight(), k = Math.round(d * 60) + (isNight() ? 1000 : 0); if (k === dayKey) return; dayKey = k;
  const dusk = d > 0 && d < 1 ? 1 - Math.abs(d - .5) * 2 : 0;
  scene.background.copy(SKY[0]).lerp(SKY[1], d).lerp(SKY[2], dusk * .5); scene.fog.color.copy(FOGC[0]).lerp(FOGC[1], d).lerp(SKY[2], dusk * .35);
  const hk = typeof GFX !== 'undefined' && GFX.hi ? 1 : 0; hemi.intensity = (.26 + .42 * d) * (1 - .3 * hk); sun.intensity = (.12 + .85 * d) * (1 + .25 * hk); // ar ēnām – vairāk saules, mazāk debess gaismas sun.color.setHex(dusk > .3 ? 0xffb27a : 0xfff4e0);
  UNIGHT.value = 1 - d; CLOUDM.emissive.setHex(d > .5 ? 0x9aa7b5 : 0x2a3348); CLOUDM.color.setHex(d > .5 ? 0xffffff : 0x8a96b8); DB.m.material.color.setHex(d > .5 ? 0x2b2f38 : 0x0c1020); LAMPM.color.setHex(d < .5 ? 0xffd27a : 0xd8dde6); STARS.material.opacity = Math.max(0, 1 - d * 2.5); hudKey = ''; }
const LAMPM = new T3.MeshBasicMaterial({ color: 0xd8dde6 }), KKMAT = {};
// KayKit materiāls: 'K' – City Builder Bits, 'F' – Forest Nature Pack (kaykit.glb; null, ja nav ielādēts)
function kkMat(set) { set = set || 'K'; if (KKMAT[set]) return KKMAT[set]; const src = CITYM[set === 'K' ? 'K_bench' : 'F_Tree_1_A']; return src ? (KKMAT[set] = new T3.MeshLambertMaterial({ map: src.material.map })) : null; }
function mergeGeos(list) { const pos = [], nor = []; list.forEach(g => { g = g.index ? g.toNonIndexed() : g; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); return g; }
// pilsētas instancētos objektus sadala 350 m gabalos pa z un zīmē tikai tuvos gabalus (telefonā mazāk trijstūru → neraustās)
const CHUNKS = [], CH = 350;
// lod: 'near' – detalizētie modeļi tikai tuvajos gabalos; 'far' – vienkāršie aizstājēji tikai tālāk (telefonam mazāk trijstūru)
function chunkCity(list) { for (const m of list) { if (!m.isInstancedMesh || m.userData.noChunk) continue; const groups = new Map(), mt = new T3.Matrix4(), c = new T3.Color(), lod = m.userData.lod;
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mt); const k = Math.floor(mt.elements[14] / CH); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
  if (groups.size < 2 && !lod) { if (m.userData.cast) m.castShadow = true; m.receiveShadow = true; continue; } scene.remove(m);
  groups.forEach((ids, k) => { const s = new T3.InstancedMesh(m.geometry, m.material, ids.length); s.frustumCulled = false;
    ids.forEach((i, j) => { m.getMatrixAt(i, mt); s.setMatrixAt(j, mt); if (m.instanceColor) { m.getColorAt(i, c); s.setColorAt(j, c); } });
    scene.add(s); CHUNKS.push({ s, k, lod, cast: !!m.userData.cast, z0: k * CH - 80, z1: (k + 1) * CH + 80 }); }); } }
// sākumā visus gabalus vienreiz uzzīmē (GPU saņem buferus/šeiderus uzreiz → lidojumā nav aizķeršanās, kad parādās jauns gabals)
function warmUp() { CHUNKS.forEach(c => c.s.visible = true); renderer.compile(scene, camera); renderer.render(scene, camera); }
function cullChunks() { const z = camera.position.z, kc = Math.floor(z / CH);
  for (const c of CHUNKS) { const near = c.k >= kc && c.k <= kc + 1; c.s.visible = c.z1 > z - (FPV.back ? 750 : 220) && c.z0 < z + 1300 && (c.lod === 'near' ? near : c.lod === 'far' ? !near : true); } }
function label(text, fg, bg, size) { const t = tex(256, 88, (g, w, h) => { g.fillStyle = bg; const r = 26; g.beginPath(); g.moveTo(r, 4); g.arcTo(w - 4, 4, w - 4, h - 4, r); g.arcTo(w - 4, h - 4, 4, h - 4, r); g.arcTo(4, h - 4, 4, 4, r); g.arcTo(4, 4, w - 4, 4, r); g.fill();
  g.fillStyle = fg; g.font = `900 ${size * 2}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
  return new T3.Sprite(new T3.SpriteMaterial({ map: t, depthWrite: false, fog: false })); }
function wedgeGeo() { // prizma: aizmugurē augstums 1, uz priekšu (z) slīpi lejā līdz 0
  const p = [-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0, -.5, 0, 1, .5, 0, 1], f = [[3, 2, 5], [3, 5, 4], [0, 1, 2], [0, 2, 3], [0, 4, 5], [0, 5, 1], [0, 3, 4], [1, 5, 2]], pos = [], uv = [];
  const U = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 1], [1, 1]];
  f.forEach(tri => tri.forEach(i => { pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); uv.push(U[i][0], i >= 4 ? 4 : i >= 2 ? 0 : 0); }));
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
// rampas izskats pēc rampas līmeņa: papīra (0–7) → koka (8–17) → tērauda (18+)
const rampStyle = () => save.ramp < 8 ? 'paper' : save.ramp < 18 ? 'wood' : 'steel';
const RSTY = { paper: { rail: 0xc9a272, post: 0xb8915c, under: 0x9c8c6c, sup: 0xb8915c, beam: 0xc9a272, plat: 0xa89878, led: false },
  wood: { rail: 0x6e4a2a, post: 0x5a3b22, under: 0x5a3b22, sup: 0x7a5230, beam: 0x6e4a2a, plat: 0x8a5a34, led: false },
  steel: { rail: 0x454b56, post: 0x2b2f36, under: 0x1c2027, sup: 0x3b414c, beam: 0x2b3039, plat: 0x2c313a, led: true } };
// rampas tekstūra: u – viss šķērsgriezums (0..1, vidū grīda), v – 24 m garumā
const RTEX = {};
function rampTex(st) { st = st || 'steel'; if (RTEX[st]) return RTEX[st]; const F0 = .293, F1 = .707;
  if (st === 'paper') return RTEX[st] = tex(512, 256, (g, w, h) => { const U = u => u * w; // papīrs: rūtiņu lapa, līmlente, ar zīmuli zīmētas bultas
    g.fillStyle = '#cbbf9f'; g.fillRect(0, 0, w, h); g.fillStyle = '#dcd2b8'; g.fillRect(U(F0), 0, U(F1 - F0), h); g.fillStyle = '#c9a272'; g.fillRect(0, 0, U(.066), h); g.fillRect(U(.934), 0, U(.066), h);
    g.fillStyle = '#6f9cc8'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); g.fillStyle = '#6f9cc888'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    g.fillStyle = '#d9534f'; g.fillRect(U(F0) - 4, 0, 4, h); g.fillRect(U(F1), 0, 4, h);
    g.fillStyle = '#f2d98c99'; for (let i = 0; i < 6; i++) { g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() - .5); g.fillRect(-30, -7, 60, 14); g.restore(); }
    g.strokeStyle = '#4a4f5acc'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; for (const cy of [80, 112]) { g.beginPath(); g.moveTo(w * .45, cy + 22); g.lineTo(w / 2, cy); g.lineTo(w * .55, cy + 22); g.stroke(); } }, true);
  if (st === 'wood') return RTEX[st] = tex(512, 256, (g, w, h) => { const U = u => u * w; // koks: dēļi ar šķiedrām, naglas, balti krāsotas bultas
    g.fillStyle = '#9a6a3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#b07a48'; g.fillRect(U(F0), 0, U(F1 - F0), h); g.fillStyle = '#6e4a2a'; g.fillRect(0, 0, U(.066), h); g.fillRect(U(.934), 0, U(.066), h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = '#00000055'; g.fillRect(0, y, w, 2); g.fillStyle = '#2a1a0e'; for (let x = 20; x < w; x += 64) { g.fillRect(x, y + 6, 3, 3); g.fillRect(x, y + 24, 3, 3); } }
    g.strokeStyle = '#5a3a1e44'; g.lineWidth = 1.5; for (let i = 0; i < 160; i++) { const y = Math.random() * h, x = Math.random() * w; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 2, x + 40, y - 2, x + 70, y + 1); g.stroke(); }
    g.strokeStyle = '#f5ecd8dd'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; for (const cy of [80, 108, 136]) { g.beginPath(); g.moveTo(w * .45, cy + 22); g.lineTo(w / 2, cy); g.lineTo(w * .55, cy + 22); g.stroke(); } }, true);
  return RTEX[st] = tex(512, 256, (g, w, h) => { const U = u => u * w; // tērauds: tumšs segums, bultas, apmales, ātruma svītras
  g.fillStyle = '#20252e'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2f38'; g.fillRect(U(F0), 0, U(F1 - F0), h); // sienas / grīda
  g.fillStyle = '#7e8794'; g.fillRect(0, 0, U(.066), h); g.fillRect(U(.934), 0, U(.066), h); // augšmala
  g.fillStyle = '#00000040'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); for (const u of [.12, .25, .44, .56, .75, .88]) g.fillRect(U(u), 0, 2, h); // paneļu šuves
  g.fillStyle = '#ffffff10'; for (let i = 0; i < 500; i++) g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  for (const [u, c, wd] of [[.16, '#ff7a1a', 9], [.84, '#ff7a1a', 9], [.185, '#ffffffaa', 3], [.815, '#ffffffaa', 3]]) { g.fillStyle = c; g.fillRect(U(u) - wd / 2, 0, wd, h); } // ātruma svītras
  for (let y = 0; y < h; y += 32) [[F0 - .016, F0], [F1, F1 + .016]].forEach(([a, b]) => { g.fillStyle = (y / 32) % 2 ? '#ffffff' : '#e53935'; g.fillRect(U(a), y, U(b - a), 32); }); // apmales
  g.fillStyle = '#ffffffcc'; for (let y = 8; y < h; y += 64) g.fillRect(w / 2 - 2, y, 4, 34); // vidus līnija
  g.strokeStyle = '#ffd34dd0'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; // bulta uz priekšu (tekstūrā uz augšu)
  for (const cy of [80, 108, 136]) { g.beginPath(); g.moveTo(w * .45, cy + 22); g.lineTo(w / 2, cy); g.lineTo(w * .55, cy + 22); g.stroke(); } }, true); }

// ---- milzu rampa (U formas šķērsgriezums) ----
let RAMP = null, rampGroup = null, GATE = null, gateA = 0, leverK = 0;
function buildRamp(H) {
  if (rampGroup) { scene.remove(rampGroup); rampGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  RAMP = rampProfile(H); rampGroup = new T3.Group(); scene.add(rampGroup);
  const cs = []; const FW = 5, RR = 3.5; // sienas 3,5 m (bija 8 m – par augstu) cs.push([-FW - RR - 1.6, RR]); cs.push([-FW - RR, RR]);
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * (1 - i / 8); cs.push([-FW - RR * Math.cos(Math.PI / 2 - a) + 0 * a, RR - RR * Math.sin(Math.PI / 2 - a)]); }
  // pārrēķina: ceturtdaļaplis no sienas augšas līdz grīdai
  cs.length = 0; cs.push([-FW - RR - 1.6, RR]); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; cs.push([-FW - RR * Math.cos(a), RR - RR * Math.sin(a)]); }
  const half = cs.slice(), full = half.concat(half.slice().reverse().map(([x, y]) => [-x, y]));
  const pts = RAMP.pts.filter((p, i) => i % 3 === 0 || i === RAMP.pts.length - 1), pos = [], uv = [], idx = [], n = full.length;
  let ux = [0]; for (let j = 1; j < n; j++) ux.push(ux[j - 1] + Math.hypot(full[j][0] - full[j - 1][0], full[j][1] - full[j - 1][1]));
  pts.forEach(p => full.forEach(([x, y], j) => { pos.push(x, p.y + y, p.z); uv.push(1 - ux[j] / ux[n - 1], p.s / 24); }));
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const ST = rampStyle(), SC = RSTY[ST], rt = rampTex(ST); const rm = new T3.MeshLambertMaterial({ map: rt, side: T3.DoubleSide }); const rmm = new T3.Mesh(g, rm); rmm.receiveShadow = true; rampGroup.add(rmm);
  // margas pa malām (gludas caurules) + apakšpuse tumšāka
  const rail = pts.filter((p, i) => i % 2 === 0).map(p => new T3.Vector3(0, p.y + RR + 1.05, p.z));
  [-1, 1].forEach(sx => { const c = new T3.CatmullRomCurve3(rail.map(v => new T3.Vector3(sx * (FW + RR + 1.1), v.y, v.z)));
    rampGroup.add(new T3.Mesh(new T3.TubeGeometry(c, Math.min(400, rail.length * 2), .16, 6, false), mat(SC.rail)));
    // LED līnija sienas augšmalā (spīd arī naktī) – tikai tērauda rampai
    if (SC.led) { const led = new T3.CatmullRomCurve3(rail.map(v => new T3.Vector3(sx * (FW + RR + .05), v.y - 1.0, v.z)));
    rampGroup.add(new T3.Mesh(new T3.TubeGeometry(led, Math.min(400, rail.length * 2), .09, 5, false), new T3.MeshBasicMaterial({ color: 0x2fe6ff }))); }
    const posts = rail.filter((v, i) => i % 3 === 0), pI = new T3.InstancedMesh(new T3.CylinderGeometry(.07, .07, 1.05, 5).translate(0, -.52, 0), mat(SC.post), posts.length);
    posts.forEach((v, i) => pI.setMatrixAt(i, m4.compose(v3.set(sx * (FW + RR + 1.1), v.y, v.z), q0, new T3.Vector3(1, 1, 1)))); rampGroup.add(pI); });
  const under = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: SC.under, side: T3.BackSide })); under.position.y = -.25; rampGroup.add(under);
  rm.side = T3.FrontSide;
  // balsti
  const sup = pts.filter((p, i) => i % 4 === 0), sI = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1).translate(0, .5, 0), mat(SC.sup), sup.length * 2);
  sup.forEach((p, i) => [-11, 11].forEach((x, k) => sI.setMatrixAt(i * 2 + k, m4.compose(v3.set(x, 0, p.z), q0, new T3.Vector3(1.1, Math.max(.1, p.y - .3), 1.1))))); rampGroup.add(sI);
  // šķērssijas starp balstiem ik 12 m augstumā (kopne)
  const bm = []; sup.forEach(p => { for (let y = 10; y < p.y - 2; y += 12) bm.push([p.z, y]); });
  const bI = new T3.InstancedMesh(new T3.BoxGeometry(22, .5, .5), mat(SC.beam), Math.max(1, bm.length)); bm.forEach(([z, y], i) => bI.setMatrixAt(i, m4.compose(v3.set(0, y, z), q0, new T3.Vector3(1, 1, 1)))); bI.count = bm.length; rampGroup.add(bI);
  // starta platforma ar darbnīcu
  const p0 = RAMP.pts[0], plat = new T3.Mesh(new T3.BoxGeometry(34, 2, 26), mat(SC.plat));
  const hz = tex(128, 16, (g2, w) => { g2.fillStyle = '#1b1b1f'; g2.fillRect(0, 0, w, 16); g2.fillStyle = '#ffd34d'; for (let i = -1; i < 9; i++) { g2.beginPath(); g2.moveTo(i * 16, 16); g2.lineTo(i * 16 + 8, 0); g2.lineTo(i * 16 + 16, 0); g2.lineTo(i * 16 + 8, 16); g2.fill(); } }, true); hz.repeat.set(4, 1);
  const edge = new T3.Mesh(new T3.BoxGeometry(34.2, .7, .3), new T3.MeshLambertMaterial({ map: hz })); edge.position.set(0, p0.y - .38, p0.z - .17); rampGroup.add(edge); plat.position.set(0, p0.y - 1.03, p0.z - 13.05); rampGroup.add(plat);
  const gar = new T3.Mesh(new T3.BoxGeometry(16, 8, 10), mat(0xe8c9a8)); gar.position.set(0, p0.y + 4, p0.z - 20); rampGroup.add(gar);
  const door = new T3.Mesh(new T3.BoxGeometry(9, 5.5, .2), mat(0x3d4552)); door.position.set(0, p0.y + 2.75, p0.z - 14.9); rampGroup.add(door);
  const sign = label('🔧 DARBNĪCA', '#2b1a00', '#ffd34d', 22); sign.position.set(0, p0.y + 9.6, p0.z - 14.8); sign.scale.set(9, 3.1, 1); rampGroup.add(sign);
  // starta barjera – atveras, kad novelk sviru
  GATE = new T3.Group(); GATE.position.set(-7, p0.y, p0.z + 4.2); rampGroup.add(GATE);
  [-7, 7].forEach(x => { const post = new T3.Mesh(new T3.BoxGeometry(.4, 3.2, .4).translate(0, 1.6, 0), mat(0x3d4552)); post.position.set(x, p0.y, p0.z + 4.2); rampGroup.add(post); });
  const bt = tex(128, 16, (g2, w) => { for (let i = 0; i < 8; i++) { g2.fillStyle = i % 2 ? '#ffffff' : '#e53935'; g2.fillRect(i * w / 8, 0, w / 8, 16); } });
  const bar = new T3.Mesh(new T3.BoxGeometry(14, .22, .18).translate(7, 0, 0), new T3.MeshLambertMaterial({ map: bt })); bar.position.y = 2.1; GATE.add(bar); GATE.userData.bar = bar;
  const tower = new T3.Mesh(new T3.BoxGeometry(30, 1, 22).translate(0, .5, 0), mat(0x353b46));
  const big = label('MEGA RAMPA', '#ffd34d', '#15181dee', 30); big.position.set(0, p0.y + 13.5, p0.z - 20); big.scale.set(16, 5.5, 1); rampGroup.add(big); tower.scale.y = p0.y - 2; tower.position.set(0, 0, p0.z - 12); rampGroup.add(tower);
}

// ================= Braucamrīki un tēls =================
const isCol = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const LOOKC = () => ({ skin: isCol(LOOK.skin) ? LOOK.skin : '#f2c9a0', body: isCol(LOOK.hood) ? LOOK.hood : '#e53935', pants: isCol(LOOK.pants) ? LOOK.pants : '#2b3a67', helm: isCol(LOOK.hood) && LOOK.hood !== '#eceff1' ? '#f5f5f5' : '#ffd34d', stripe: isCol(LOOK.cap) ? LOOK.cap : '#1b1b1f' });
// Kenney Mini Characters oriģinālās krāsas tekstūrā: krekls, bikses, mati (tās pašas, ko Graffiti SPR.chars) – pārkrāso pēc LOOK
const MINIC = { 'male-a': ['#3da679', '#5f74ca', '#3e3e44'], 'male-b': ['#e76047', '#5f74ca', '#d07b56'], 'male-c': ['#5f74ca', '#3e3e44', '#d07b56'], 'male-d': ['#3e3e44', '#3e3e44', '#d07b56'], 'male-e': ['#dcdce9', '#3e3e44', '#995a41'], 'male-f': ['#3da679', '#dd9f79', '#3e3e44'], 'male-g': ['#9391c1', '#d07b56', '#66638b'],
  'female-a': ['#8158cf', '#5f74ca', '#3e3e44'], 'female-b': ['#e7b96f', '#8158cf', '#dd9f79'], 'female-c': ['#5f74ca', '#66638b', '#66638b'], 'female-d': ['#66638b', '#66638b', '#dd9f79'], 'female-e': ['#dcdce9', '#3e3e44', '#3e3e44'], 'female-f': ['#3e3e44', '#5f74ca', '#995a41'] };
function lookTex(map, ch) { const img = map && map.image, C = MINIC[ch]; if (!img || !C) return null; const hx = h => isCol(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : null;
  const pairs = [[C[0], hx(LOOK.hood)], [C[1], hx(LOOK.pants)], [C[2], hx(LOOK.cap)]].filter(p => p[1]); if (!pairs.length) return null;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  pairs.forEach(([from, to]) => { const f = hx(from); for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - f[0]) + Math.abs(px[i + 1] - f[1]) + Math.abs(px[i + 2] - f[2]) < 24) { px[i] = to[0]; px[i + 1] = to[1]; px[i + 2] = to[2]; } });
  g.putImageData(d, 0, 0); const t = new T3.CanvasTexture(c); t.flipY = map.flipY; t.encoding = map.encoding; t.magFilter = map.magFilter; t.minFilter = map.minFilter; return t; }
// pilots pēc LOOK.ch (var izsaukt atkārtoti, ja izskats mainās)
async function loadPilot() { const ch = MINIC[LOOK.ch] ? LOOK.ch : 'male-a', ld = new T3.GLTFLoader();
  const pg = await new Promise(r => ld.load('models/pilot/character-' + ch + '.glb?v=1', r, undefined, () => r(null))); if (!pg || !T3.SkeletonUtils) return;
  let map = null; pg.scene.traverse(o => { if (o.isMesh && !map) map = o.material.map; }); const tt = lookTex(map, ch);
  pg.scene.traverse(o => { if (o.isMesh) o.material = new T3.MeshLambertMaterial({ map: tt || o.material.map, skinning: !!o.isSkinnedMesh }); });
  const bb = new T3.Box3().setFromObject(pg.scene); PILOT = { scene: pg.scene, anims: pg.animations, k: 1.33 / (bb.max.y - bb.min.y), ch }; }
// ---- Blendera modeļi (models.glb; avots models_src.blend): katrs objekts – atsevišķa daļa, materiālu nosaukumi nosaka krāsu ----
const MODELS = {}, CITYM = {}, FACT = new T3.Texture(); FACT.encoding = T3.sRGBEncoding; let PILOT = null;
function loadModels(cb) {
  const go2 = () => { try { const ld = new T3.GLTFLoader(), get = u => new Promise(r => ld.load(u, g => r(g.scene), undefined, () => r(null)));
    (async () => { const g = await get('models.glb?v=4'); if (g) g.children.forEach(o => { MODELS[o.name] = o; });
      for (const f of ['models/kaykit.glb?v=1', 'models/bgpeople.glb?v=1']) { const cg = await get(f); if (cg) cg.traverse(o => { if (!o.isMesh) return; if (!o.geometry.attributes.normal) { o.geometry = o.geometry.toNonIndexed(); o.geometry.computeVertexNormals(); } CITYM[o.name.replace(/\.\d+$/, '')] = o; }); } // pilsēta (KayKit) un fona cilvēki (Quaternius) – CC0
      await new Promise(r => new T3.TextureLoader().load('models/kk_facade.png?v=1', t => { FACT.image = t.image; FACT.anisotropy = ANISO; FACT.needsUpdate = true; r(); }, undefined, r));
      // pilots/vadītājs – Kenney Mini Character ar skeletu un animācijām (pozas); vajag SkeletonUtils klonēšanai
      try { if (!T3.SkeletonUtils) await new Promise((res, rej) => { const s2 = document.createElement('script'); s2.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js'; s2.onload = res; s2.onerror = rej; document.head.appendChild(s2); });
        await loadPilot(); } catch (e) {}
      cb(); })(); } catch (e) { cb(); } };
  if (T3.GLTFLoader) return go2();
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js'; s.onload = go2; s.onerror = () => cb(); document.head.appendChild(s);
}
const GLASS = {};
// klons ar Lambert materiāliem; tint – { materiāla_nosaukums: krāsa }
function mdl(name, tint) { const src = MODELS[name]; if (!src) return null; const o = src.clone(true);
  o.traverse(m => { if (!m.isMesh) return; const mm = m.material, nm = mm.name, c = tint && tint[nm] != null ? tint[nm] : mm.color.getHex();
    if (nm === 'glass') m.material = GLASS[c] || (GLASS[c] = new T3.MeshLambertMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false }));
    else m.material = mat(c); });
  return o; }
function geoOf(name, matName) { const src = MODELS[name]; if (!src) return null; let g = null; src.traverse(m => { if (m.isMesh && m.material.name === matName && !g) g = m.geometry.clone().applyMatrix4(new T3.Matrix4().makeTranslation(...src.position.toArray())); }); return g; }
// spēlētāja tēls – Kenney Mini Character (pozas no animācijām); fona cilvēki – Quaternius (instancēti pilsētā)
const MINIPOSE = { sit: ['drive', .4], stand: ['idle', .5], crouch: ['crouch', .4], wave: ['emote-yes', .35], splat: ['static', 0], chute: ['fall', .3] };
function makePersonMini(pose) { const o = T3.SkeletonUtils.clone(PILOT.scene), g = new T3.Group(); o.scale.setScalar(PILOT.k); g.add(o);
  g.userData = { mini: true, mx: new T3.AnimationMixer(o) }; setPose(g, pose); return g; }
function makePerson(pose) { if (PILOT) return makePersonMini(pose); if (MODELS.Torso) return makePerson2(pose); const c = LOOKC(), g = new T3.Group(), B = (w, h, d) => new T3.BoxGeometry(w, h, d);
  const legs = new T3.Group(); [-.1, .1].forEach(x => { const l = new T3.Mesh(B(.16, .6, .18).translate(0, -.3, 0), mat(c.pants)); l.position.x = x; legs.add(l); }); legs.position.y = .6; g.add(legs);
  const torso = new T3.Mesh(B(.44, .52, .28).translate(0, .26, 0), mat(c.body)); torso.position.y = .6; g.add(torso);
  const arms = []; [-.29, .29].forEach(x => { const a = new T3.Mesh(B(.12, .46, .14).translate(0, -.23, 0), mat(c.body)); a.position.set(x, 1.08, 0); g.add(a); arms.push(a); });
  const head = new T3.Mesh(new T3.SphereGeometry(.17, 12, 9), mat(c.skin)); head.position.y = 1.32; g.add(head);
  const helm = new T3.Mesh(new T3.SphereGeometry(.205, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55), mat(c.helm)); helm.position.y = 1.34; g.add(helm);
  const strip = new T3.Mesh(new T3.BoxGeometry(.06, .05, .42), mat(c.stripe)); strip.position.set(0, 1.53, 0); g.add(strip);
  const visor = new T3.Mesh(new T3.BoxGeometry(.3, .07, .06), mat(0x223047)); visor.position.set(0, 1.36, .17); g.add(visor);
  g.userData = { legs, torso, arms, head };
  setPose(g, pose); return g; }
function makePerson2(pose) { const c = LOOKC(), t = { skin: c.skin, body: c.body, pants: c.pants, helm: c.helm }, g = new T3.Group();
  const legs = new T3.Group(); legs.position.y = .6; g.add(legs); ['LegL', 'LegR'].forEach(n => { const l = mdl(n, t); l.position.y = 0; legs.add(l); });
  const torso = mdl('Torso', t); g.add(torso); const arms = ['ArmL', 'ArmR'].map(n => { const a = mdl(n, t); g.add(a); return a; });
  const head = mdl('Head', t); g.add(head); const helm = mdl('Helmet', t); g.add(helm);
  g.userData = { legs, torso, arms, head }; setPose(g, pose); return g; }
function setPose(p, pose) { const u = p.userData;
  if (u.mini) { const [n, t] = MINIPOSE[pose] || MINIPOSE.stand, clip = PILOT.anims.find(a => a.name === n) || PILOT.anims[0]; u.mx.stopAllAction(); u.mx.clipAction(clip).play(); u.mx.setTime(t); return; } u.legs.rotation.x = pose === 'sit' ? -Math.PI / 2 : 0; u.legs.position.y = pose === 'sit' ? .62 : .6; u.torso.rotation.x = pose === 'crouch' ? .45 : 0;
  u.arms.forEach(a => { a.rotation.x = pose === 'sit' ? -1.1 : pose === 'crouch' ? -1.2 : pose === 'wave' || pose === 'splat' ? 0 : -.3; a.rotation.z = pose === 'wave' ? (a.position.x > 0 ? -2.6 : .2) : pose === 'chute' ? (a.position.x > 0 ? -2.8 : 2.8) : pose === 'splat' ? (a.position.x > 0 ? 2.3 : -2.3) : 0; });
  u.legs.children.forEach((l, i) => { l.rotation.z = pose === 'splat' ? (i ? .32 : -.32) : 0; });
  if (pose === 'crouch') { u.legs.scale.y = .8; } else u.legs.scale.y = 1; }

const WING_C = [0, 0xc9a26b, 0xe0c08a, 0xff6b8a, 0x4fc3f7, 0xffffff];
// ---- braucamrīki no Blendera modeļiem: katra daļa atsevišķi (avārijā lido pati) ----
function buildVehicle2(vid, sel, st) {
  const g = new T3.Group(), parts = [], V = { g, parts, spin: null, flames: [], pilot: null, body: null, len: 4 }; g.rotation.order = 'YXZ';
  const put = (o, x, y, z, kind) => { if (!o) return null; o.position.x += x; o.position.y += y; o.position.z += z; g.add(o); parts.push(o); o.userData.kind = kind || 'p'; return o; };
  const add = (geo, m, x, y, z, kind) => put(new T3.Mesh(geo, m), x, y, z, kind), Cyl = (r1, r2, h, n) => new T3.CylinderGeometry(r1, r2, h, n || 16);
  if (vid === 'plane') {
    // virsbūve: 0 – kartupelis, tad kartona kaste, saplākšņa, alumīnija, sacīkšu, reaktīvā (aug līdz ar līmeni)
    const bL = sel.body || 0, bT = bL ? VEH.plane.slots.body.lv[bL].tier : -1, s = .74 + bL * .012, hb = (sel.wheel ? .84 : .53) * (.6 + .4 * s);
    const af = new T3.Group(); af.position.set(0, hb, 0); af.scale.setScalar(s); g.add(af);
    const putA = (o, kind) => { if (!o) return null; af.add(o); parts.push(o); o.userData.kind = kind || 'p'; return o; };
    const CARD = 0xc9a26b, pc = [0xe0c08a, 0xb8c0cc, 0xe8483e, 0x3d5afe][Math.max(0, bT - 1)] || 0xe8483e;
    if (bT < 0) { // kartupelis ar acīm
      const pg = new T3.SphereGeometry(1, 20, 14), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), k = 1 + .09 * Math.sin(x * 5 + z * 3) * Math.cos(y * 4 - z * 2) + .05 * Math.sin(z * 9); pp.setXYZ(i, x * k * .55, y * k * .48, z * k * 1.15); }
      pg.computeVertexNormals(); V.body = putA(new T3.Mesh(pg, mat(0xb5884e)), 'body');
      [-.2, .2].forEach(x => { const e = putA(new T3.Mesh(new T3.SphereGeometry(.11, 10, 8), mat(0xffffff))); e.position.set(x, .18, 1.02); const pu = new T3.Mesh(new T3.SphereGeometry(.055, 8, 6), mat(0x111111)); pu.position.set(0, 0, .08); e.add(pu); });
      for (let i = 0; i < 6; i++) { const d = putA(new T3.Mesh(new T3.SphereGeometry(.05, 6, 4), mat(0x7a5530))); d.position.set(Math.sin(i * 2.3) * .5, Math.cos(i * 1.7) * .4, -.8 + i * .3); }
    } else if (bT === 0) { // kartona kaste ar līmlenti
      V.body = putA(new T3.Mesh(new T3.BoxGeometry(1.05, .95, 3.4), mat(CARD)), 'body'); const tp = putA(new T3.Mesh(new T3.BoxGeometry(.28, .97, 3.42), mat(0xe8d9a8))); tp.position.y = .005;
      [-1, 1].forEach(sx => { const fl = putA(new T3.Mesh(new T3.BoxGeometry(.5, .03, 1.2), mat(0xb8915c))); fl.position.set(sx * .5, .55, -.6); fl.rotation.z = sx * .5; });
    } else if (MODELS.P6Body) { V.body = putA(mdl(bT >= 4 ? 'JBody' : 'P6Body', { paint: pc }), 'body'); } // gatavie modeļi: 1.–3. pakāpe – Cessna (Vojtěch Balák), 4. – reaktīvā (jeremy)
    else { V.body = putA(mdl('Body', { paint: pc }), 'body'); if (bT >= 3) putA(mdl('Nose')); if (bT >= 2) putA(mdl('Canopy')); else putA(mdl('Nose', { white: CARD })); }
    const KM = bT >= 1 && MODELS.P6Body ? (bT >= 4 ? 'J' : 'P6') : null;
    // izmēri virsbūves telpā: priekšgals, aizmugure, augša, apakša – lai propelleris, aste un pilots ir piestiprināti
    const D = bT < 0 ? { f: 1.12, b: -1.05, t: .44, u: -.44, fy: -.12 } : bT === 0 ? { f: 1.7, b: -1.7, t: .475, u: -.475, fy: 0 } : { f: 2.32, b: -1.85, t: .55, u: -.5, fy: 0 };
    if (!KM) [putA(mdl('Fin', { paint: bT <= 0 ? CARD : pc })), putA(mdl('HStab', { white: bT <= 0 ? CARD : 0xf5f5f5 }))].forEach(o => { o.position.z += D.b + 1.85; o.position.y += D.fy; });
    // gatavā modeļa spārni: platums mērogots pēc nopirktajiem spārniem (bez spārniem – nav)
    if (st.S && KM) { const half = KM === 'J' ? 1.9 : 2.5, k = clamp(st.span / 2 / (half * s), .6, 1.9), wc = WING_C[VEH.plane.slots.wing.lv[sel.wing].tier + 1];
      ['WingL', 'WingR'].forEach(n => { const w = putA(mdl(KM + n, { white: wc, paint: pc }), 'wing'); w.scale.x = k; }); }
    else if (st.S) { const b = st.span, c = st.chord; ['WingL', 'WingR'].forEach(n => { const w = put(mdl(n, { wing: WING_C[sel.wing ? VEH.plane.slots.wing.lv[sel.wing].tier + 1 : 0] }), 0, hb, 0, 'wing'); w.scale.set(b / 2, Math.min(1.4, c * 1.2), c); }); }
    if (sel.wheel) { const wr = .2 + sel.wheel * .004; [-.55, .55].forEach(x => { const w = put(mdl('Wheel'), x, wr, .45); w.scale.setScalar(wr); add(Cyl(.035, .035, hb - wr - .2, 6), mat(0x9aa0aa), x * .8, wr + (hb - wr - .2) / 2, .45); });
      const tw = put(mdl('Wheel'), 0, .1, D.b * s * .85); tw.scale.setScalar(.1); add(Cyl(.03, .03, hb - .2, 6), mat(0x9aa0aa), 0, .1 + (hb - .2) / 2, D.b * s * .85); }
    const e = sel.eng ? [1, 2, 3, 3, 4][VEH.plane.slots.eng.lv[sel.eng].tier] : 0;
    if ((e === 1 || e === 2) && KM === 'P6') V.spin = putA(mdl('P6Prop'));
    else if ((e === 1 || e === 2) && KM !== 'J') { const pr = putA(mdl('Prop')); pr.scale.setScalar(e === 1 ? .42 : .95); pr.position.z = D.f + .06; V.spin = pr; if (e === 1) { const ring = putA(new T3.Mesh(new T3.TorusGeometry(.44, .035, 8, 24), mat(0xdddddd))); ring.position.z = D.f + .06; } }
    if (e >= 3 && KM === 'J') V.flames.push([0, hb, -1.95 * s, .6]); // reaktīvajai modelim dzinēji jau ir – tikai liesma aizmugurē
    else if (e === 3) { const ry = D.u - .16; putA(new T3.Mesh(Cyl(.2, .2, 1.2).rotateX(Math.PI / 2), mat(0xd23c2c))).position.set(0, ry, -.3); putA(new T3.Mesh(new T3.ConeGeometry(.2, .35, 16).rotateX(Math.PI / 2), mat(0xf5f5f5))).position.set(0, ry, .47); V.flames.push([0, hb + ry * s, -.95 * s, .5]); }
    else if (e === 4) { const jy = D.t + .2; putA(new T3.Mesh(Cyl(.3, .22, 1.7).rotateX(Math.PI / 2), mat(0x8c939e))).position.set(0, jy, D.b * .35); putA(new T3.Mesh(new T3.TorusGeometry(.3, .05, 8, 20), mat(0x555a63))).position.set(0, jy, D.b * .35 + .85); V.flames.push([0, hb + jy * s, (D.b * .35 - .9) * s, .7]); }
    // Mini tēls stāv virsū lidaparātam (uz kartupeļa/kastes, Cessnas spārna, reaktīvās muguras); vecais tēls sēž
    const p = makePerson(PILOT ? 'stand' : 'sit'); p.scale.setScalar(.72); g.add(p); V.pilot = p;
    if (PILOT) p.position.set(0, hb + (KM === 'J' ? .2 : KM === 'P6' ? .44 : D.t * .95) * s, (KM === 'J' ? -.45 : KM === 'P6' ? .05 : -.15) * s);
    else if (KM) p.position.set(0, hb - (KM === 'J' ? .5 : .4) * s, (KM === 'J' ? .55 : .25) * s);
    else p.position.set(0, bT < 2 ? hb + D.t * s * .92 - .43 : hb - .3 * s, bT < 2 ? -.15 * s : .32 * s);
    V.len = 4.7 * s; V.flow = { ax: .55 * s, ay: .55 * s, az: 2.3 * s, cy: hb + .05, cz: 0, blunt: [.65, .85, .45, .3, .22, .15][bT + 1], drag: .5, wing: st.S ? { b: st.span, c: st.chord, y: hb, z: .25 } : null };
  } else if (vid === 'scoot') {
    const wr = .11 + (sel.wheel || 0) * .0018;
    V.body = put(mdl('SDeck'), 0, wr - .11, 0, 'body'); put(mdl('SStem'), 0, wr - .11, 0);
    [-.42, .42].forEach(z => { const w = put(mdl('Wheel'), 0, wr, z); w.scale.setScalar(wr); });
    const aero = sel.aero || 0, p = makePerson(aero ? 'crouch' : 'stand'); p.position.set(0, wr + .08, -.06); if (PILOT) p.scale.setScalar(.82); g.add(p); V.pilot = p;
    if (sel.eng) { [-.12, .12].forEach(x => add(Cyl(.09, .09, .5), mat(0xd23c2c), x, wr + 1.05 - (aero ? .08 : 0), -.3)); V.flames.push([-.12, wr + .75, -.3, .35, true], [.12, wr + .75, -.3, .35, true]); }
    V.len = 1.4; V.flow = { ax: .35, ay: .8, az: .45, cy: .95, cz: 0, blunt: clamp((st.cda - .1) / .22, 0, 1), drag: clamp(st.cda / .3, .4, 1), wing: null };
  } else {
    const wr = .36 + (sel.wheel || 0) * .008, lift = wr - .36, cc = 0x1e88e5;
    // sporta mašīna (Quaternius, CC0); ja modeļa nav – vecā virsbūve
    const NC = !!MODELS.CarBody, WX = NC ? .87 : .84, WZ = NC ? 1.5 : 1.3, RZ = NC ? -2.2 : -1.85;
    if (NC) V.body = put(mdl('CarBody', { paint: cc }), 0, lift, 0, 'body'); else { V.body = put(mdl('CBody', { paint: cc }), 0, lift, 0, 'body'); put(mdl('CCabin', { paint: cc }), 0, lift, 0); }
    [-1, 1].forEach(sx => [-WZ, WZ].forEach(z => { const w = put(mdl('Wheel'), sx * WX, wr, z); w.scale.setScalar(wr); }));
    if (sel.aero >= 1) { add(new T3.BoxGeometry(1.75, .06, .38), mat(0x111111), 0, 1.45 + lift, RZ); [-.6, .6].forEach(x => add(new T3.BoxGeometry(.06, .3, .1), mat(0x111111), x, 1.28 + lift, RZ)); }
    if (sel.aero >= 15) add(new T3.BoxGeometry(1.86, .12, 4.0), mat(0x111111), 0, .3 + lift, 0);
    if (sel.wing) { const wl = VEH.car.slots.wing.lv[sel.wing], b = .45 + wl.Sw * .1, c = .55 + wl.Sw * .03; // spārniņi sānos (izmērs pēc līmeņa)
      [['WingL', -1], ['WingR', 1]].forEach(([n, sx]) => { const w = put(mdl(n, { wing: WING_C[wl.tier + 1], paint: cc }), sx * (NC ? 1.05 : .88), .58 + lift, -.45, 'wing'); w.scale.set(b, Math.min(1.2, c * 1.3), c); }); }
    if (sel.eng) { [-.5, .5].forEach(x => { add(Cyl(.12, .12, .5).rotateX(Math.PI / 2), mat(0x8c939e), x, .45 + lift, NC ? -2.4 : -2.15); V.flames.push([x, .45 + lift, NC ? -2.75 : -2.5, .5]); }); }
    const p = makePerson('sit'); p.scale.setScalar(.85); p.position.set(-.38, .22 + lift, .15); g.add(p); V.pilot = p;
    V.len = 4.4; V.flow = { ax: .95, ay: .7, az: 2.1, cy: .85 + lift, cz: 0, blunt: clamp((st.cda - .3) / .5, 0, 1), drag: clamp(st.cda / .8, .4, 1), wing: null };
  }
  V.flameM = V.flames.map(([x, y, z, s, down]) => { const f = new T3.Mesh(new T3.ConeGeometry(.16 * s / .5, 1.2 * s / .5, 12).rotateX(down ? Math.PI : -Math.PI / 2), new T3.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .9 })); f.position.set(x, down ? y - .35 : y, down ? z : z - .5 * s / .5); f.visible = false; g.add(f); return f; });
  return V;
}

// ================= Skats no pilota acīm (👀) =================
// Acis – pilota galvas vietā; rokas un stūre piestiprinātas braucamrīkam, redzamas tikai šajā skatā. Kamera griežas līdzi: slīpums, sānsvere, salto.
function fpRig(V, vid) { const r = new T3.Group(), st = new T3.Group(), P = V.pilot.position, C = LOOKC(), sl = isCol(LOOK.hood) ? LOOK.hood : (MINIC[LOOK.ch] || ['#e53935'])[0];
  const KR = {}, kr = c => KR[c] || (KR[c] = new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() })), M = (geo, c, x, y, z, to) => { const m = new T3.Mesh(geo, kr(c)); m.position.set(x, y, z); (to || st).add(m); return m; }, tor = (R, t, a) => new T3.TorusGeometry(R, t, 8, 28, a || Math.PI * 2);
  const arm = (x, y, z) => { M(new T3.SphereGeometry(.062, 12, 9), new T3.Color(C.skin).multiplyScalar(.88).getStyle(), x, y, z).scale.set(1, 1.1, 1.15); const a = new T3.Vector3(x, y - .02, z - .05), b = new T3.Vector3(x * 1.5 + Math.sign(x) * .06, y - .34, z - .62), d = b.clone().sub(a), m = M(new T3.CylinderGeometry(.056, .085, d.length(), 10), sl, 0, 0, 0); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); };
  if (vid === 'plane') { V.eye = new T3.Vector3(0, P.y + .92, P.z + .05); st.position.set(0, -.52, .86); st.scale.setScalar(.66);
    M(tor(.17, .022, Math.PI), 0x23262f, 0, 0, 0).rotation.z = Math.PI; [-.17, .17].forEach(x => { M(new T3.CylinderGeometry(.024, .024, .13, 10), 0x23262f, x, .05, 0); arm(x, .05, -.01); });
    M(new T3.BoxGeometry(.11, .08, .05), 0xd23c2c, 0, -.17, 0); M(new T3.CylinderGeometry(.022, .022, .5, 8), 0x8c939e, 0, -.4, .06).rotation.x = -.2; }
  else if (vid === 'scoot') { V.eye = new T3.Vector3(0, P.y + 1.24, P.z - .14); [-.215, .215].forEach(x => arm(x, P.y + .845 - V.eye.y, .425 - V.eye.z)); }
  else { V.eye = new T3.Vector3(-.34, P.y + 1.13, P.z + .02); st.position.set(0, -.43, .62); st.scale.setScalar(.7);
    const bx = (w, h, d, c, x, y, z) => M(new T3.BoxGeometry(w, h, d), c, x - V.eye.x, P.y + y - V.eye.y, z - V.eye.z, r); // panelis un durvis (mašīnas modelim salona nav)
    bx(1.8, .5, .45, 0x4a5166, 0, .47, 1.02); bx(1.7, .05, .1, 0x8a93ab, 0, .7, .8); [-.93, .93].forEach(x => bx(.1, .75, 2, 0x5a6278, x, .3, .2)); bx(1.8, .06, 2.2, 0x343a49, 0, .08, 0);
    bx(.34, .17, .02, 0x0b0d13, .06, .58, .785); bx(.3, .13, .02, 0x3d8bff, .06, .58, .78);
    M(tor(.19, .024), 0x2b303c, 0, 0, 0); M(new T3.BoxGeometry(.36, .035, .02), 0x3a3f4a, 0, 0, 0); M(new T3.CylinderGeometry(.05, .05, .03, 16), 0xd23c2c, 0, 0, -.01).rotation.x = Math.PI / 2; arm(-.185, .03, -.01); arm(.185, .03, -.01); }
  r.position.copy(V.eye); r.add(st); r.visible = false; V.g.add(r); V.rig = r; V.str = st; V.str0 = st.position.clone(); }

// ================= Gaisa plūsmas līnijas (kā vēja tunelī) =================
// Līnijas aprēķina katrā kadrā no vienkārša plūsmas lauka ap braucamrīku (elipsoīds + spārns + virpuļi + turbulenta vaga).
// Krāsa: gaiši dzeltena – brīva plūsma, balta – gaiss paātrinās (pāri spārnam), oranža/sarkana – sitas pret neveiklu priekšgalu, zilganā – virpuļojoša vaga.
// Pa līnijām skrien „komētas” (tekstūra slīd), ātrumā garākas un ātrākas. Bez spēku bultām.
const STRK = { grp: null, mesh: null, N: 24, K: 26, t: 0, seeds: [] };
function initStreaks() {
  const { N, K } = STRK, nv = N * K * 2, g = new T3.BufferGeometry(), idx = [];
  g.setAttribute('position', new T3.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(nv * 4), 4)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(nv * 2), 2));
  for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) { const a = (i * K + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  const dash = tex(128, 16, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.95)'); gr.addColorStop(.78, 'rgba(255,255,255,1)'); gr.addColorStop(.8, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 3, w, h - 6); c.globalAlpha = .5; c.fillRect(0, 1, w, 2); c.fillRect(0, h - 3, w, 2); }, true);
  STRK.mat = new T3.MeshBasicMaterial({ map: dash, vertexColors: true, transparent: true, opacity: .9, depthWrite: false, side: T3.DoubleSide, fog: false });
  STRK.mesh = new T3.Mesh(g, STRK.mat); STRK.mesh.frustumCulled = false; STRK.grp = new T3.Group(); STRK.grp.add(STRK.mesh);
}
function streakSeeds(V) { const F = V.flow, R = mulberry(11), S = []; const wx = F.wing ? F.wing.b / 2 + 1.2 : F.ax + 1.6, hy = F.ay + 1.3;
  for (let i = 0; i < STRK.N; i++) { const near = i < STRK.N * .45; S.push({ x: (R() * 2 - 1) * (near ? F.ax + .6 : wx), y: F.cy + (R() * 2 - 1) * (near ? F.ay + .5 : hy), ph: R(), sp: .8 + R() * .5 }); }
  STRK.seeds = S; }
const CF = [new T3.Color(0xffe066), new T3.Color(0xffffff), new T3.Color(0xff7a1a), new T3.Color(0xff2a14), new T3.Color(0x5fe3ff)];
const fu = [0, 0, 0];
function flowAt(F, x, y, z, t, cl, out) {
  const qx = x / F.ax, qy = (y - F.cy) / F.ay, qz = (z - F.cz) / F.az, r2 = Math.max(1, qx * qx + qy * qy + qz * qz), r = Math.sqrt(r2), k = .5 / (r2 * r);
  let ux = 3 * k * qz * qx / r2, uy = 3 * k * qz * qy / r2, uz = -(1 + k) + 3 * k * qz * qz / r2;
  // vaga aiz braucamrīka: lēnāka un virpuļojoša (jo neveiklāks, jo platāka)
  const wk = clamp((-qz - .7) / .8, 0, 1) * Math.exp(-(qx * qx + qy * qy) / (1 + Math.max(0, -qz - 1) * .35)) * F.drag;
  if (wk > .01) { uz *= 1 - .35 * wk; ux += wk * .32 * Math.sin(z * 1.7 + t * 7 + y * 2.3); uy += wk * .32 * Math.cos(z * 1.3 - t * 6 + x * 2.1); }
  let fast = 0;
  if (F.wing && cl) { const W = F.wing, dz = z - W.z, dy = y - W.y, ax = Math.abs(x), m = clamp((W.b / 2 + .3 - ax) / .6, 0, 1);
    if (m > 0) { const ny = Math.exp(-(dy * dy) / (W.c * W.c * .5)); uy += cl * .45 * m * ny * (Math.exp(-(((dz - W.c * .7) / W.c) ** 2)) - (dz < 0 ? .8 * Math.exp(dz / (5 * W.c)) : 0));
      if (Math.abs(dz) < W.c * .8) { fast = m * ny * (dy > 0 ? 1 : .3) * Math.min(1, Math.abs(cl)); uz *= 1 + .35 * fast; } }
    // spārnu galu virpuļi (ārpusē augšup, iekšpusē lejup)
    if (dz < -W.c * .4) for (const s of [-1, 1]) { const dx = x - s * W.b / 2, dyy = y - W.y + dz * .03, rr = dx * dx + dyy * dyy + .04, G2 = s * cl * W.c * .35 * Math.min(1, -dz / 2);
      ux += -G2 * dyy / rr; uy += G2 * dx / rr; } }
  out[0] = ux; out[1] = uy; out[2] = uz; out[3] = Math.hypot(ux, uy, uz); out[4] = wk; out[5] = fast; out[6] = qz > 0 ? clamp(1 - out[3] / .85, 0, 1) * F.blunt * Math.exp(-(qx * qx + qy * qy) * .8) : 0; return out;
}
const tc = new T3.Vector3(), ftmp = [0, 0, 0, 0, 0, 0, 0];
function updateStreaks(V, dt, sp, alpha, cl, on) {
  const geo = STRK.mesh.geometry; if (!on || sp < 3 || !V.flow) { geo.setDrawRange(0, 0); return; }
  if (STRK.vref !== V) { streakSeeds(V); STRK.vref = V; }
  STRK.grp.rotation.x = alpha; STRK.t += dt; STRK.mat.map.offset.x -= dt * Math.min(sp, 42) * .3; // „komētas” skrien gandrīz gaisa ātrumā (ierobežots, lai kadros nemirgo) STRK.mat.opacity = clamp((sp - 3) / 10, 0, 1);
  const F = V.flow, { N, K } = STRK, pos = geo.attributes.position.array, cc = geo.attributes.color.array, uv = geo.attributes.uv.array, t = STRK.t;
  const zf = F.az + 2.5 + V.len * .25 + Math.min(3, sp * .05), zb = -(F.az + 2.5 + Math.min(5, sp * .1)), h = (zf - zb) / (K - 1);
  STRK.grp.updateMatrixWorld(); tc.copy(camera.position); STRK.grp.worldToLocal(tc);
  const P = [], wd = .055 + Math.min(.06, sp * .0014);
  for (let i = 0; i < N; i++) { const s = STRK.seeds[i]; let x = s.x + Math.sin(t * .6 + s.ph * 9) * .03, y = s.y + Math.cos(t * .5 + s.ph * 7) * .03, z = zf; let L = s.ph * 6;
    for (let k = 0; k < K; k++) { const f = flowAt(F, x, y, z, t, cl, ftmp), b = (i * K + k);
      P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
      // krāsa
      col.copy(CF[0]); if (f[5] > 0) col.lerp(CF[1], Math.min(1, f[5] * 1.2)); if (f[6] > 0) col.lerp(f[6] > .5 ? CF[3] : CF[2], Math.min(1, f[6] * 2.2)); if (f[4] > 0) col.lerp(CF[4], Math.min(1, f[4] * 1.4));
      const fade = Math.sin(Math.PI * k / (K - 1)) ** .7; cc[b * 8] = cc[b * 8 + 4] = col.r; cc[b * 8 + 1] = cc[b * 8 + 5] = col.g; cc[b * 8 + 2] = cc[b * 8 + 6] = col.b; cc[b * 8 + 3] = cc[b * 8 + 7] = fade;
      uv[b * 4] = uv[b * 4 + 2] = L * s.sp / 2.2; uv[b * 4 + 1] = 0; uv[b * 4 + 3] = 1;
      const iz = 1 / Math.max(.35, -f[2]); x += clamp(f[0] * iz, -.7, .7) * h; y += clamp(f[1] * iz, -.7, .7) * h; z -= h; L += h; }
    // lente pret kameru
    for (let k = 0; k < K; k++) { const a = Math.max(0, k - 1), c2 = Math.min(K - 1, k + 1), tx = P[c2 * 3] - P[a * 3], ty = P[c2 * 3 + 1] - P[a * 3 + 1], tz = P[c2 * 3 + 2] - P[a * 3 + 2];
      const vx = tc.x - P[k * 3], vy = tc.y - P[k * 3 + 1], vz = tc.z - P[k * 3 + 2]; let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const sl = Math.hypot(sx, sy, sz) || 1, w = wd * (.5 + .5 * Math.sin(Math.PI * k / (K - 1))) * (FPV.on ? Math.min(1, Math.hypot(vx, vy, vz) / 9) * .7 : 1);
      sx *= w / sl; sy *= w / sl; sz *= w / sl; const b = (i * K + k) * 6;
      pos[b] = P[k * 3] - sx; pos[b + 1] = P[k * 3 + 1] - sy; pos[b + 2] = P[k * 3 + 2] - sz; pos[b + 3] = P[k * 3] + sx; pos[b + 4] = P[k * 3 + 1] + sy; pos[b + 5] = P[k * 3 + 2] + sz; } }
  geo.setDrawRange(0, N * (K - 1) * 6); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.uv.needsUpdate = true;
}

// ================= Efekti: dzirksteles, dūmi, putekļi, stikli, dakstiņi =================
const FX = { puffs: [], sparks: [], bits: [], decals: [] };
const PUFF = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#ffffffff'); r.addColorStop(.6, '#ffffff99'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const spPool = []; for (let i = 0; i < 70; i++) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: PUFF, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); spPool.push(s); }
const SPK = { n: 260, pos: new Float32Array(260 * 3) }; { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(SPK.pos, 3)); SPK.pts = new T3.Points(g, new T3.PointsMaterial({ color: 0xffc040, size: .32, blending: T3.AdditiveBlending, transparent: true, depthWrite: false })); SPK.pts.frustumCulled = false; scene.add(SPK.pts); }
const BITS = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshLambertMaterial({ color: 0xffffff }), 220); BITS.count = 0; BITS.frustumCulled = false; scene.add(BITS);
function puff(p, kind, n) { for (let i = 0; i < n; i++) { const s = spPool.find(x => !x.visible); if (!s) return; s.visible = true; s.position.set(p.x + rnd(-1, 1), p.y + rnd(0, 1), p.z + rnd(-1, 1));
  const c = kind === 'smoke' ? [.35, .36, .4] : kind === 'dust' ? [.78, .7, .58] : [.95, .95, .95]; s.material.color.setRGB(...c); s.material.opacity = kind === 'smoke' ? .75 : .8;
  const tr = kind === 'trail', fi = kind === 'fire'; if (tr) { s.material.color.setRGB(.3, .3, .33); s.material.opacity = .6; } if (fi) { s.material.color.setRGB(1, rnd(.45, .75), .15); s.material.opacity = .95; s.position.x += rnd(-1, 1); s.position.z += rnd(-1, 1); }
  FX.puffs.push({ s, v: tr ? new T3.Vector3(rnd(-.3, .3), rnd(.2, .6), rnd(-.3, .3)) : fi ? new T3.Vector3(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)) : new T3.Vector3(rnd(-2, 2), kind === 'smoke' ? rnd(1.5, 3.5) : rnd(.3, 2.5), rnd(-2, 2)), life: 0, max: tr ? rnd(1.2, 1.8) : fi ? rnd(.6, 1.1) : kind === 'smoke' ? rnd(2.5, 4) : rnd(1.2, 2.2), s0: tr ? .35 : fi ? 2.6 : kind === 'smoke' ? 1.2 : kind === 'white' ? .5 : 1.6, grow: tr ? .9 : fi ? 4.2 : kind === 'smoke' ? 2.2 : kind === 'white' ? .8 : 3, op: s.material.opacity }); } }
function sparks(p, n, v) { for (let i = 0; i < n && FX.sparks.length < SPK.n; i++) FX.sparks.push({ p: p.clone(), v: new T3.Vector3(rnd(-6, 6), rnd(2, 10), (v || 0) * rnd(.1, .5) + rnd(-5, 5)), life: rnd(.4, 1) }); }
function bits(p, n, kind, v) { for (let i = 0; i < n && FX.bits.length < 220; i++) { const glass = kind === 'glass', fe = kind === 'feather';
  if (fe) { FX.bits.push({ p: p.clone().add(new T3.Vector3(rnd(-.5, .5), rnd(-.3, .3), rnd(-.5, .5))), v: new T3.Vector3(rnd(-2, 2), rnd(0, 2), rnd(-2, 2)), r: new T3.Euler(rnd(0, 6), rnd(0, 6), 0), rv: rnd(-4, 4), s: new T3.Vector3(.08, .015, .26), c: 0xffffff, life: 0, rest: false, fl: true }); continue; }
  FX.bits.push({ p: p.clone().add(new T3.Vector3(rnd(-1.5, 1.5), rnd(-1, 1), 0)), v: new T3.Vector3(rnd(-5, 5), rnd(1, 7), (v || 0) * rnd(-.2, .25) + rnd(-3, 1)), r: new T3.Euler(rnd(0, 6), rnd(0, 6), 0), rv: rnd(-9, 9),
    s: glass ? new T3.Vector3(rnd(.15, .4), rnd(.15, .4), .03) : new T3.Vector3(.5, .08, .35), c: glass ? 0xbfe6ff : pick([0xa34a2a, 0x8c3b22, 0xb85a35]), life: 0, rest: false }); } }
// ēkas siena, kurai trāpīja (x, z – punkts ārpusē): virsmas punkts un ārējā normāle
function wallFace(b, x, z) { if (z <= b.z0 + .1) return { x, z: b.z0, nx: 0, nz: -1 }; if (z >= b.z1 - .1) return { x, z: b.z1, nx: 0, nz: 1 }; if (x <= b.x0 + .1) return { x: b.x0, z, nx: -1, nz: 0 }; return { x: b.x1, z, nx: 1, nz: 0 }; }
function decal(b, y, x, z) { // logu caurums uz tās sienas, kurai trāpīja
  const f = wallFace(b, x, z), px = f.x + f.nx * .06, pz = f.z + f.nz * .06, ry = Math.atan2(f.nx, f.nz);
  const d = new T3.Mesh(new T3.PlaneGeometry(2.6, 2.2), new T3.MeshBasicMaterial({ color: 0x1d232c })); d.position.set(px, y, pz); d.rotation.y = ry; scene.add(d); FX.decals.push(d);
  const cr = new T3.Mesh(new T3.PlaneGeometry(4.5, .25), new T3.MeshBasicMaterial({ color: 0x2a2a2a })); cr.position.set(px, y + .9, pz); cr.position.x += Math.sin(ry) * .01; cr.rotation.set(0, ry, .5); scene.add(cr); FX.decals.push(cr); }
function clearFX() { FX.puffs.forEach(f => f.s.visible = false); FX.puffs = []; FX.sparks = []; FX.bits = []; BITS.count = 0; FX.decals.forEach(d => scene.remove(d)); FX.decals = []; }
const GR = 9.81, dq = new T3.Quaternion(), de = new T3.Euler();
function floorAt(x, z) { return surfAt(WORLD, x, z).h; }
function updateFX(dt) {
  for (let i = FX.puffs.length - 1; i >= 0; i--) { const f = FX.puffs[i]; f.life += dt; const k = f.life / f.max; if (k >= 1) { f.s.visible = false; FX.puffs.splice(i, 1); continue; }
    f.s.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * .8); const sc = f.s0 + f.grow * Math.sqrt(k) * 2; f.s.scale.set(sc, sc, 1); f.s.material.opacity = f.op * (1 - k); }
  let n = 0; for (let i = FX.sparks.length - 1; i >= 0; i--) { const s = FX.sparks[i]; s.life -= dt; if (s.life <= 0) { FX.sparks.splice(i, 1); continue; } s.v.y -= GR * dt; s.p.addScaledVector(s.v, dt); const fl = floorAt(s.p.x, s.p.z); if (s.p.y < fl) { s.p.y = fl; s.v.y *= -.4; s.v.x *= .6; s.v.z *= .6; } }
  FX.sparks.forEach(s => { SPK.pos[n * 3] = s.p.x; SPK.pos[n * 3 + 1] = s.p.y; SPK.pos[n * 3 + 2] = s.p.z; n++; }); SPK.pts.geometry.setDrawRange(0, n); SPK.pts.geometry.attributes.position.needsUpdate = true;
  FX.bits.forEach((b, i) => { if (!b.rest) { if (b.fl) { b.v.multiplyScalar(1 - dt * 2); b.v.y -= GR * .08 * dt; b.r.z = Math.sin(performance.now() / 300 + i) * .6; } else b.v.y -= GR * dt; b.p.addScaledVector(b.v, dt); b.r.x += b.rv * dt; b.r.y += b.rv * .7 * dt; const fl = floorAt(b.p.x, b.p.z) + .03;
      if (b.p.y < fl) { b.p.y = fl; b.v.multiplyScalar(.35); b.v.y = Math.abs(b.v.y) * .3; b.rv *= .5; if (b.v.length() < .4) { b.rest = true; b.r.x = Math.PI / 2; } } }
    BITS.setMatrixAt(i, m4.compose(b.p, dq.setFromEuler(b.r), b.s)); BITS.setColorAt(i, col.set(b.c)); });
  BITS.count = FX.bits.length; BITS.instanceMatrix.needsUpdate = true; if (BITS.instanceColor) BITS.instanceColor.needsUpdate = true;
}

// ---- avārijas daļas ----
let DEB = [];
function crumple(o, k) { o.traverse(m => { if (m.isMesh) crumple1(m, k); }); }
function crumple1(mesh, k) { const g = mesh.geometry.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), f = clamp((z + .5) / 2, 0, 1) * k;
  p.setXYZ(i, p.getX(i) * (1 + rnd(-.15, .15) * f), p.getY(i) * (1 - .35 * f) + rnd(-.05, .05) * f, z * (1 - .3 * f)); } g.computeVertexNormals(); mesh.geometry = g; }
function breakApart(V, vel, wall) {
  DEB = []; const parts = V.parts.slice();
  parts.forEach((o, i) => { scene.attach(o); const main = o === V.body, keep = main ? (wall ? -.12 : .55) : (wall ? rnd(-.25, .15) : rnd(.25, .75));
    if (main) crumple(o, wall ? 1 : .6);
    else if (o.userData.kind === 'wing') { o.rotation.z += rnd(-.6, .6); o.rotation.x += rnd(-.4, .4); }
    DEB.push({ o, v: new T3.Vector3(vel.x * keep + rnd(-3, 3) * (main ? .3 : 1), Math.abs(vel.y) * .2 + rnd(main ? 1 : 2, main ? 3 : 8), vel.z * keep), w: new T3.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)).multiplyScalar(main ? .4 : 1), main, r: main ? .5 : .2, rest: 0 }); });
  V.flameM.forEach(f => f.visible = false);
}
function updateDebris(dt) {
  for (const d of DEB) { if (d.rest > 1) continue; d.v.y -= GR * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt;
    const op = d.o.position, s = surfAt(WORLD, op.x, op.z), fl = s.h;
    if (s.b && !s.b.landing && op.y < roofH(s.b, op.z) - .5) { const px = op.x - d.v.x * dt, pz = op.z - d.v.z * dt; if (!inside(s.b, px, op.z)) d.v.x *= -.25; if (!inside(s.b, op.x, pz)) d.v.z *= -.25; op.x = px; op.z = pz; continue; }
    if (d.o.position.y < fl + d.r) { d.o.position.y = fl + d.r; const hard = Math.abs(d.v.y) + Math.abs(d.v.z) * .3; if (hard > 6 && FX.sparks.length < 200) sparks(d.o.position, 4, d.v.z);
      d.v.y = Math.abs(d.v.y) * (d.main ? .15 : .3); d.v.x *= .7; d.v.z *= d.main ? .82 : .7; d.w.multiplyScalar(.6); if (d.v.length() < .6) { d.rest += dt * 4; if (d.rest > 1) { d.v.set(0, 0, 0); d.o.rotation.x = Math.round(d.o.rotation.x / Math.PI) * Math.PI * (d.main ? 1 : 0) || d.o.rotation.x; } } } }
}
function disposeDebris() { DEB.forEach(d => { scene.remove(d.o); }); DEB = []; }

// ---- putni (kaijas) – lido bariņos pa ceļam; ja ietriecas, putns apjūk, nobirst spalvas un tas aizlido (nekas ļauns).
// Ja putns trāpa dzinējā – dzinējs apstājas (dūmo), turbo vairs nedarbojas.
const BIRDS = []; let birdsHit = 0;
function makeBird() { const g = new T3.Group(), b = mdl('BBody'), wl = mdl('BWingL'), wr = mdl('BWingR');
  if (b) { b.position.set(0, 0, 0); wl.position.set(-.06, .03, 0); wr.position.set(.06, .03, 0); g.add(b, wl, wr); }
  else { g.add(new T3.Mesh(new T3.SphereGeometry(.15, 8, 6), mat(0xffffff))); }
  g.scale.setScalar(1.7); g.visible = false; scene.add(g); return { g, wl, wr, p: g.position, v: new T3.Vector3(), ph: Math.random() * 6, hit: 0, on: false }; }
function resetBirds() { if (!BIRDS.length) for (let i = 0; i < 15; i++) BIRDS.push(makeBird()); BIRDS.forEach(b => { b.on = false; b.g.visible = false; b.hit = 0; }); birdsHit = 0; }
function spawnFlock(i0) { const hx = Math.sin(sim.psi), hz = Math.cos(sim.psi), d = rnd(140, 380), lat = rnd(-30, 30), y = clamp(sim.y + rnd(-14, 22), 14, 220), dir = rnd(0, Math.PI * 2), sp = rnd(4, 8);
  for (let k = 0; k < 3; k++) { const b = BIRDS[i0 + k]; if (!b) return; b.on = true; b.hit = 0; b.g.visible = true; b.done = false;
    b.p.set(sim.x + hx * d + hz * lat + rnd(-3, 3), y + rnd(-1.5, 1.5), sim.z + hz * d - hx * lat + rnd(-3, 3)); b.v.set(Math.sin(dir) * sp, 0, Math.cos(dir) * sp); b.g.rotation.set(0, dir, 0); } }
function updateBirds(dt) {
  if (!BIRDS.length || !sim) return; const t = performance.now() / 1000, hx = Math.sin(sim.psi), hz = Math.cos(sim.psi), P = VEHM.g.position;
  for (let i = 0; i < BIRDS.length; i += 3) { const b = BIRDS[i]; const rel = b.on ? (b.p.x - P.x) * hx + (b.p.z - P.z) * hz : -1e9;
    if (sim.mode !== 'ramp' && sim.air > 1.2 && (!b.on || rel < -40 || rel > 600)) spawnFlock(i); }
  const span = ST.S ? ST.span / 2 + .3 : VEHM.len < 2 ? .5 : .95, cy = P.y + (VEHM.flow ? VEHM.flow.cy : 1);
  for (const b of BIRDS) { if (!b.on) continue;
    if (b.hit > 0) { b.hit -= dt; b.v.y -= 4 * dt; b.g.rotation.x += dt * 9; b.g.rotation.z += dt * 6; if (b.hit <= 0) { b.v.set(rnd(-6, 6), 7, rnd(-6, 6)); b.g.rotation.set(-.4, Math.atan2(b.v.x, b.v.z), 0); b.done = true; } }
    b.p.addScaledVector(b.v, dt); const f = Math.sin(t * (b.hit > 0 ? 25 : b.done ? 18 : 9) + b.ph) * .7; if (b.wl) { b.wl.rotation.z = -f; b.wr.rotation.z = f; }
    if (b.hit > 0 || b.done || sim.mode === 'ramp') continue;
    const dx = b.p.x - P.x, dy = b.p.y - cy, dz = b.p.z - P.z, fwd = dx * hx + dz * hz, lat = dx * hz - dz * hx;
    if (Math.abs(fwd) < VEHM.len / 2 + .5 && Math.abs(dy) < 1.1 && Math.abs(lat) < span) birdHit(b, fwd > 0 && Math.abs(lat) < .8);
  }
}
function birdHit(b, front) { const engine = front && ST.T && !sim.engDead; sim.birdHit(engine); birdsHit++;
  b.hit = 1.3; b.v.set(Math.sin(sim.psi) * sim.speed * .4, 3, Math.cos(sim.psi) * sim.speed * .4); bits(b.p, 14, 'feather', 0); puff(b.p, 'white', 2); camShake = .4; sfx('bird');
  if (engine) { toast('🐦💥 Putns dzinējā! Dzinējs apstājās'); sfx('sputter'); $('turbo').classList.remove('on'); inp.turbo = false; } else toast('🐦 Bonk! Putns!'); }

// ---- izšautais pilots ----
let PIL = null; // { o, v, t, landed, tl }
// cilvēciņš „ielīp” sienā: izplestas rokas un kājas, ar seju pret sienu, saplacināts; paliek tur
function splat(o, b, x, y, z) { const f = wallFace(b, x, z); scene.attach(o); setPose(o, 'splat'); o.rotation.order = 'YXZ'; o.rotation.set(0, Math.atan2(-f.nx, -f.nz), 0);
  const sc = Math.max(.9, o.scale.x); o.scale.set(sc * 1.05, sc, sc * .55); o.position.set(f.x + f.nx * .12, clamp(y, .2, b.h - 1.6 * sc) , f.z + f.nz * .12);
  decal(b, o.position.y + .7 * sc, f.x - f.nx, f.z - f.nz); puff(o.position, 'dust', 3); return f; }
// bez pilota lidmašīna ietriecas un uzsprāgst (to redz fonā, kamēr kamera seko pilotam)
let boomT = 0;
function explodePlane() { if (boomT || !sim) return; boomT = runT || .001; const p = VEHM.g.position.clone(), vel = new T3.Vector3(Math.sin(sim.psi) * sim.vz, sim.vy, Math.cos(sim.psi) * sim.vz), wall = !!sim.wall;
  sim.mode = 'done'; breakApart(VEHM, vel.multiplyScalar(.6), wall); updateStreaks(VEHM, 0, 0, 0, 0, false);
  puff(p, 'fire', 14); puff(tmp.copy(p).add(v3.set(0, 2, 0)), 'fire', 6); puff(p, 'smoke', 8); sparks(p.clone().add(new T3.Vector3(0, 1, 0)), 90, sim.vz * .5);
  const b = wall ? sim.wall : surfAt(WORLD, p.x, p.z).b; if (b && !b.landing) { if (wall) { bits(p.clone(), 26, 'glass', -sim.vz); decal(b, clamp(p.y + 1, 2, b.h - 1), p.x, p.z); } else bits(new T3.Vector3(p.x, b.h, p.z), 20, 'tile', sim.vz); }
  sfx('crash'); camShake = Math.max(camShake, .35); }

// ================= Spēles stāvoklis =================
let state = 'boot', sim = null, VEHM = null, ST = null, prev = null, acc = 0, crashT = 0, runT = 0, endInfo = null, inp = { pitch: 0, roll: 0, turbo: false }, lastT = performance.now(), shopT = 0, camShake = 0;
const shadow = new T3.Mesh(new T3.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false })); scene.add(shadow);
const own = vid => save.own[vid];
// nopirktais līmenis o[k]; lietotais o['u_' + k] (var pārslēgt uz jebkuru jau nopirktu); spārni vienmēr garie
const selOf = vid => { const o = own(vid) || {}, s = { wheel: 0, wing: 0, eng: 0, aero: 0, long: 1 };
  for (const k of Object.keys(VEH[vid].slots)) s[k] = Math.min(o[k] || 0, o['u_' + k] ?? (o[k] || 0)); return s; };
let BEST = null; // rekorda bāka
function placeBest() { if (BEST) { scene.remove(BEST); BEST = null; } const b = save.best[save.veh] || 0; if (b < 20) return; BEST = new T3.Group();
  const beam = new T3.Mesh(new T3.CylinderGeometry(.35, .35, 140, 8, 1, true), new T3.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .2, depthWrite: false, fog: false })); beam.position.y = 70; BEST.add(beam);
  const l = label(`🏆 ${Math.round(b)} m`, '#2b1a00', '#ffd34d', 26); l.position.y = 42; l.scale.set(7, 2.4, 1); BEST.add(l); BEST.position.set(0, 0, b); scene.add(BEST); }

function setVehicle() {
  if (VEHM) { scene.remove(VEHM.g); }
  disposeDebris(); if (PIL) { scene.remove(PIL.o); PIL = null; }
  const vid = save.veh, sel = selOf(vid); ST = stats(vid, sel); VEHM = buildVehicle2(vid, sel, ST); fpRig(VEHM, vid); scene.add(VEHM.g); sharpenTextures(VEHM.g); VEHM.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); VEHM.g.add(STRK.grp);
  const p = RAMP.pts[0]; VEHM.g.position.set(0, p.y, p.z); VEHM.g.rotation.set(0, 0, 0); placeBest();
}
let BASEFOV = 72;
// ---- grafika „augsta”: saules ēnas, kas seko braucamrīkam + viens pēcapstrādes solis (distances izpludinājums ap fokusu,
// nakts spīdums ap gaismām, vinjete). „Vienkārša” – bez tā. Ja telefons neiztur (FPS zems arī pie 1× izšķirtspējas) – ieslēdzas vienkāršā.
const GFX = { hi: OPT.gfx !== false, auto: false, ready: false, slow: 0, sunDir: new T3.Vector3(-.6, 1, -.4).normalize(), fv: new T3.Vector3() };
function gfxSetup() { if (GFX.ready) return; GFX.ready = true;
  renderer.shadowMap.enabled = GFX.hi; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75; sc.near = 10; sc.far = 500; sc.updateProjectionMatrix(); sun.shadow.bias = -.0015; sun.shadow.normalBias = .12; scene.add(sun.target);
  const RT = renderer.capabilities.isWebGL2 && T3.WebGLMultisampleRenderTarget ? T3.WebGLMultisampleRenderTarget : T3.WebGLRenderTarget;
  GFX.rt = new RT(4, 4, { format: T3.RGBAFormat, encoding: T3.sRGBEncoding }); if ('samples' in GFX.rt) GFX.rt.samples = 4;
  GFX.mat = new T3.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: GFX.rt.texture }, res: { value: new T3.Vector2(1, 1) }, focus: { value: .45 }, night: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tD; uniform vec2 res; uniform float focus, night; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tD, vUv).rgb; float up = vUv.y - focus;
        float b = smoothstep(.2, .42, up) * .9 + smoothstep(.3, .55, -up) * .45; // ap braucamrīku ass; tālums (augšā) izpludināts vairāk, apakšmala mazliet
        vec2 px = 1. / res; vec3 acc = c; float ws = 1.; vec3 glow = vec3(0.);
        for (int i = 0; i < 8; i++) { float a = float(i) * .785398 + .39; vec2 o = vec2(cos(a), sin(a)) * px;
          vec3 s1 = texture2D(tD, vUv + o * (1.2 + 3. * b)).rgb, s2 = texture2D(tD, vUv + o * (3. + 7. * b)).rgb;
          acc += (s1 + s2) * b; ws += 2. * b; glow += max(s1 - .72, 0.) + max(s2 - .72, 0.); }
        vec3 col = acc / ws + glow * night * .22;
        float v = smoothstep(1.05, .38, length((vUv - .5) * vec2(1.15, 1.))); col *= mix(.8, 1., v);
        gl_FragColor = vec4(col, 1.); }` });
  GFX.sc = new T3.Scene(); const q = new T3.Mesh(new T3.PlaneGeometry(2, 2), GFX.mat); q.frustumCulled = false; GFX.sc.add(q); GFX.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // ēnas met: braucamrīks + pilots, tuvās mājas/koki/cilvēki, skatītāji; uztver: zeme, rampa, parki, mājas
  CHUNKS.forEach(c => { c.s.castShadow = c.lod === 'near' || !!c.cast; c.s.receiveShadow = true; }); scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.type === 'PlaneGeometry') o.receiveShadow = true; });
  if (rampGroup) rampGroup.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  gfxResize(); }
function gfxSet(on) { GFX.hi = on; renderer.shadowMap.enabled = on; dayKey = -1; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }
function gfxResize() { if (!GFX.rt) return; const v = renderer.getDrawingBufferSize(new T3.Vector2()); GFX.rt.setSize(v.x, v.y); GFX.mat.uniforms.res.value.copy(v); }
function gfxRender() { if (!GFX.hi || !GFX.rt) return renderer.render(scene, camera);
  const tp = state === 'run' && ejected && PIL ? PIL.o.position : VEHM ? VEHM.g.position : camera.position; sun.target.position.copy(tp); sun.position.copy(tp).addScaledVector(GFX.sunDir, 250); sun.shadow.intensity = 1;
  GFX.fv.copy(tp).project(camera); GFX.mat.uniforms.focus.value = FPV.on ? .5 : clamp((GFX.fv.y + 1) / 2, .2, .8); GFX.mat.uniforms.night.value = 1 - dayLight();
  renderer.setRenderTarget(GFX.rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(GFX.sc, GFX.cam); }
function resize() { W = innerWidth; H = viewH(); renderer.setSize(W, H, false); gfxResize(); camera.aspect = W / H; camera.fov = BASEFOV = W < H ? 72 : 58; camera.updateProjectionMatrix(); viewOffset(); }
function viewOffset() { if (state === 'shop') { const land = W > H, sh = $('shop').getBoundingClientRect();
    if (land) camera.setViewOffset(W, H, (W - sh.left + 8) / 2 * .9, 0, W, H); else camera.setViewOffset(W, H, 0, Math.min(H * .3, (H - sh.top + 8) / 2), W, H); }
  else camera.clearViewOffset(); }
addEventListener('resize', () => { resize(); }); setInterval(() => { if (innerWidth !== W || viewH() !== H) resize(); }, 1000); // drošībai (iOS pagrieziens/standalone)

// ---- lidojums ----
function go() { MM.trail = [];
  if (state !== 'shop' && state !== 'end') return;
  audioInit(); closeSheet(); $('shop').classList.remove('on'); setVehicle(); updateStreaks(VEHM, 0, 0, 0, 0, false); clearFX();
  sim = new Sim(ST, RAMP, WORLD); prev = { z: sim.z, y: sim.y, x: 0, phi: sim.phi, psi: 0, bank: 0, s: 0 }; camPsi = 0; camSnap = true; resetBirds(); ejected = false; boomT = 0; FOCUS = null; camW = 0; runId++; $('eject').classList.remove('on'); acc = 0; runT = 0; crashT = 0; endInfo = null; state = 'ready'; document.body.classList.add('run'); viewOffset();
  gateA = 0; leverK = 0; setLever(0); spShown = -1; speedo(0); $('lever').classList.add('on'); $('dist').classList.add('on'); $('dM').textContent = '0 m'; $('dSub').textContent = VEH[save.veh].i + ' ' + VEH[save.veh].n;
}
// svira: velc rokturi lejā līdz galam → barjera atveras un brauciens sākas
function setLever(k) { leverK = k; $('knob').style.transform = `translateY(${k * 128}px)`; $('lever').style.setProperty('--k', k); }
function release() { if (state !== 'ready') return; state = 'run'; setLever(1); $('lever').classList.remove('on'); sfx('clunk'); setTimeout(() => sfx('go'), 150);
  $('turbo').classList.toggle('on', !!ST.T); hints(true); if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(30);
 }
{ const kn = $('knob'); let drag = null;
  kn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); if (state !== 'ready') return; drag = { y: e.clientY, k: leverK }; try { kn.setPointerCapture(e.pointerId); } catch (x) {} sfx('tick'); });
  kn.addEventListener('pointermove', e => { if (!drag || state !== 'ready') return; const k = clamp(drag.k + (e.clientY - drag.y) / 128, 0, 1); setLever(k); if (k > .92) { drag = null; release(); } });
  const up = () => { if (!drag) return; drag = null; if (state === 'ready') { const k0 = leverK, t0 = performance.now(); const back = () => { const f = Math.min(1, (performance.now() - t0) / 200); if (state === 'ready') { setLever(k0 * (1 - f)); if (f < 1) requestAnimationFrame(back); } }; back(); } };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => kn.addEventListener(ev, up)); }
function hints(on) { const fl = !(ST && ST.S); $('padL').innerHTML = (fl ? '↺' : '⬆') + '<small>augšup</small>'; $('padR').innerHTML = (fl ? '↻' : '⬇') + '<small>lejup</small>'; $('padL').classList.toggle('on', on); $('padR').classList.toggle('on', on); }
function handleEvents() {
  for (const e of sim.ev) { const k = e[0];
    if (k === 'launch') sfx('whoosh');

    else if (k === 'flip') { toast(`🤸 Salto ×${e[1]}!`); sfx('coin'); }
    else if (k === 'bounce') { puff(VEHM.g.position, 'dust', 3); camShake = .3; sfx('bump'); if (e[2]) toast('🏠 Lēciens pa jumtu!'); }
    else if (ejected) { if (k === 'crash' || (k === 'done' && save.veh === 'plane')) explodePlane(); } // lidmašīna bez pilota uzsprāgst; mašīna/skūteris aizripo un apstājas
    else if (k === 'touch') { puff(VEHM.g.position, 'dust', 4); sfx('bump'); }
    else if (k === 'bonk') { sfx('bump'); camShake = .3; }
    else if (k === 'crash') startCrash(e[1], e[2]);
    else if (k === 'done') finish(e[1] === 'land' ? 'land' : 'stop'); }
  sim.ev.length = 0;
}
function startCrash(kind, v) {
  state = 'crash'; crashT = 0; camShake = 1; joyReset(); $('eject').classList.remove('on'); $('turbo').classList.remove('on'); hints(false); inp.turbo = false; const p = VEHM.g.position.clone(), vel = new T3.Vector3(Math.sin(sim.psi) * sim.vz, sim.vy, Math.cos(sim.psi) * sim.vz), wall = kind === 'wall', b = wall ? sim.wall : surfAt(WORLD, sim.x, sim.z).b;
  breakApart(VEHM, vel, wall); updateStreaks(VEHM, 0, 0, 0, 0, false);
  // pilots: ietriecoties mājā – paliek iesprūdis sienā; citādi aizlido un nokrīt
  const pil = VEHM.pilot; FOCUS = null;
  if (wall && b && !b.landing) { const f = splat(pil, b, sim.x, p.y + .2, sim.z); DEB.push({ o: pil, rest: 2 }); FOCUS = { p: pil.position, nx: f.nx, nz: f.nz }; }
  else { scene.attach(pil); setPose(pil, 'stand'); DEB.push({ o: pil, v: new T3.Vector3(vel.x * .55 + rnd(-1, 1), Math.abs(vel.y) * .2 + rnd(3, 6), vel.z * .55), w: new T3.Vector3(rnd(-5, 5), rnd(-3, 3), rnd(-5, 5)), main: false, r: .25, rest: 0 }); }
  sparks(p.clone().add(new T3.Vector3(0, .5, 0)), 60, sim.vz); puff(p, 'dust', 10); puff(p, 'smoke', 4);
  if (b && !b.landing) { const y = wall ? clamp(p.y + 1, 2, b.h - 1) : b.h; if (wall) { bits(new T3.Vector3(p.x, y, p.z), 34, 'glass', -sim.vz); decal(b, y, p.x, p.z); } if (!wall || p.y > b.h - 5) bits(new T3.Vector3(p.x, b.h, p.z + (wall ? 1 : 0)), 26, 'tile', sim.vz); }
  sfx('crash'); if (b && !b.landing) setTimeout(() => sfx('glass'), 120);
  if (!ejected) endInfo = { kind: 'crash', dist: Math.max(0, sim.maxZ) };
}
// 🚀 katapulta: pilots izšaujas uz augšu un nedaudz uz priekšu, tad krīt; lidmašīna bez pilota nodur degunu, ietriecas un uzsprāgst fonā
let ejected = false, runId = 0, FOCUS = null, camW = 0;
function eject() { if (state !== 'run' || ejected || !sim || (sim.mode !== 'air' && sim.mode !== 'ground')) return; ejected = true; sim.coast = save.veh !== 'plane'; joyReset(); inp.turbo = false; $('turbo').classList.remove('on'); $('eject').classList.remove('on'); hints(false);
  const hx = Math.sin(sim.psi), hz = Math.cos(sim.psi), pil = VEHM.pilot; scene.attach(pil); setPose(pil, 'stand'); pil.rotation.set(-1.2, sim.psi, 0);
  PIL = { o: pil, v: new T3.Vector3(hx * (sim.vz + 5), Math.max(sim.vy, 0) + 10, hz * (sim.vz + 5)), t: 0, landed: false, tl: 0 };
  puff(pil.position, 'white', 3); sparks(pil.position.clone(), 14, sim.vz); sfx('eject'); camShake = .5; if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(40);  }
function updatePilot(dt) { if (!PIL || PIL.landed) return; const P = PIL, o = P.o; P.t += dt;
  // izšautais pilots lido kā lode un krīt (gaiss viņu bremzē → lidmašīna aizsteidzas priekšā); kur nokrīt – tur paliek
  P.v.y -= GR * 1.35 * dt; P.v.x *= 1 - .3 * dt; P.v.z *= 1 - .3 * dt; o.rotation.order = 'YXZ'; o.rotation.set(Math.atan2(Math.hypot(P.v.x, P.v.z), P.v.y), Math.atan2(P.v.x, P.v.z), 0);
  const x0 = o.position.x, z0 = o.position.z; o.position.addScaledVector(P.v, dt); const s = surfAt(WORLD, o.position.x, o.position.z);
  const stop = () => { P.landed = true; P.tl = runT; P.v.set(0, 0, 0); sfx('bump'); camShake = .4; };
  if (s.b && !s.b.landing && o.position.y < roofH(s.b, o.position.z) - .4 && !inside(s.b, x0, z0)) { const y = o.position.y; o.position.x = x0; o.position.z = z0; splat(o, s.b, x0, y, z0); P.wall = true; return stop(); }
  if (o.position.y <= s.h) { o.position.y = s.h; o.rotation.set(0, Math.PI, 0); setPose(o, 'wave'); puff(o.position, 'dust', 4); stop(); } }
const PAY = .65;
function finish(kind) {
  if (state === 'end') return;
  const landed = kind === 'land', ej = ejected, dist = Math.max(0, Math.round(ej && PIL ? PIL.o.position.z : endInfo ? endInfo.dist : sim.maxZ)), vid = save.veh, old = save.best[vid] || 0, rec = dist > old && dist >= 5;
  const payD = !ej && sim.flyZ != null && dist > sim.flyZ ? sim.flyZ + (dist - sim.flyZ) / 4 : dist; /* ripošana maksā ceturtdaļu no lidojuma */ const parts = [['🎢 Par lēcienu', '€10'], ['📏 Attālums', '€' + Math.round(payD / 2)]]; let money = 10 + Math.round(payD / 2); // lidmašīna planē īsāk (krīt redzami) → vairāk par metru
  if (landed) { const b = Math.round(dist / 15) + 5; money += b; parts.push(['🛬 Nolaidies', '+€' + b]); }
  if (ej) { money += 3; parts.push(['🚀 Katapulta', '+€3']); }
  if (sim.flips) { money += sim.flips * 2; parts.push([`🤸 Salto ×${sim.flips}`, '+€' + sim.flips * 2]); }
  if (sim.roofs) { money += sim.roofs * 2; parts.push([`🏠 Jumti ×${sim.roofs}`, '+€' + sim.roofs * 2]); }
  if (rec) { const b = 5 + Math.round((dist - old) / 10); money += b; parts.push(['🏆 Jauns rekords', '+€' + b]); }
  if (!save.first) { save.first = 1; money += 25; parts.push(['🎁 Pirmais lēciens', '+€25']); }
  money = Math.max(1, Math.round(money * PAY)); // lidot tagad vieglāk un tālāk → nauda −35 %
  const xp = Math.round(dist / 10) + (landed ? 5 : 0) + 2, lv0 = levelOf(save.xp).l;
  save.last = save.last || {}; const prevD = save.last[vid], more = prevD != null ? dist - prevD : 0; save.last[vid] = dist;
  save.xp += xp; save.flights++; if (rec) save.best[vid] = dist;
  const S = save.st; if (landed) S[{ plane: 'landP', scoot: 'landS', car: 'landC' }[vid]]++; else S.crash++; S.flips += sim.flips; S.roofs += sim.roofs; S.birds = (S.birds || 0) + birdsHit;
  walletAdd(money); persist(); medals(); hud(); placeBest();
  const lv1 = levelOf(save.xp).l;
  endInfo = { dist, money, xp, rec, landed };
  state = 'end'; $('eject').classList.remove('on'); document.body.classList.remove('run'); $('dist').classList.remove('on'); $('turbo').classList.remove('on'); hints(false); inp.turbo = false;
  const rid = ++runId; setTimeout(() => { if (state !== 'end' || rid !== runId) return;
    sheet(`<h2 style="text-align:center">${landed ? '🛬' : ej ? '🚀🧍' : '💥'} ${VEH[vid].i}</h2>
      <div class="big">${dist} m</div>${rec ? `<p style="text-align:center;font-weight:900;color:#ffd34d">🏆 Rekords!${old >= 5 ? ` +${Math.round(dist - old)} m` : ''}</p>` : `<p style="text-align:center;color:#c9d2ff">🏆 ${Math.round(old)} m</p>`}
      ${more > 0 && !rec ? `<p style="text-align:center;font-weight:900;color:#7dffa8">⬆ +${more} m vairāk nekā iepriekš</p>` : ''}
      <div class="res"><div class="part"><span>💰</span><b>+€${money}</b></div><div class="part"><span>⭐</span><b>+${xp}</b></div></div>
      ${lv1 > lv0 ? `<p style="text-align:center;font-weight:900;color:#7dffa8">⬆ ${lv1}. līmenis!</p>` : ''}
      <div class="row2"><button class="main ghostB" id="toShop">🔧 Darbnīca</button><button class="main green" id="again">🔁 Vēlreiz</button></div>`);
    $('again').onclick = () => go(); $('toShop').onclick = () => { closeSheet(); openShop(); };
    sfx(rec ? 'win' : 'coin');
  }, landed ? 450 : 250);
}

// ================= Darbnīca =================
function rampSpeed(st) { const s = new Sim(st, RAMP, WORLD); for (let i = 0; i < 120 * 40 && s.mode === 'ramp'; i++) s.step({ pitch: 0 }); return s.mode === 'ramp' ? s.v : (s.ev[0] || [0, s.v])[1]; }
function openShop() {
  camSnap = true;
  state = 'shop'; ejected = false; $('eject').classList.remove('on'); $('lever').classList.remove('on'); document.body.classList.remove('run'); closeSheet(); $('dist').classList.remove('on'); $('turbo').classList.remove('on'); hints(false); clearFX(); setVehicle(); updateStreaks(VEHM, 0, 0, 0, 0, false); renderShop(); $('shop').classList.add('on'); viewOffset();
}
function renderShop() {
  const vid = save.veh, V = VEH[vid], o = own(vid), sh = $('shop');
  let h = `<h3>🔧 Darbnīca <small>💰 €${wallet}</small></h3><div class="vtabs">${Object.keys(VEH).map(k => `<button data-v="${k}" class="${k === vid ? 'on' : ''}"><i>${VEH[k].i}</i>${VEH[k].n}${own(k) ? '' : `<em>🔒 €${VEH[k].p}</em>`}</button>`).join('')}</div>`;
  if (!o) { h += `<div class="vlock"><div style="font-size:54px">${V.i}</div><button class="buy ${wallet < V.p ? 'no' : ''}" id="buyV" style="width:100%;min-height:54px;font-size:17px">Nopirkt €${V.p}</button></div>`; sh.innerHTML = h; wireShop(); return; }
  const sel = selOf(vid);
  for (const [k, S] of Object.entries(V.slots)) { const lv = sel[k], have = o[k] || 0, nx = S.lv[have + 1];
    h += `<div class="slot"><i>${S.lv[lv].i || S.i}</i><div><b>${S.n} <span class="lvn">${lv}/${RP.NL}</span></b><small>${S.lv[lv].n}</small>
      <div class="lvs"><button data-k="${k}" data-l="${lv - 1}" ${lv > 0 ? '' : 'disabled'}>◀</button><div class="lvbar"><i style="width:${have / RP.NL * 100}%"></i><u style="width:${lv / RP.NL * 100}%"></u></div><button data-k="${k}" data-l="${lv + 1}" ${lv < have ? '' : 'disabled'}>▶</button></div></div>
      ${nx ? `<button class="buy ${wallet < nx.p ? 'no' : ''}" data-buy="${k}">+1<br>€${nx.p}</button>` : '<button class="buy max" disabled>MAX</button>'}</div>`; }
  const r = RAMPS[save.ramp], rn = RAMPS[save.ramp + 1];
  h += `<div class="slot"><i>🏗️</i><div><b>Rampa <span class="lvn">${save.ramp}/${RP.NL}</span></b><small>${r.h} m</small><div class="lvs"><div class="lvbar"><i style="width:${save.ramp / RP.NL * 100}%"></i><u style="width:${save.ramp / RP.NL * 100}%"></u></div></div></div>
    ${rn ? `<button class="buy ${wallet < rn.p ? 'no' : ''}" data-buy="ramp">+1<br>€${rn.p}</button>` : '<button class="buy max" disabled>MAX</button>'}</div>
    <p style="margin:6px 0 0;font-size:13px;color:#c9d2ff">🏆 <b style="color:#ffd34d">${Math.round(save.best[vid] || 0)} m</b></p>
    <button id="go">🚀 Aiziet!</button>`;
  sh.innerHTML = h; wireShop();
}
function wireShop() { const sh = $('shop');
  sh.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { save.veh = b.dataset.v; persist(); setVehicle(); renderShop(); sfx('tick'); });
  const bv = $('buyV'); if (bv) bv.onclick = () => { const V = VEH[save.veh]; if (wallet < V.p) { toast(`💰 Vēl €${V.p - wallet}`); sfx('bad'); return; } if (!TW.buyOk(V.p, wallet, V.n || V.t, bv, { i: V.i })) return; walletAdd(-V.p); save.own[save.veh] = { wheel: 0, aero: 0, eng: 0 }; persist(); setVehicle(); renderShop(); sfx('win'); };
  sh.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { own(save.veh)['u_' + b.dataset.k] = +b.dataset.l; persist(); setVehicle(); renderShop(); sfx('tick'); });
  sh.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy;
    if (k === 'ramp') { const rn = RAMPS[save.ramp + 1]; if (wallet < rn.p) { toast(`💰 Vēl €${rn.p - wallet}`); sfx('bad'); return; } if (!TW.buyOk(rn.p, wallet, 'augstāka rampa', b, { i: '🎢' })) return; walletAdd(-rn.p); save.ramp++; persist(); buildRamp(RAMPS[save.ramp].h); setVehicle(); renderShop(); sfx('win'); return; }
    const o = own(save.veh), S = VEH[save.veh].slots[k], nx = S.lv[(o[k] || 0) + 1]; if (wallet < nx.p) { toast(`💰 Vēl €${nx.p - wallet}`); sfx('bad'); return; }
    if (!TW.buyOk(nx.p, wallet, `${S.n}, ${(o[k] || 0) + 1}. līmenis`, b, { i: nx.i || S.i })) return; walletAdd(-nx.p); o[k] = (o[k] || 0) + 1; o['u_' + k] = o[k]; persist(); setVehicle(); renderShop(); sfx('win'); });
  const g = $('go'); if (g) g.onclick = () => go(); }

// ================= Kamera un kadrs =================
// ---- spidometrs un ātruma sajūta: līnijas no ekrāna vidus + plašāks skats ātrumā ----
const SPMAX = 400; let spShown = -1, fovK = 0;
function speedo(v) { const kmh = Math.round(v * 3.6); if (kmh === spShown) return; spShown = kmh; const f = clamp(kmh / SPMAX, 0, 1);
  $('spV').textContent = kmh; $('spArc').setAttribute('stroke-dasharray', `${f * 100} 100`); $('spNeedle').style.transform = `rotate(${-135 + 270 * f}deg)`;
  $('spArc').setAttribute('stroke', f > .75 ? '#ff5a4e' : f > .45 ? '#ffb020' : '#ffd34d'); }
const SFX = { c: $('sfx'), g: $('sfx').getContext('2d'), L: [] };
for (let i = 0; i < 46; i++) SFX.L.push({ a: Math.random() * 6.283, d: Math.random(), w: .6 + Math.random() * .8 });
function speedFx(dt, v) { const c = SFX.c, g = SFX.g, k = clamp((v - 18) / 55, 0, 1); fovK += (k - fovK) * Math.min(1, dt * 2);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  g.clearRect(0, 0, W, H); if (fovK < .02) return;
  const cx = W / 2, cy = H * .42, R = Math.hypot(W, H) * .55; g.lineCap = 'round';
  for (const l of SFX.L) { l.d += dt * (.9 + 2.6 * fovK) * l.w; if (l.d > 1) { l.d = .22 + Math.random() * .15; l.a = Math.random() * 6.283; }
    const ca = Math.cos(l.a), sa = Math.sin(l.a), r0 = l.d * R, r1 = r0 + (.04 + .22 * fovK) * R * l.w;
    g.strokeStyle = `rgba(255,255,255,${(.08 + .42 * fovK) * Math.min(1, (l.d - .22) * 5)})`; g.lineWidth = 1.2 + 2.2 * l.d * fovK;
    g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1, cy + sa * r1); g.stroke(); } }
// ---- minikarte (Kenney Minimap Pack, CC0, stils D – models/minimap.png): ielas no augšas, lidmašīna, trajektorija, rampa, rekords ----
// 1 flīze = 35 m (krustojums ik 2 flīzes = 70 m kvartāls); augšā – uz priekšu (+z), pa labi – −x (kā skatā no aizmugures)
const MM = { cv: $('mm'), img: new Image(), trail: [], t: 0, COLS: 9, ROWS: 12, T: 8, parks: null };
MM.img.src = 'models/minimap.png'; MM.cv.width = MM.COLS * MM.T; MM.cv.height = MM.ROWS * MM.T; MM.g = MM.cv.getContext('2d'); MM.g.imageSmoothingEnabled = false;
function mmDraw(px, pz) { const { g, T, COLS, ROWS } = MM, S = BLK / 2; if (!MM.img.complete) return;
  if (!MM.parks) MM.parks = new Set(CITY.parks.map(p => Math.round((p.x0 + p.x1) / 2 / BLK) + ':' + Math.floor((p.z0 + p.z1) / 2 / BLK)));
  const tile = (i, x, y) => g.drawImage(MM.img, (i % 5) * T, Math.floor(i / 5) * T, T, T, Math.round(x), Math.round(y), T, T);
  const tx0 = Math.round(-px / S) - (COLS >> 1), tz0 = Math.floor(pz / S) - 3; g.clearRect(0, 0, COLS * T, ROWS * T);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const tx = tx0 + c, tz = tz0 + ROWS - 1 - r, x = -tx * S, z = tz * S;
    const onX = ((tx % 2) + 2) % 2 === 1, onZ = ((tz % 2) + 2) % 2 === 0;
    tile(onX && onZ ? 6 : onX ? 5 : onZ ? 1 : MM.parks.has(Math.round(x / BLK) + ':' + Math.floor(z / BLK)) ? 13 : 14, c * T, r * T); }
  const at = (x, z) => [(-x / S - tx0) * T, (ROWS - 1 - (z / S - tz0)) * T + T / 2], inMap = y => y > -T && y < ROWS * T + T;
  for (let z = -RAMP.len * .8; z <= 0; z += S) { const [a, b] = at(0, z); if (inMap(b)) tile(20, a - T / 2, b - T / 2); } // rampa
  const best = save.best[save.veh] || 0; if (best > 20) { const [a, b] = at(0, best); if (inMap(b)) tile(24, a - T / 2, b - T / 2); } // rekords
  g.fillStyle = '#ffd34d'; MM.trail.forEach(([x, z]) => { const [a, b] = at(x, z); g.fillRect(Math.round(a) - 1, Math.round(b) - 1, 2, 2); });
  const [a, b] = at(px, pz); tile(15, a - T / 2, b - T / 2); }
const camT = new T3.Vector3(), camL = new T3.Vector3(), tmp = new T3.Vector3(), camOff = new T3.Vector3(); let camPsi = 0, camSnap = true;
// ---- 👀 skats no pilota acīm: rampā, lidojumā un pēc katapultas (līdz piezemējas); darbnīcā, avārijā un beigās – no malas ----
const FPV = { on: false, q: new T3.Quaternion(), q180: new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.PI), qd: new T3.Quaternion(), e: new T3.Euler(), back: false };
const fpNow = () => OPT.fp && VEHM && VEHM.eye && (state === 'ready' || state === 'run' && (ejected ? !!PIL && !PIL.landed : sim && sim.mode !== 'done'));
function fpMode(on) { if (on === FPV.on) return; FPV.on = on; FPV.back = false; VEHM.rig.visible = on && !ejected; camera.near = on ? .12 : .3; camera.updateProjectionMatrix(); if (!on) { camera.up.set(0, 1, 0); if (state === 'ready' || state === 'run') camSnap = true; else FPV.out = true; } FPV.snap = true; }
function fpCam(dt) { if (camSnap) { FPV.snap = true; camSnap = false; FPV.dn = 0; } const V = VEHM, k = FPV.snap ? 1 : 1 - Math.exp(-dt * 24); V.rig.visible = !ejected; (ejected ? PIL.o : V.pilot).visible = false;
  if (ejected) { const v = PIL.v, h = Math.hypot(v.x, v.z); FPV.e.set(clamp(Math.atan2(v.y, h) * .55, -.75, .5), Math.atan2(v.x, v.z) + Math.PI, 0, 'YXZ'); FPV.q.setFromEuler(FPV.e); camera.position.copy(PIL.o.position); camera.position.y += .6; camera.quaternion.slerp(FPV.q, FPV.snap ? 1 : 1 - Math.exp(-dt * 6)); }
  else { V.g.updateMatrixWorld(); camera.position.copy(V.eye); V.g.localToWorld(camera.position); FPV.dn = state === 'ready' ? .3 : (FPV.dn || 0) + ((sim.mode === 'ramp' ? .1 : save.veh === 'car' ? .3 : .2) - (FPV.dn || 0)) * Math.min(1, dt * 2.5); FPV.e.set(-FPV.dn, 0, 0); FPV.q.copy(V.g.quaternion).multiply(FPV.q180).multiply(FPV.qd.setFromEuler(FPV.e)); camera.quaternion.slerp(FPV.q, k);
    const s = V.str, t = 1 - Math.exp(-dt * 10), pl = save.veh === 'plane'; s.rotation.z += (inp.roll * (pl ? .7 : .85) - s.rotation.z) * t; if (save.veh === 'scoot') s.rotation.z = 0; if (pl) s.position.z += (V.str0.z - inp.pitch * .07 - s.position.z) * t; }
  FPV.snap = false; camera.getWorldDirection(tmp); FPV.back = tmp.z < .1; }
function fpSet(on, quiet) { if (OPT.fp === on) return; OPT.fp = on; saveOpt(); fpBtn(); if (!quiet) { sfx('tick'); toast(on ? '👀 Skats ar tēla acīm' : '🎥 Skats no aizmugures'); } }
function fpBtn() { const b = $('eye'); b.classList.toggle('fp', !!OPT.fp); b.title = OPT.fp ? 'Skats no aizmugures' : 'Skats ar tēla acīm'; b.setAttribute('aria-label', b.title); b.firstChild.textContent = OPT.fp ? '🎥' : '👀'; }
function frame(now) {
  requestAnimationFrame(frame);
  let dt = clamp((now - lastT) / 1000, 0, .25); lastT = now; if (document.hidden) return;
  DAYT += dt; applyDay();
  if (state === 'run') DYN.tick(now); else DYN.reset();
  STARS.position.copy(camera.position); if ((DAYT * 2 | 0) !== hudSec) { hudSec = DAYT * 2 | 0; hudKey = ''; hud(); }
  const paused = (state === 'run' || state === 'crash') && ($('ov').classList.contains('on') || !!document.getElementById('twIntro'));
  if (paused) { wind(0); engine(false); }
  if (state === 'run' && !paused) {
    acc += dt; runT += dt; const ip = ejected ? (sim.coast ? { pitch: 0, roll: 0, turbo: false, help: true } : { pitch: -.7, roll: 0, turbo: false, help: false }) : { pitch: inp.pitch, roll: inp.roll, turbo: inp.turbo, help: OPT.help };
    // pēc katapultas: gaida, kamēr pilots nokrīt un lidmašīna uzsprāgst (vai 4 s)
    if (ejected) { updatePilot(dt); if (DEB.length) updateDebris(dt); if (boomT && runT - boomT < 5 && DEB[0] && Math.random() < dt * 6) puff(DEB[0].o.position, 'smoke', 1);
      if (PIL && PIL.landed) { const t = runT - PIL.tl; if ((boomT && runT - boomT > 1.6 && t > .8) || (!boomT && sim.mode === 'done' && t > 1.2) || t > 4) finish('eject'); } }
    $('eject').classList.toggle('on', state === 'run' && !ejected && (sim.mode === 'air' && sim.air > .4 || sim.mode === 'ground'));
    while (acc >= DT && state === 'run' && sim.mode !== 'done') { prev.z = sim.z; prev.y = sim.y; prev.x = sim.x; prev.phi = sim.phi; prev.psi = sim.psi; prev.bank = sim.bank; prev.s = sim.s; sim.step(ip); acc -= DT; handleEvents(); }
    const a = state === 'run' ? acc / DT : 1, L2 = (k) => prev[k] + (sim[k] - prev[k]) * a, z = L2('z'), y = L2('y'), x = L2('x'), ph = prev.phi + wrap(sim.phi - prev.phi) * a;
    VEHM.g.position.set(x, y, z); VEHM.g.rotation.set(-ph, L2('psi'), -L2('bank'));
    if (state === 'run') updateBirds(dt);
    if (state === 'run') { const sp = sim.speed; if (VEHM.spin) VEHM.spin.rotation.z += dt * (sim.thr ? 60 : 8 + sp * .5);
      VEHM.flameM.forEach(f => { f.visible = sim.thr; if (sim.thr) f.scale.setScalar(.8 + Math.random() * .5); });
      updateStreaks(VEHM, dt, sp, sim.mode === 'air' ? sim.alpha : 0, sim.mode === 'air' ? sim.cl : 0, OPT.streaks && !boomT);
      $('dM').textContent = Math.max(0, Math.round(ejected && PIL ? PIL.o.position.z : sim.maxZ)) + ' m'; $('dSub').textContent = `⬆ ${Math.max(0, Math.round(sim.y - surfAt(WORLD, sim.x, sim.z).h))} m`; speedo(ejected && PIL ? PIL.v.length() : sp);
      if (ST.T) $('turbo').style.setProperty('--f', (sim.fuel / ST.fuel * 100) + '%');
      if (!sim.stall) $('warn').classList.remove('on');
      wind(sp); engine(sim.thr);
      const fx = Math.sin(sim.psi), fz = Math.cos(sim.psi);
      if (sim.thr && VEHM.flames.length && Math.random() < dt * 12) puff(tmp.set(x - fx * (VEHM.len * .7), y + .4, z - fz * (VEHM.len * .7)), 'trail', 1);
      if (sim.engDead && !boomT && Math.random() < dt * 14) puff(tmp.set(x + fx * VEHM.len * .4, y + .7, z + fz * VEHM.len * .4), 'trail', 1); }
  } else if (state === 'shop') { shopT += dt; wind(0); engine(false); }
  if (GATE) { gateA += ((state === 'shop' || state === 'ready' ? 0 : 1) - gateA) * Math.min(1, dt * 6); GATE.userData.bar.rotation.z = gateA * 1.45 + (state === 'ready' ? leverK * .06 : 0); }
  if (!paused && (state === 'crash' || state === 'end')) { crashT += dt; updateDebris(dt); updatePilot(dt); wind(0); engine(false);
    if (state === 'crash' && crashT < 3 && Math.random() < dt * 8 && DEB[0]) puff(DEB[0].o.position, 'smoke', 1);
    if (state === 'crash' && (ejected ? (PIL && PIL.landed) || crashT > 8 : crashT > (FOCUS ? 2.4 : .9))) finish('crash'); } // sienā iesprūdušo cilvēciņu parāda ilgāk
  updateFX(dt); driftClouds(dt);
  // ēna
  const vp = state === 'shop' || state === 'run' ? VEHM.g.position : PIL ? PIL.o.position : VEHM.g.position, sh = state === 'run' && sim && sim.mode !== 'ramp' ? surfAt(WORLD, vp.x, vp.z).h : -9;
  shadow.visible = sh > -1 && vp.y - sh < 60; if (shadow.visible) { const k = clamp(1 - (vp.y - sh) / 60, .2, 1); shadow.position.set(vp.x, sh + .08, vp.z); shadow.scale.setScalar(VEHM.len * .45 * (1.4 - k * .4)); shadow.material.opacity = .3 * k; }
  // kamera
  const port = W < H, fp = fpNow(); fpMode(!!fp); if (!fp) { VEHM.pilot.visible = true; }
  if (fp) fpCam(dt);
  else if (state === 'shop') { const p = VEHM.g.position, a = Math.sin(shopT * .25) * .6 + .75, r = VEHM.len * 1.3 + 4;
    camT.set(p.x + Math.sin(a) * r, p.y + 2.2 + r * .15, p.z + Math.cos(a) * r); camL.set(p.x, p.y + .9, p.z); if (camSnap) { camera.position.copy(camT); camSnap = false; } else camera.position.lerp(camT, 1 - Math.exp(-dt * 3)); }
  else if (state === 'run' || state === 'ready') { const p = ejected && PIL ? PIL.o.position : VEHM.g.position, sp = state === 'ready' ? 0 : ejected && PIL ? Math.min(25, PIL.v.length()) : sim.speed, back = (port ? 6.5 : 5.2) + VEHM.len * .95 + sp * .045, up = 1.7 + VEHM.len * .32 + sp * .018;
    const onR = !ejected && (state === 'ready' || sim.mode === 'ramp' || p.z < 0); camPsi += wrap(sim.psi - camPsi) * Math.min(1, dt * 2.5); const hx = Math.sin(camPsi), hz = Math.cos(camPsi);
    let cy = p.y + up, cz = p.z - back * hz, cx = p.x - back * hx;
    // rampas pozīcija interpolēta tāpat kā braucamrīks (citādi kamera raustās ar fizikas soļu skaitu kadrā)
    if (onR) { const rs0 = (sim.mode === 'ramp' ? prev.s + (sim.s - prev.s) * (acc / DT) : RAMP.len) - back, rp = rampAt(RAMP, Math.max(0, rs0)); cy = Math.max(cy, rp.y + up + 1); cz = rp.z + Math.min(0, rs0); cx = p.x; }
    if (state === 'ready') { cy = p.y + 2.2 + VEHM.len * .15; cz = p.z - (3.5 + VEHM.len * .9); cx = p.x; }
    // kamera piesieta braucamrīkam (bez atpalikšanas ātrumā → neraustās); gludi mainās tikai nobīde
    camOff.lerp(tmp.set(cx - p.x, cy - p.y, cz - p.z), camSnap ? 1 : 1 - Math.exp(-dt * 3)); camSnap = false; camera.position.copy(p).add(camOff);
    const la = 10 + sp * .25; camL.set(p.x + hx * la, p.y + 1 + (state === 'ready' ? -2.5 : 0), p.z + hz * la);
    // pēc katapultas skats nedaudz pagriežas uz lidmašīnu, ja tā ir priekšā – avāriju redz fonā
    if (ejected) { const tp = boomT && DEB[0] ? DEB[0].o.position : VEHM.g.position; tmp.copy(tp).sub(camera.position); const w = tmp.x * hx + tmp.z * hz > 5 && tmp.length() < 280 ? .4 : 0; camW += (w - camW) * Math.min(1, dt * 2); camL.lerp(tp, camW); } }
  else if (!(ejected && state === 'end')) { const tgt = FOCUS ? FOCUS.p : DEB[0] ? DEB[0].o.position : VEHM.g.position;
    if (FOCUS) camT.set(tgt.x + FOCUS.nx * 10 + FOCUS.nz * 4, tgt.y + 2.5 + Math.min(2, crashT), tgt.z + FOCUS.nz * 10 - FOCUS.nx * 4); // skats uz sienā iesprūdušo cilvēciņu
    else camT.set(tgt.x + 8 + Math.min(6, crashT), tgt.y + 5 + Math.min(4, crashT), tgt.z - 14);
    camL.copy(tgt); camL.y += 1.5; camera.position.lerp(camT, FPV.out ? 1 : 1 - Math.exp(-dt * 2)); FPV.out = false; }
  if (!fp) camera.lookAt(camL);
  cullChunks(); updateDecoBirds(dt);
  // ātrumā skats paplašinās (līdz +12°) un no vidus skrien līnijas
  speedFx(dt, state === 'run' && sim && !ejected ? sim.speed : 0);
  if (state === 'run' && sim && (MM.t += dt) > .1) { MM.t = 0; const mp = ejected && PIL ? PIL.o.position : VEHM.g.position; if (sim.mode !== 'ramp') { MM.trail.push([mp.x, mp.z]); if (MM.trail.length > 400) MM.trail.shift(); } mmDraw(mp.x, mp.z); } const fv = BASEFOV + (fp ? 7 : 0) + 12 * fovK; if (Math.abs(camera.fov - fv) > .05) { camera.fov = fv; camera.updateProjectionMatrix(); }
  if (camShake > 0) { camShake = Math.max(0, camShake - dt * 1.6); camera.position.x += rnd(-.3, .3) * camShake; camera.position.y += rnd(-.3, .3) * camShake; }
  gfxRender();
}

// ================= Vadība =================
// vadība: ekrāns sadalīts uz pusēm – turi kreisajā pusē = deguns augšup, labajā = lejup (bez spārniem – griešanās);
// turot pavelc pirkstu ⬅➡ – stūrē. Tastatūra – bultiņas.
const TOUCH = new Map(); let kUp = 0, kDn = 0, kL = 0, kR = 0;
function recalcInput() { let tp = 0, tr = 0, last = null; TOUCH.forEach(t => { tp += t.side; last = t; }); if (last) tr = clamp((last.x - last.x0) / 70, -1, 1);
  inp.pitch = clamp(tp + kUp - kDn, -1, 1); inp.roll = clamp(tr + kR - kL, -1, 1); padDraw(); }
function padDraw() { let l = 0, r = 0; TOUCH.forEach(t => t.side > 0 ? l = 1 : r = 1); $('padL').classList.toggle('hit', !!l); $('padR').classList.toggle('hit', !!r); }
$('cv').addEventListener('pointerdown', e => { audioInit(); if (state !== 'run') return; TOUCH.set(e.pointerId, { side: e.clientX < W / 2 ? 1 : -1, x0: e.clientX, x: e.clientX }); try { $('cv').setPointerCapture(e.pointerId); } catch (x) {} recalcInput(); });
$('cv').addEventListener('pointermove', e => { const t = TOUCH.get(e.pointerId); if (!t) return; t.x = e.clientX; recalcInput(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => $('cv').addEventListener(ev, e => { if (TOUCH.delete(e.pointerId)) recalcInput(); }));
function joyReset() { TOUCH.clear(); recalcInput(); }
const tb = $('turbo');
tb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); inp.turbo = true; tb.classList.add('on'); try { tb.setPointerCapture(e.pointerId); } catch (x) {} if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(15); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => tb.addEventListener(ev, () => { inp.turbo = false; }));
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'ArrowUp' || e.key === 'w') kUp = 1; else if (e.key === 'ArrowDown' || e.key === 's') kDn = 1; else if (e.key === 'ArrowLeft' || e.key === 'a') kL = 1; else if (e.key === 'ArrowRight' || e.key === 'd') kR = 1; else if (e.key === 'v' || e.key === 'V') { if (state === 'run' || state === 'ready') fpSet(!OPT.fp); } else if (e.key === ' ') { inp.turbo = true; e.preventDefault(); if (state === 'ready') release(); } else if (e.key === 'Enter' && (state === 'shop' || state === 'end')) go(); else if (e.key === 'Enter' && state === 'ready') release(); recalcInput(); });
addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'w') kUp = 0; else if (e.key === 'ArrowDown' || e.key === 's') kDn = 0; else if (e.key === 'ArrowLeft' || e.key === 'a') kL = 0; else if (e.key === 'ArrowRight' || e.key === 'd') kR = 0; else if (e.key === ' ') inp.turbo = false; recalcInput(); });
addEventListener('contextmenu', e => e.preventDefault());
$('quit').addEventListener('click', e => { e.stopPropagation(); if (state === 'ready' || state === 'run' || state === 'crash') { inp.turbo = false; joyReset(); openShop(); } });
$('eye').addEventListener('click', e => { e.stopPropagation(); audioInit(); fpSet(!OPT.fp); }); fpBtn();
$('cv').addEventListener('wheel', e => { if (state === 'run' || state === 'ready') { if (e.deltaY < -4) fpSet(true); else if (e.deltaY > 4) fpSet(false); } }, { passive: true });
$('eject').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); eject(); });

// ================= UI palīgi =================
function sheet(html) { $('sheet').innerHTML = html; $('ov').classList.add('on'); }
function closeSheet() { $('ov').classList.remove('on'); }
let toastT = 0; function toast(t) { const el = $('toast'); el.innerHTML = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }
let banT = 0; function banner(t, s) { const el = $('banner'); el.innerHTML = t; el.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => el.classList.remove('on'), (s || 3) * 1000); }
let warnT = 0; function warn(t) { const el = $('warn'); el.textContent = t; el.classList.add('on'); clearTimeout(warnT); warnT = setTimeout(() => el.classList.remove('on'), 1200); }
let hudKey = '', hudSec = 0;
function hud() { const lv = levelOf(save.xp), key = [lv.l, lv.cur, wallet, Math.floor(hourNow() * 6)].join('|'); if (key === hudKey) return; hudKey = key;
  const hh = hourNow(); $('sLv').textContent = `🛫 ${lv.l}. līm. · ${isNight() ? '🌙' : '☀️'} ${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.floor(hh % 1 * 60)).padStart(2, '0')}`; $('sXp').style.width = (lv.cur / lv.need * 100) + '%';
  $('sMoney').innerHTML = `<b style="color:${wallet < 0 ? '#ff5a6a' : '#ffd34d'};font-size:14px;display:inline">💰 €${wallet}</b>`;
  if (state === 'shop' && $('shop').classList.contains('on')) { const s = $('shop').querySelector('h3 small'); if (s) s.textContent = `💰 €${wallet}`; } }
$('gear').onclick = e => { e.stopPropagation(); audioInit(); if ($('ov').classList.contains('on') && !$('setOk')) { toast('⚙ Iestatījumi – kad aizver šo logu'); return; }
  sheet(`<h2>⚙ Iestatījumi</h2><div class="setBox"><div class="step">📻 Radio un dziesmas</div><div id="radioC">${window.TWRadio ? TWRadio.controlsHTML() : ''}</div></div>
    <div class="setBox"><label class="setRow">🔔 Efekti (vējš, avārijas) <input id="fxV" type="range" min="0" max="100" value="${Math.round(FXV * 100)}"></label></div>
    <div class="setBox"><div class="step">🛫 Lidojums</div><div class="setRow" style="margin:6px 0">🧭 Palīgs izlīdzina</div><div class="seg" id="sHelp"><button data-x="1" class="${OPT.help ? 'on' : ''}">Ieslēgts</button><button data-x="0" class="${OPT.help ? '' : 'on'}">Izslēgts</button></div>
      <div class="setRow" style="margin:10px 0 6px">👀 Skats lidojumā</div><div class="seg" id="sFp"><button data-x="0" class="${OPT.fp ? '' : 'on'}">No aizmugures</button><button data-x="1" class="${OPT.fp ? 'on' : ''}">Ar tēla acīm</button></div>
      <div class="setRow" style="margin:10px 0 6px">🌬 Gaisa strīpas</div><div class="seg" id="sStr"><button data-x="1" class="${OPT.streaks ? 'on' : ''}">Rādīt</button><button data-x="0" class="${OPT.streaks ? '' : 'on'}">Nerādīt</button></div>
      <div class="setRow" style="margin:10px 0 6px">✨ Grafika (ēnas, izpludināts tālums)</div><div class="seg" id="sGfx"><button data-x="1" class="${GFX.hi ? 'on' : ''}">Augsta</button><button data-x="0" class="${GFX.hi ? '' : 'on'}">Vienkārša</button></div></div>
    <button class="main ghostB" id="howTo" style="margin-bottom:8px">❓ Kā spēlēt</button>
    <p style="color:#9fb0ff;font-size:13.5px">Radio un Papīra Lidmašīnu dziesmas skan visās Tailers World spēlēs.</p>
    <p style="color:#9fb0ff;font-size:11.5px">3D modeļi: Vojtěch Balák, jeremy (CC BY 3.0, Poly Pizza), Quaternius (CC0).</p><button class="main" id="setOk">✔ Gatavs</button>`);
  $('howTo').onclick = () => { closeSheet(); intro(true); };
  if (window.TWRadio) TWRadio.wire($('radioC'));
  $('fxV').oninput = () => { FXV = $('fxV').value / 100; try { localStorage.setItem('rpFx', FXV); } catch (x) {} sfx('tick'); };
  $('sGfx').querySelectorAll('button').forEach(b => b.onclick = () => { OPT.gfx = b.dataset.x === '1'; saveOpt(); gfxSet(OPT.gfx); GFX.slow = 0; $('sGfx').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  [['sHelp', 'help'], ['sStr', 'streaks']].forEach(([id, k]) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { OPT[k] = b.dataset.x === '1'; saveOpt(); $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('sFp').querySelectorAll('button').forEach(b => b.onclick = () => { fpSet(b.dataset.x === '1', true); $('sFp').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('setOk').onclick = () => { closeSheet(); if (state === 'end') finishSheetAgain(); }; };
function finishSheetAgain() { openShop(); }

// ================= Skaņa =================
let FXV = 1; try { FXV = +(localStorage.getItem('rpFx') ?? 1); } catch (e) {}
let AC = null, windG = null, engG = null, engO = null;
function audioInit() { if (window.TWRadio) TWRadio.start(); if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); const n = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = n; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .7; windG = AC.createGain(); windG.gain.value = 0; src.connect(f); f.connect(windG); windG.connect(AC.destination); src.start(); windG.f = f;
    engO = AC.createOscillator(); engO.type = 'sawtooth'; engO.frequency.value = 90; engG = AC.createGain(); engG.gain.value = 0; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; engO.connect(lp); lp.connect(engG); engG.connect(AC.destination); engO.start(); } catch (e) {} }
function wind(sp) { if (!windG) return; windG.gain.setTargetAtTime(Math.min(.18, sp * .004) * FXV, AC.currentTime, .15); windG.f.frequency.setTargetAtTime(300 + sp * 18, AC.currentTime, .2); }
function engine(on) { if (!engG) return; engG.gain.setTargetAtTime(on ? .07 * FXV : 0, AC.currentTime, .05); if (on) engO.frequency.setTargetAtTime(110 + Math.random() * 30, AC.currentTime, .05); }
function tone(f0, f1, d, type = 'sine', vol = .12, delay = 0) { if (!AC) return; const t0 = AC.currentTime + delay, o = AC.createOscillator(), gn = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d);
  gn.gain.setValueAtTime(Math.max(.0011, vol * FXV), t0); gn.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(gn); gn.connect(AC.destination); o.start(t0); o.stop(t0 + d + .05); }
function noise(d, vol, f0, delay = 0) { if (!AC) return; const t0 = AC.currentTime + delay, n = AC.createBuffer(1, Math.floor(AC.sampleRate * d), AC.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
  const s = AC.createBufferSource(); s.buffer = n; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = f0; const g = AC.createGain(); g.gain.value = vol * FXV; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t0); }
function sfx(k) { if (!AC) return;
  if (k === 'tick') tone(900, 1200, .06, 'sine', .08);
  else if (k === 'bad') tone(300, 200, .28, 'triangle', .1);
  else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .25, 'triangle', .12, i * .1));
  else if (k === 'coin') { tone(988, 988, .08, 'square', .05); tone(1319, 1319, .2, 'square', .05, .08); }
  else if (k === 'go') { tone(300, 600, .4, 'triangle', .08); }
  else if (k === 'clunk') { tone(160, 70, .18, 'square', .12); noise(.12, .25, 1400); }
  else if (k === 'whoosh') noise(.6, .25, 1800);
  else if (k === 'stall') tone(700, 400, .3, 'square', .05);
  else if (k === 'bump') { tone(120, 60, .15, 'triangle', .2); noise(.15, .2, 500); }
  else if (k === 'crash') { tone(90, 40, .5, 'triangle', .3); noise(.9, .5, 900); noise(.5, .3, 3000, .05); }
  else if (k === 'glass') for (let i = 0; i < 7; i++) tone(2400 + Math.random() * 2400, 1800 + Math.random() * 1200, .12, 'triangle', .05, i * .045 + Math.random() * .03);
  else if (k === 'bird') { tone(1500, 900, .12, 'triangle', .07); tone(1400, 800, .14, 'triangle', .06, .14); noise(.12, .2, 2500); }
  else if (k === 'sputter') for (let i = 0; i < 6; i++) { tone(90, 60, .08, 'sawtooth', .08, i * .13); noise(.08, .2, 600, i * .13); }
  else if (k === 'eject') { noise(.35, .4, 2500); tone(300, 900, .25, 'square', .06); }
 }

// ================= Saglabāšana, nauda, medaļas =================
const ONLINE = location.protocol === 'https:'; let UID = null, NAME = '', NICK = '', wallet = 0;
const LKEY = () => 'rpSave' + (UID ? ':' + UID : '');
function persist() { try { localStorage.setItem(LKEY(), JSON.stringify(save)); } catch (e) {} if (UID) firebase.database().ref('rampa/saves/' + UID).set(save).catch(() => {}); }
function walletAdd(m) { wallet = wallet + m; hudKey = ''; hud(); if (UID) TW.wallet.add(UID, m).then(v => { wallet = v; hudKey = ''; hud(); }).catch(() => {}); else try { localStorage.setItem('rpWalletDev', wallet); } catch (e) {} }
function medals() { if (!UID || !window.TWA) return; const S = save.st, b = save.best;
  TWA.sync(UID, { rpFlights: save.flights, rpPlane: b.plane || 0, rpLandP: S.landP, rpScoot: b.scoot || 0, rpLandS: S.landS, rpFlip: S.flips, rpCar: b.car || 0, rpRoof: S.roofs, rpCrash: S.crash, rpBird: S.birds || 0, rpLevel: levelOf(save.xp).l })
    .then(n => n.forEach((m, i) => setTimeout(() => toast(`🏅 Jauna medaļa!<br><span style="font-size:28px">${m.i}</span> ${TWA.title ? TWA.title(m) : m.t}`), 3600 * i + 2500))).catch(() => {}); }
function fixSave() { const d = { plane: 0, scoot: 0, car: 0 }; save.best = Object.assign(d, save.best || {}); save.st = Object.assign({ landP: 0, landS: 0, landC: 0, crash: 0, flips: 0, roofs: 0 }, save.st || {});
  save.own = save.own || {}; if (!save.own.plane) save.own.plane = { wheel: 0, wing: 0, eng: 0, long: 0 }; if (!VEH[save.veh] || !save.own[save.veh]) save.veh = 'plane'; save.ramp = clamp(save.ramp || 0, 0, RAMPS.length - 1); }
// instrukcija pirms pirmā lidojuma: īsti kadri no spēles (rampa/intro/1..5.webp)
const INTRO = [{ img: 'intro/1.webp?v=2', t: 'Velc sviru – aiziet!' }, { img: 'intro/2.webp?v=2', t: 'Kreisā puse – augšup, labā – lejup' }, { img: 'intro/3.webp?v=2', t: 'Turi un velc ⬅➡ – stūrē' },
  { img: 'intro/4.webp?v=2', t: '🚀 Katapulta – izšaujies!' }, { img: 'intro/5.webp?v=2', t: 'Pērc uzlabojumus – lido tālāk!' }];
const intro = force => window.TW && TW.intro ? TW.intro('rampa', INTRO, force) : Promise.resolve();
function start() { loadModels(start2); }
function start2() { const ld = $('loading'); if (ld) ld.remove(); fixSave(); initStreaks(); buildCity(); buildRamp(RAMPS[save.ramp].h); gfxSetup(); resize(); openShop(); sharpenTextures(); warmUp(); hud(); requestAnimationFrame(frame); intro();
 }
if (!ONLINE) { try { const s = JSON.parse(localStorage.getItem('rpSave')); if (s) save = Object.assign(save, s); wallet = +(localStorage.getItem('rpWalletDev') || 0); } catch (e) {} }
if (ONLINE && window.firebase && window.TW_FIREBASE) {
  firebase.auth().onAuthStateChanged(async u => {
    if (!u) { location.href = '../index.html'; return; }
    UID = u.uid; NAME = u.email.split('@')[0]; const db = firebase.database();
    try { const v = (await db.ref('users/' + UID).get()).val() || {}; if (v.name) NAME = v.name; NICK = v.nick || ''; if (v.look) LOOK = Object.assign(LOOK, v.look); } catch (e) {}
    try { const s = (await db.ref('rampa/saves/' + UID).get()).val(); if (s) save = Object.assign(save, s); else { const l = JSON.parse(localStorage.getItem(LKEY())); if (l) save = Object.assign(save, l); } } catch (e) {}
    TW.wallet.watch(UID, v => { if (v != null) { wallet = v; hudKey = ''; hud(); } });
    if (window.TW) await TW.ready;
    if (window.TW) TW.heartbeat(UID, () => ({ game: 'Mega rampa', where: state === 'run' || state === 'ready' ? `Lido ${VEH[save.veh].i} ${Math.round(sim ? sim.maxZ : 0)} m` : `Darbnīcā (līm. ${levelOf(save.xp).l})`, name: NAME, nick: NICK, lv: levelOf(save.xp).l }));
    db.ref('kicks/' + UID).on('value', s => { const k = s.val(); if (k && k.until > TW.now()) { alert('Tevi uz laiku izmeta no spēles. Spēlē draudzīgi! 🙂'); location.href = '../index.html'; } }, () => {});
    if (window.TWA && TWA.load) TWA.load(UID).catch(() => {});
    start();
  });
} else start();
