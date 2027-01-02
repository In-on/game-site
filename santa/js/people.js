// 家族、子供、幽霊
const dim = c => new THREE.Color(c).multiplyScalar(.74).getHex();
const ROLES = {
  father: { n: 'お父さん', h: 1.0, skin: 0xd9a585, hair: 0x15110f, cloth: 0x5a7096, mat: 'stripe', pitch: .7, lines: ['誰だ！そこで何してる！', '不審者め、でていけ！', '110番するぞ！'], hm: '……ん？　誰かいるのか？' },
  mother: { n: 'お母さん', h: .93, skin: 0xe6b89c, hair: 0x2a1812, cloth: 0xb88a94, mat: 'fabric', gown: 1, long: 1, pitch: 1.3, lines: ['きゃあああ！　だれ！？', '110番するわよ！', '今すぐでていって！'], hm: '今、音がしなかった……？' },
  grandpa: { n: 'おじいちゃん', h: .91, skin: 0xcf9f80, hair: 0xb8b4ac, bald: 1, cloth: 0x6a6a5c, mat: 'fabric', pitch: .5, lines: ['こらーっ！　何者じゃ！', '不審者め、でていけ！', '警察を呼ぶぞ！'], hm: '……ネズミかのう？' },
  grandma: { n: 'おばあちゃん', h: .86, skin: 0xd8ac92, hair: 0xc8c4c0, cloth: 0x7a5a78, mat: 'fabric', gown: 1, pitch: 1.05, lines: ['ひゃあ！　泥棒だよ！', '110番！　110番しておくれ！', '不審者め、でていき！'], hm: 'おや、誰か起きてるのかい？' },
  brother: { n: 'お兄ちゃん', h: .95, skin: 0xdcaa88, hair: 0x2c1c12, cloth: 0x4a6a58, mat: 'fabric', pitch: 1, lines: ['うわっ！　だれだよお前！', 'お父さーん！　不審者がいる！', '110番するからな！'], hm: 'え……今の、なに？' }
};
function headGeo(sx = .079, sy = .118, sz = .1) {
  const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position, ga = (x, y, cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2) - (((y - cy) / h) ** 2));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = z > 0 ? 1 : 0, X = x, Y = y; let d = 0;
    if (f) { d += ga(X, Y, 0, -.08, .12, .16) * .3 + ga(X, Y, 0, .12, .09, .22) * .1; d -= (ga(X, Y, .4, .13, .19, .13) + ga(X, Y, -.4, .13, .19, .13)) * .15; d += ga(X, Y, 0, .32, .6, .1) * .05 + (ga(X, Y, .45, -.15, .2, .18) + ga(X, Y, -.45, -.15, .2, .18)) * .05; d += ga(X, Y, 0, -.42, .2, .035) * .09 + ga(X, Y, 0, -.52, .17, .035) * .09 - ga(X, Y, 0, -.47, .24, .02) * .05 + ga(X, Y, 0, -.8, .28, .14) * .14; }
    if (y < 0) { x *= 1 + y * .34; z *= f ? 1 + y * .08 : 1 + y * .3; } else x *= 1 + y * .08; p.setXYZ(i, x * sx, y * sy, (z + d) * sz);
  }
  g.computeVertexNormals(); return g;
}
function headInto(B, r, o = {}) {
  const base = new THREE.Color(r.skin).multiplyScalar(.74), lip = new THREE.Color(0x9a4a42), dark = new THREE.Color(r.skin).multiplyScalar(.5), k = o.k || 1, inv = B.M.clone().invert(), q = new THREE.Vector3();
  B.push(0, 0, 0); B.geo('skin', headGeo(.079 * k, .118 * k, .1 * k), 0, 0, 0, { t: (v, n, c) => { q.copy(v).applyMatrix4(inv); const x = q.x / .079 / k, y = q.y / .118 / k; c.copy(base); if (q.z > .03 * k) { const l = Math.exp(-((x / .24) ** 2) - (((y + .47) / .07) ** 2)); c.lerp(lip, l * .8); const e = Math.exp(-(((Math.abs(x) - .4) / .24) ** 2) - (((y - .08) / .17) ** 2)); c.lerp(dark, e * .55); const b = Math.exp(-(((Math.abs(x) - .5) / .2) ** 2) - (((y + .16) / .16) ** 2)); c.lerp(lip, b * .14); } } });
  for (const s of [-1, 1]) {
    B.sph('skin', .012 * k, .026 * k, .018 * k, s * .079 * k, 0, 0, { t: dim(r.skin) });
    if (o.closed) { B.sph('skin', .017 * k, .012 * k, .012 * k, s * .031 * k, .012 * k, .078 * k, { t: dim(r.skin) }); B.box('hair', .03 * k, .0025, .004, s * .031 * k, .004 * k, .09 * k, { t: 0x20140e, r: 0 }); }
    else { B.sph('gloss', .0135 * k, .0125 * k, .0125 * k, s * .031 * k, .014 * k, .077 * k, { t: 0xe8e4dc }); B.sph('gloss', .0062, .0062, .004, s * .031 * k, .013 * k, .0885 * k, { t: 0x1a100a, n: 10, m: 8 }); }
    if (r.bald !== undefined || r.n) B.box('hair', .034 * k, .008 * k, .01 * k, s * .032 * k, .031 * k, .089 * k, { t: r.hair, rz: o.closed ? -s * .1 : s * .32, r: .003 });
  }
  const hg = new THREE.SphereGeometry(1, 40, 28), p = hg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const jag = Math.sin(Math.atan2(x, z) * 34) * .018 + Math.sin(Math.atan2(x, z) * 13 + 1) * .03; const face = z > .1 && y < .5 + jag * 3 - Math.abs(x) * .55 || y < -.35, bald = r.bald && y > .25; const m = face || bald ? .8 : 1.09 + jag + y * .03; p.setXYZ(i, x * .079 * k * m, (y * .118 * m + .004) * k, (z * .1 * m - .003) * k); } hg.computeVertexNormals(); B.geo('hair', hg, 0, 0, 0, { t: r.hair });
  if (r.long) for (let i = 0; i < 13; i++) { const a = Math.PI * (.95 * i / 12 + 1.02), x = Math.cos(a) * .078, z = Math.sin(a) * .09; B.cap('hair', .024, .24, x * 1.02, -.09, z * .95, { t: r.hair, rz: x * .8, rx: -z * .7 }); }
  B.pop();
}
class Person {
  constructor(role, light) {
    const r = this.role = ROLES[role], g = this.g = new THREE.Group(), B = new Builder(), t = new THREE.Color(r.cloth).multiplyScalar(.62).getHex(), m = r.mat; this.id = role; this.phase = Math.random() * 6; const body = this.body = new THREE.Group(); g.add(body);
    if (r.gown) { B.lathe(m, [[.2, .32], [.235, .34], [.2, .7], [.165, .95], [.15, 1.06], [.17, 1.22], [.16, 1.35], [.09, 1.425], [.05, 1.46]].map(p => [p[0], p[1]]), 0, 0, 0, { t, sc: new THREE.Vector3(1, 1, .78), ux: 5, uy: 4 }); }
    else { B.lathe(m, [[.12, .8], [.175, .82], [.172, .98], [.16, 1.08], [.185, 1.28], [.175, 1.38], [.09, 1.45], [.05, 1.47]], 0, 0, 0, { t, sc: new THREE.Vector3(1.06, 1, .68), ux: 5, uy: 3 }); for (let i = 0; i < 4; i++) B.sph('gloss', .009, .009, .005, 0, .95 + i * .11, .128, { t: 0xe8e4dc, n: 8, m: 6 }); for (const s of [-1, 1]) B.box(m, .09, .02, .07, s * .05, 1.42, .08, { t, rx: .6, rz: s * .4 }); }
    B.cyl('skin', .046, .052, .12, 0, 1.42, -.005, { t: dim(r.skin) }); B.b.build(body);
    const head = this.head = new THREE.Group(); head.position.set(0, 1.6, .012); headInto(B, r); B.b.build(head); body.add(head);
    this.mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), MAT.void.clone()); this.mouth.material.vertexColors = false; this.mouth.material.color.set(0x1a0505); this.mouth.position.set(0, -.058, .094); this.mouth.scale.set(.001, .001, .001); head.add(this.mouth);
    if (role === 'grandpa' || role === 'grandma') { const b = new Builder(); for (const s of [-1, 1]) b.geo('iron', new THREE.TorusGeometry(.019, .002, 6, 20), s * .031, .01, .101); b.box('iron', .02, .003, .003, 0, .012, .103, { r: 0 }); b.b.build(head); }
    this.arms = []; this.legs = [];
    for (const s of [-1, 1]) {
      const A = new THREE.Group(); A.position.set(s * .168, 1.335, 0); B.lathe(m, [[.046, -.31], [.05, -.26], [.056, -.12], [.062, -.02], [.05, .035], [.02, .058], [.001, .06]], 0, 0, 0, { t, ux: 2, uy: 2 }); B.b.build(A); const E = new THREE.Group(); E.position.set(0, -.28, 0); B.lathe(m, [[.001, -.235], [.052, -.24], [.05, -.2], [.046, -.06], [.047, .02], [.02, .05], [.001, .055]], 0, 0, 0, { t, ux: 2, uy: 2 }); B.sph('skin', .036, .05, .026, 0, -.27, .005, { t: dim(r.skin) }); for (let i = 0; i < 4; i++) B.cap('skin', .009, .045, -.024 + i * .016, -.32, .008, { t: dim(r.skin) }); B.b.build(E); A.add(E); body.add(A); this.arms.push([A, E]); A.rotation.z = s * .1;
      const L = new THREE.Group(); L.position.set(s * .088, .86, 0); if (r.gown) B.cap('skin', .045, .5, 0, -.5, 0, { t: dim(r.skin) }); else { B.cap(m, .078, .3, 0, -.18, 0, { t }); B.cap(m, .064, .32, 0, -.55, 0, { t }); } B.sph('fabric', .05, .042, .12, 0, -.82, .05, { t: 0x5a4a44 }); B.b.build(L); body.add(L); this.legs.push(L);
    }
    g.scale.setScalar(r.h); this.light = null;
    if (light) {
      const E = this.arms[1][1]; if (light === 'torch') { B.cyl('iron', .02, .017, .14, 0, -.3, .06, { c: 1, rx: Math.PI / 2 }); B.cyl('iron', .032, .022, .05, 0, -.3, .14, { c: 1, rx: Math.PI / 2 }); B.cyl('glow', .027, .027, .01, 0, -.3, .167, { c: 1, rx: Math.PI / 2 }); } else { B.cyl('gold', .05, .03, .012, 0, -.33, .06); B.cyl('paint', .013, .014, .1, 0, -.32, .06, { t: 0xf4ecd8 }); B.sph('glow', .008, .024, .008, 0, -.2, .06, { n: 8, m: 8 }); }
      B.b.build(E); const L = this.light = new THREE.SpotLight(light === 'torch' ? 0xfff0cc : 0xff9a48, 0, light === 'torch' ? 13 : 7, light === 'torch' ? .5 : 1.1, .7, 1.7); this.pow = light === 'torch' ? 46 : 12; L.castShadow = true; L.shadow.mapSize.set(512, 512); L.shadow.camera.near = .25; L.shadow.bias = -.002; L.position.set(.2, 1.22, .42); L.target.position.set(.05, light === 'torch' ? .55 : .9, 3.4); g.add(L, L.target);
      const gs = this.gs = glowSprite(light === 'torch' ? 0xfff0cc : 0xff8a38, light === 'torch' ? .45 : .8, .8); gs.position.set(.2, 1.12, .42); g.add(gs);
      if (light === 'torch') { const cg = new THREE.ConeGeometry(1.25, 3.4, 24, 1, true); cg.translate(0, -1.7, 0); cg.rotateX(-Math.PI / 2); const c = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float z;void main(){z=position.z/3.4;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float z;void main(){float a=pow(1.-clamp(z,0.,1.),2.)*.06;gl_FragColor=vec4(1.,.93,.75,a);}' })); c.position.copy(gs.position); c.rotation.x = .13; g.add(c); this.cone = c; }
    }
  }
  pose(dt, speed, anger = 0) {
    this.phase += dt * speed * 4.4; const a = Math.min(1, speed) * .5, s = Math.sin(this.phase); this.legs[0].rotation.x = s * a; this.legs[1].rotation.x = -s * a; this.body.position.y = Math.abs(Math.cos(this.phase)) * .025 * Math.min(1, speed);
    const [l, r] = this.arms, k = 1 - Math.exp(-dt * 9), to = (o, v) => { o.rotation.x += (v - o.rotation.x) * k; };
    to(l[0], anger ? -1.45 + Math.sin(performance.now() / 70) * .06 : -s * a * .8); to(l[1], anger ? -.1 : -.2); to(r[0], this.light ? -.55 : anger ? -.6 : s * a * .8); to(r[1], this.light ? -.85 : anger ? -1.6 : -.2);
    const mo = anger ? .55 + .45 * Math.abs(Math.sin(performance.now() / 85)) : 0; this.mouth.scale.set(.021 * Math.min(1, mo * 2) + .0001, .023 * mo + .0001, .012 * Math.min(1, mo * 2) + .0001);
  }
}
function sleepingChild(rng) {
  const g = new THREE.Group(), B = new Builder(), girl = rng.chance(.5), r = { n: 'c', skin: 0xeec0a4, hair: girl ? 0x4a2a18 : 0x1c1410 }; B.push(0, .05, 0, 0, -1.25, 0); headInto(B, r, { closed: 1, k: .9 }); B.pop(); B.b.build(g); return g;
}

/* ---------- 幽霊の絵 ---------- */
const GHOSTS = {
  gaze: { n: '白い女', rumor: '白い女が出る。目が合ったら、すぐ目をそらすこと。', hint: '見つめるな！　目をそらせ！', over: '白い女と、目が合いつづけた。' },
  creep: { n: '黒い影', rumor: '黒い影が出る。背を向けると近づくので、消えるまで見つめること。', hint: '目を離すな！　消えるまで見つめろ！', over: '目を離したすきに、影がそばにいた。' },
  still: { n: '赤い目の子', rumor: '赤い目の子が出る。見えたら、消えるまで一歩も動かないこと。', hint: '動くな！　消えるまで止まれ！', over: '動く足音を、あの子に聞かれた。' },
  // まれに、どの家にも出る強い霊。背後に立ち、振り向いて目が合った瞬間に終わる
  bride: { n: '笑う花嫁', rare: 1, rumor: '', over: '振り向いて、笑う花嫁と目が合った。' }
};
function paintFace(g, cx, cy, s, type, rage = 0) {
  const rng = makeRng(404), el = (x, y, rx, ry, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(cx + x * s, cy + y * s, rx * s, ry * s, rot, 0, TAU); g.fill(); };
  const rad = (x, y, r0, r1, a, b) => { const q = g.createRadialGradient(cx + x * s, cy + y * s, r0 * s, cx + x * s, cy + y * s, r1 * s); a.forEach((c, i) => q.addColorStop(b[i], c)); return q; };
  const dark = type === 'creep'; g.save(); g.beginPath(); g.ellipse(cx, cy, .56 * s, .8 * s, 0, 0, TAU); g.clip();
  g.fillStyle = rad(-.08, -.15, .1, 1.0, dark ? ['#b9bcb8', '#7b7f7e', '#1a1c1e'] : ['#d6d4c8', '#98a09c', '#2c3438'], [0, .55, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s);
  for (let i = 0; i < 520; i++) { const v = rng.r(); g.fillStyle = `rgba(${v > .5 ? '30,40,46' : '200,205,196'},${rng.f(.02, .08)})`; g.beginPath(); g.ellipse(cx + rng.f(-.6, .6) * s, cy + rng.f(-.8, .8) * s, rng.f(.005, .07) * s, rng.f(.005, .05) * s, rng.f(0, 3), 0, TAU); g.fill(); }
  // 頬のこけ
  for (const q of [-1, 1]) { g.fillStyle = rad(q * .36, .22, 0, .3, ['rgba(20,24,30,.6)', 'rgba(20,24,30,0)'], [0, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s); g.fillStyle = rad(q * .24, -.14, .06, .36, ['rgba(4,2,4,1)', 'rgba(24,10,16,.8)', 'rgba(30,20,26,0)'], [0, .5, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s); }
  // 血管
  g.lineCap = 'round'; for (let i = 0; i < 46; i++) { let x = rng.pick([-1, 1]) * rng.f(.1, .5), y = rng.f(-.7, .6); g.strokeStyle = `rgba(${rng.chance(.5) ? '60,16,30' : '30,50,66'},${rng.f(.12, .34)})`; g.lineWidth = s * rng.f(.002, .007); g.beginPath(); g.moveTo(cx + x * s, cy + y * s); let a = rng.f(0, TAU); for (let k = 0; k < 7; k++) { a += rng.f(-.7, .7); x += Math.cos(a) * .04; y += Math.sin(a) * .04; g.lineTo(cx + x * s, cy + y * s); } g.stroke(); }
  for (const q of [-1, 1]) {
    el(q * .24, -.13, .15, .12 + rage * .03, '#050203', q * .15);
    if (type === 'gaze') { el(q * .235, -.13, .1, .083, rad(q * .235, -.13, 0, .1, ['#f0ece0', '#c9b8ac', '#5a2020'], [0, .7, 1])); for (let i = 0; i < 16; i++) { const a = rng.f(0, TAU); g.strokeStyle = 'rgba(150,16,16,.55)'; g.lineWidth = s * .004; g.beginPath(); g.moveTo(cx + (q * .235 + Math.cos(a) * .1) * s, cy + (-.13 + Math.sin(a) * .08) * s); g.lineTo(cx + (q * .235 + Math.cos(a + .2) * .04) * s, cy + (-.13 + Math.sin(a + .2) * .035) * s); g.stroke(); } el(q * .225, -.125, .022, .022, '#000'); }
    else if (type === 'still') { el(q * .24, -.13, .07, .07, rad(q * .24, -.13, 0, .07, ['#fff0d0', '#ff2a10', '#5a0400'], [0, .25, 1])); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(q * .24, -.13, 0, .28, ['rgba(255,40,10,.6)', 'rgba(255,20,0,0)'], [0, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s); g.globalCompositeOperation = 'source-over'; }
    else if (type === 'bride') { el(q * .24, -.13, .125, .115, rad(q * .24, -.13, 0, .125, ['#fffdf4', '#e9dfd0', '#7a1414'], [0, .72, 1])); el(q * .235, -.125, .034, .034, '#8c0a0a'); el(q * .235, -.125, .017, .017, '#000'); }
    else el(q * .24, -.13, .016, .016, '#f4f4ee');
    // 目から垂れる黒い筋
    for (let k = 0; k < 5; k++) { const x = q * .24 + rng.f(-.09, .09), l = rng.f(.12, .55); const lg = g.createLinearGradient(0, cy - .05 * s, 0, cy + l * s); lg.addColorStop(0, type === 'still' ? 'rgba(70,0,0,.9)' : 'rgba(10,2,6,.9)'); lg.addColorStop(1, 'rgba(10,0,4,0)'); g.strokeStyle = lg; g.lineWidth = s * rng.f(.006, .02); g.beginPath(); g.moveTo(cx + x * s, cy - .06 * s); g.quadraticCurveTo(cx + (x + rng.f(-.02, .02)) * s, cy + l * .5 * s, cx + (x + rng.f(-.03, .03)) * s, cy + l * s); g.stroke(); }
  }
  if (type === 'bride') { smile(g, cx, cy, s, rage, rng); g.restore(); return; }
  g.fillStyle = rad(0, .12, 0, .13, ['rgba(20,16,20,.55)', 'rgba(20,16,20,0)'], [0, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s); for (const q of [-1, 1]) el(q * .035, .135, .018, .028, '#0a0506');
  // 口
  const mh = .13 + rage * .2, my = .42 + rage * .05, mw = .15 + (dark ? .05 : 0); g.fillStyle = rad(0, my, .05, .38, ['rgba(20,4,8,.9)', 'rgba(20,8,12,0)'], [0, 1]); g.fillRect(cx - s, cy - s, 2 * s, 2 * s); el(0, my, mw, mh, '#060102'); el(.02, my + mh * .35, mw * 1.12, mh * .72, '#060102', .12); el(-.03, my - mh * .3, mw * .8, mh * .8, '#060102', -.1);
  g.save(); g.beginPath(); g.ellipse(cx, cy + my * s, mw * s, mh * s, 0, 0, TAU); g.clip(); for (let i = 0; i < 13; i++) { const x = (i / 12 - .5) * mw * 1.9, e = Math.sqrt(Math.max(0, 1 - (x / mw) ** 2)) * mh; for (const q of [-1, 1]) { if (rng.chance(.16)) continue; const l = rng.f(.03, .055); g.fillStyle = `rgb(${rng.i(84, 128)},${rng.i(72, 100)},${rng.i(48, 66)})`; g.beginPath(); g.moveTo(cx + (x - .016) * s, cy + (my + q * e) * s); g.lineTo(cx + (x + .016) * s, cy + (my + q * e) * s); g.lineTo(cx + (x + .011) * s, cy + (my + q * (e - l)) * s); g.lineTo(cx + (x - .012) * s, cy + (my + q * (e - l * rng.f(.7, 1))) * s); g.fill(); } } g.restore(); g.restore();
}
// 耳まで裂けた笑い
function smile(g, cx, cy, s, rage, rng) {
  const P = (x, y) => [cx + x * s, cy + y * s], up = .5 + rage * .02, lo = .86 + rage * .22, Q = (t, m) => [(1 - t) ** 2 * -.47 + t * t * .47, (1 - t) ** 2 * .12 + 2 * t * (1 - t) * m + t * t * .12];
  const path = () => { g.beginPath(); g.moveTo(...P(-.47, .12)); g.quadraticCurveTo(...P(0, up), ...P(.47, .12)); g.quadraticCurveTo(...P(0, lo), ...P(-.47, .12)); };
  path(); g.strokeStyle = 'rgba(110,6,10,.85)'; g.lineWidth = s * .05; g.stroke(); g.fillStyle = '#120103'; g.fill(); g.save(); path(); g.clip();
  for (let i = 1; i < 26; i++) { const t = i / 26, h = Math.sin(t * Math.PI); for (const [m, q] of [[up, 1], [lo, -1]]) { const [x, y] = Q(t, m), l = (.05 + .075 * h) * rng.f(.8, 1.1), w = .017; g.fillStyle = `rgb(${rng.i(172, 214)},${rng.i(158, 188)},${rng.i(126, 150)})`; g.beginPath(); g.moveTo(...P(x - w, y - q * .02)); g.lineTo(...P(x + w, y - q * .02)); g.lineTo(...P(x + w * .25, y + q * l)); g.lineTo(...P(x - w * .3, y + q * l * .95)); g.fill(); } }
  g.restore(); for (let i = 0; i < 34; i++) { const [x, y] = Q(rng.f(.03, .97), lo), l = rng.f(.05, .4); g.strokeStyle = `rgba(96,4,8,${rng.f(.35, .85)})`; g.lineWidth = s * rng.f(.005, .018); g.beginPath(); g.moveTo(...P(x, y - .01)); g.lineTo(...P(x + rng.f(-.015, .015), y + l)); g.stroke(); }
}
function paintHair(g, cx, cy, s, n, len, seed, col = '6,6,9') {
  const rng = makeRng(seed); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = rng.f(-1, 1), side = Math.sign(a), sx = a * .52, edge = Math.abs(a) > .5 || rng.chance(len > 1 ? .07 : .05); if (!edge) continue; g.strokeStyle = `rgba(${col},${rng.f(.5, .98)})`; g.lineWidth = s * rng.f(.006, .03); g.beginPath(); g.moveTo(cx + a * .16 * s, cy - .86 * s); g.bezierCurveTo(cx + sx * 1.15 * s, cy - .82 * s, cx + (sx * 1.3 + side * .08) * s, cy - .1 * s, cx + (sx * 1.12 + rng.f(-.09, .09)) * s, cy + len * rng.f(.75, 1.05) * s); g.stroke(); }
}
function ghostTexture(type) {
  const c = canvasOf(512, 1024), g = c.getContext('2d'), rng = makeRng(88), cx = 256, small = type === 'still', top = small ? 470 : 130, s = small ? 92 : 78;
  const body = type === 'creep' ? ['#0c0d10', '#050506'] : type === 'still' ? ['#7c7468', '#2a2422'] : type === 'bride' ? ['#8a1218', '#2c0407'] : ['#bfc4c2', '#5a666c'];
  const lg = g.createLinearGradient(0, top, 0, 1010); lg.addColorStop(0, body[0]); lg.addColorStop(.7, body[1]); lg.addColorStop(1, 'rgba(20,26,30,0)'); g.fillStyle = lg; const sh = small ? 62 : 92, hem = small ? 105 : 150, y0 = top + s * .72;
  g.beginPath(); g.moveTo(cx - 24, y0); g.quadraticCurveTo(cx - sh, y0 + 14, cx - sh, y0 + 60); g.quadraticCurveTo(cx - sh * .7, y0 + 260, cx - hem, 1000); for (let x = -hem; x <= hem; x += 12) g.lineTo(cx + x, 985 + rng.f(-40, 30)); g.quadraticCurveTo(cx + sh * .7, y0 + 260, cx + sh, y0 + 60); g.quadraticCurveTo(cx + sh, y0 + 14, cx + 24, y0); g.fill();
  g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { const x = rng.f(-hem, hem); g.strokeStyle = `rgba(${rng.chance(.5) ? '0,0,0' : '210,220,220'},${rng.f(.03, type === 'creep' ? .06 : .2)})`; g.lineWidth = rng.f(2, 13); g.beginPath(); g.moveTo(cx + x * .45, y0); g.quadraticCurveTo(cx + x * .5, y0 + 200, cx + x * 1.05, 1010); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${type === 'creep' ? '0,0,0' : '58,22,18'},${rng.f(.08, .3)})`; g.beginPath(); g.ellipse(cx + rng.f(-90, 90), rng.f(y0 + 60, 960), rng.f(5, 34), rng.f(8, 60), 0, 0, TAU); g.fill(); } g.restore();
  // 腕
  for (const q of [-1, 1]) { g.strokeStyle = type === 'creep' ? '#0a0a0d' : '#8b928f'; g.lineWidth = small ? 15 : 19; g.lineCap = 'round'; g.beginPath(); const ax = cx + q * (sh - 6), L = small ? 190 : type === 'creep' ? 470 : 330; g.moveTo(ax, y0 + 50); g.quadraticCurveTo(ax + q * 26, y0 + L * .55, ax + q * 10, y0 + L); g.stroke(); for (let f = 0; f < 4; f++) { g.lineWidth = 4; g.strokeStyle = type === 'creep' ? '#15151a' : '#7a827f'; g.beginPath(); g.moveTo(ax + q * 10 + (f - 1.5) * 5, y0 + L); g.lineTo(ax + q * 8 + (f - 1.5) * 8, y0 + L + (small ? 32 : 52)); g.stroke(); } }
  if (type !== 'creep') { g.fillStyle = '#050507'; g.beginPath(); g.ellipse(cx, top - 4, s * .66, s * .92, 0, 0, TAU); g.fill(); } paintFace(g, cx, top, s, type, type === 'gaze' ? .3 : .1); if (type !== 'creep') paintHair(g, cx, top, s, small ? 300 : 520, small ? .55 : 3.6, 12);
  const m = new THREE.MeshBasicMaterial({ map: texOf(c, true, false), transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, color: 0x8a9096 }); return m;
}
function jumpFace(type) { const c = canvasOf(900, 900), g = c.getContext('2d'); g.fillStyle = '#020203'; g.beginPath(); g.ellipse(450, 440, 330, 460, 0, 0, TAU); g.fill(); paintFace(g, 450, 450, 480, type, 1); if (type !== 'creep') paintHair(g, 450, 450, 500, 420, type === 'still' ? .8 : 1.2, 3); return c; }
