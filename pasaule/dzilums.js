// dzilums.js – tāluma izplūšana (DOF), krāsainie stari (krāsa = vietas veids, kā kartē) un aplis zem spēlētāja.

// ================= Tāluma izplūšana =================
// Triks bez papildu dziļuma bildes: kad viss necaurspīdīgais uzzīmēts, nokopē ekrānu (ar mazākām kopijām – mip) un uzliek
// miglainas „sienas” D0, D0·r, D0·r²… metros. Tuvākās lietas sienu aizsedz pašas, tāpēc paliek asas; uzraksti un stari zīmējas pēc tam – arī asi.
const DOF = { n: 5, tex: null, w: 0, h: 0, on: false };
{ const gl = renderer.getContext(), ok = renderer.capabilities.isWebGL2; DOF.ok = ok; if (ok) {
  const P = [], L = [], X = []; for (let i = DOF.n - 1; i >= 0; i--) { const b = P.length / 3; P.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); L.push(i, i, i, i); X.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new T3.Float32BufferAttribute(L, 1)); g.setIndex(X);
  DOF.t = new T3.Texture();
  DOF.u = { t: { value: DOF.t }, d: { value: new T3.Vector2(30, 1.42) }, px: { value: new T3.Vector2() }, r: { value: 1 } };
  const m = new T3.ShaderMaterial({ uniforms: DOF.u, transparent: true, depthWrite: false, toneMapped: false, side: T3.DoubleSide,
    vertexShader: `attribute float aL; uniform vec2 d; varying vec2 vU; varying float vL; void main() { vec4 c = projectionMatrix * vec4(0., 0., -d.x * pow(d.y, aL), 1.); vU = position.xy * .5 + .5; vL = aL; gl_Position = vec4(position.xy, min(c.z / c.w, .99999), 1.); }`,
    fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float r; varying vec2 vU; varying float vL;
      void main() { float R = r * (1.1 + vL * 1.45), l = max(0., log2(R) - .35); vec2 q = px * R; vec3 c = textureLod(t, vU, l).rgb * 2.;
      c += textureLod(t, vU + q * vec2(1., 0.), l).rgb + textureLod(t, vU + q * vec2(-1., 0.), l).rgb + textureLod(t, vU + q * vec2(.5, .87), l).rgb + textureLod(t, vU + q * vec2(-.5, .87), l).rgb + textureLod(t, vU + q * vec2(.5, -.87), l).rgb + textureLod(t, vU + q * vec2(-.5, -.87), l).rgb;
      gl_FragColor = vec4(c / 8., .62); }` });
  const o = DOF.m = new T3.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -50; o.visible = false; scene.add(o);
  o.onBeforeRender = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = renderer.properties.get(DOF.t), S = renderer.state;
    if (w !== DOF.w || h !== DOF.h) { if (DOF.tex) gl.deleteTexture(DOF.tex); DOF.tex = gl.createTexture(); DOF.w = w; DOF.h = h; S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, DOF.tex); gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGB8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); p.__webglTexture = DOF.tex; p.__webglInit = true; }
    S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, DOF.tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h); gl.generateMipmap(gl.TEXTURE_2D);
    DOF.u.px.value.set(1 / w, 1 / h); DOF.u.r.value = h / (W < H ? 780 : 520); DOF.u.d.value.x = 30 + Math.max(0, camera.position.y - 4) * 1.6; /* no augšas skaties tālāk – pilsēta zem kājām paliek asa */ };
  $('cv').addEventListener('webglcontextlost', () => { DOF.w = 0; DOF.tex = null; });
} }
// galvenais skats: tikai te ir izplūšana (karte, foto kabīne, tuneļi un māja paliek asi); „Vienkārša” grafika vai lēns telefons – bez tās
function drawMain() { if (DOF.m) DOF.m.visible = OPT.gfx && !inTun && !HOME.in && DYN.pr > 1.25; renderer.render(scene, camera); if (DOF.m) DOF.m.visible = false; }

// ================= Stari =================
const beamGeo = (r, h, top = 0) => { const g = new T3.CylinderGeometry(r, r, h, 20, 1, true), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) c.push(1, 1, 1, p.getY(i) > 0 ? top : 1); g.setAttribute('color', new T3.Float32BufferAttribute(c, 4)); return g; };
const beamMat = (c, op, fog = false) => new T3.MeshBasicMaterial({ color: lin(c), vertexColors: true, transparent: true, opacity: op, side: T3.DoubleSide, depthWrite: false, fog });
const tallBeam = (c, r = .7) => new T3.Mesh(beamGeo(r, 60, .25), beamMat(c, .6));
// zemes apļa krāsa no tuvākās vietas – tā pati, kas kartē (bez ikonām virs vietām: spēlētāju lūgums)
function ringTag(r) { r.tg = 1; if (r.nb) return; /* pie spēļu dēļiem – dēļa rāmja krāsa */ const x = r.o.position.x, z = r.o.position.z, P = PORTALS.find(q => Math.hypot(q.x - x, q.z - z) < 1); let p = null, d = 4; for (const q of PLACES) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; p = q; } } const c = lin(P ? KMC.big : p ? KMC[kmCat(p)] : KMC.shop); r.o.material.color.copy(c); r.b.material.color.copy(c); }
let rgT = 0; function starTk(dt) { if ((rgT -= dt) < 0) { rgT = 2; for (const r of RINGS) if (!r.tg) ringTag(r); }
  for (const r of RINGS) { const s = 1 + Math.sin(TT * 2.6 + r.t) * .06, d = Math.hypot(r.o.position.x - camera.position.x, r.o.position.z - camera.position.z); r.o.scale.set(s, s, 1); r.b.material.opacity = (.6 + Math.sin(TT * 2 + r.t) * .1) * clamp((d - 5) / 7, 0, 1) * (MG.on ? .12 : 1); /* spēles laikā stars neaizsedz mērķus */ } }

// ================= Aplis zem spēlētāja =================
// Vienmēr uz zemes, arī lecot – redzams, kur piezemēsies.
let MYR = null; const myrA = new T3.Vector3(), myrB = new T3.Vector3();
function myRing() { if (!MYR) { const t = canvasTex(256, 256, g => { const c = (r, w, s) => { g.beginPath(); g.arc(128, 128, r, 0, 7); g.lineWidth = w; g.strokeStyle = s; g.stroke(); }; g.fillStyle = 'rgba(31,139,255,.22)'; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); c(104, 40, '#fff'); c(104, 24, '#1f8bff'); }); t.anisotropy = 4;
    MYR = new T3.Mesh(new T3.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); MYR.renderOrder = -5; scene.add(MYR); }
  const on = MYR.visible = !!me.g && me.g.visible && !HOME.in && !me.swim && !me.seat && !me.pas && !REG.on && !fpOn() && !(KM.on || KM.k > 0); if (!on) return;
  let y = TUN.y; if (!inTun) { const s = groundAt.s, G = (x, z) => groundAt(x, z, me.y + .3, .1), e = .5; y = me.on ? me.y : G(me.x, me.z); const a = G(me.x + e, me.z) - G(me.x - e, me.z), b = G(me.x, me.z + e) - G(me.x, me.z - e); groundAt.s = s; myrA.set(Math.abs(a) < .9 ? -a : 0, 2 * e, Math.abs(b) < .9 ? -b : 0).normalize(); } else myrA.set(0, 1, 0);
  myrB.lerp(myrA, .3); if (myrB.lengthSq() < .5) myrB.copy(myrA); MYR.quaternion.setFromUnitVectors(UP, myrB.normalize()); const h = Math.max(0, me.y - y), k = (me.ride ? me.ride === 'auto' ? 2.3 : 1.5 : 1) * (1 - clamp(h / 30, 0, .35)); MYR.position.set(me.x, Math.max(y, WATER) + .05, me.z); MYR.scale.set(k, 1, k); }
