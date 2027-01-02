// 外観: 6種類の家、雪景色、ソリ
const STYLES = {
  brick: { names: ['赤レンガの洋館', '蔦町のレンガ邸', '煙るレンガ屋敷'], wall: ['w_damask', 'w_stripeW'], tint: [0xb9c8b4, 0xc9a9a0, 0xb7bccb], floor: 'floor', out: 'brick' },
  kominka: { names: ['山あいの古民家', '黒梁の古民家', '柿の木の旧家'], wall: ['w_juraku'], tint: [0xffffff, 0xf0e6d0], floor: 'floor', out: 'stucco' },
  log: { names: ['森のログハウス', '丸太の山荘', '熊見のロッジ'], wall: ['w_log'], tint: [0xffffff, 0xe8d0b8], floor: 'floor', out: 'siding' },
  modern: { names: ['丘の上の白い家', '硝子窓の新築', '白壁の角家'], wall: ['w_white'], tint: [0xffffff, 0xe6ecf0, 0xf4eadc], floor: 'floor', out: 'stucco' },
  victorian: { names: ['尖塔の屋敷', '青い板壁の館', '時計屋敷'], wall: ['w_damask', 'w_stripeW'], tint: [0xa8b8cc, 0xc4a8b8, 0xd0c090], floor: 'floor', out: 'siding' },
  cottage: { names: ['石積みのコテージ', '水車小屋の家', '谷の石の家'], wall: ['w_white', 'w_stripeW'], tint: [0xe8d8bc, 0xd8c8a8], floor: 'floor', out: 'stone' }
};

function gable(B, o) {
  // 棟はx方向。ax='z'なら90度回す
  let { w, d, y, h, ov = .45, mat = 'shingle', t = 0xffffff, wall, wt = 0xffffff, x = 0, z = 0, ax = 'x', snow = 1 } = o;
  B.push(x, y, z, ax === 'z' ? Math.PI / 2 : 0); if (ax === 'z') [w, d] = [d, w];
  const a = Math.atan2(h, d / 2), run = d / 2 + ov, L = run / Math.cos(a), W = w + ov * 1.6;
  if (wall) { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }), u = g.attributes.uv, k = MAT[wall].userData.s; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); B.geo(wall, g, 0, 0, 0, { t: wt }); }
  for (const s of [1, -1]) {
    const nx = Math.sin(a) * s, ny = Math.cos(a), cz = s * run / 2, cy = h - run / 2 * Math.tan(a);
    B.box(mat, W, .16, L, 0, cy + ny * .08, cz + nx * .08, { c: 1, rx: s * a, t, r: .02 });
    if (snow) { const sl = L * .95; const g = new THREE.BoxGeometry(W - .06, .2, sl, 24, 1, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), ed = Math.max(0, Math.abs(Z) / (sl / 2) - .85) / .15; if (p.getY(i) > 0) p.setY(i, .1 + Math.sin(X * 1.7 + Z) * .03 + Math.sin(X * 4.1 + s) * .015 - ed * .08); if (Z * s > sl / 2 - .3) p.setZ(i, Z + s * (Math.sin(X * 2.3) * .07 + Math.sin(X * 5.1) * .04)); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3, p.getZ(i) / 3); B.geo('snow', g, 0, cy + ny * .24, cz + nx * .24, { rx: s * a }); }
    // 破風板と軒のつらら
    for (const e of [-1, 1]) B.box('paint', .06, .24, L, e * (W / 2 + .02), cy + ny * .02, cz + nx * .02, { c: 1, rx: s * a, t: o.trim || 0xe8e4dc });
    const ez = s * run, ey = h - run * Math.tan(a); for (let i = 0; i < W * 3; i++) { const q = hash(i * 3.3 + s + w, y); if (q < .45) continue; const l = .1 + q * q * .38; B.cyl('gloss', .02, .001, l, -W / 2 + i / 3, ey - l, ez, { n: 5, t: 0xcfe2f6 }); }
  }
  B.cyl(mat, .1, .1, W, 0, h + .17, 0, { c: 1, rz: Math.PI / 2, t, n: 10 }); B.cyl('snow', .14, .14, W - .2, 0, h + .22, 0, { c: 1, rz: Math.PI / 2, n: 10 });
  B.pop();
}
function winEx(B, H, x, y, z, w, h, lit, o = {}) {
  const t = o.trim || 0xeee9df, ry = o.ry || 0; B.push(x, y, z, ry);
  B.box(lit ? 'winLit' : 'winDark', w, h, .05, 0, 0, .0, { r: 0, t: lit ? 0xffffff : 0x9fb4d0 });
  if (lit) { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) B.cyl('fabric', .035, .05, h * .98, s * (w / 2 - .05 - k * w * .055), 0, .04, { t: o.cur || 0x9a4a30, n: 8 }); }
  for (const s of [-1, 1]) { B.box('paint', .09, h + .18, .13, s * (w / 2 + .03), -.09, .05, { t }); B.box('paint', w + .2, .09, .14, 0, s > 0 ? h : -.08, .05, { t }); }
  const nx = o.nx || 2, ny = o.ny || 2; for (let i = 1; i < nx; i++) B.box('paint', .035, h, .05, -w / 2 + w * i / nx, 0, .045, { t }); for (let i = 1; i < ny; i++) B.box('paint', w, .035, .05, 0, h * i / ny - .017, .045, { t });
  B.box('paint', w + .34, .07, .24, 0, -.15, .1, { t }); B.box('snow', w + .3, .08, .2, 0, -.09, .12, { r: .035 });
  if (o.shut) for (const s of [-1, 1]) { B.box('paint', w * .42, h + .1, .05, s * (w * .73 + .06), -.05, .05, { t: o.shut }); for (let k = 0; k < 7; k++) B.box('paint', w * .32, .04, .05, s * (w * .73 + .06), h * (k + .5) / 7, .07, { t: o.shut, rx: .5 }); }
  if (lit) { const p = new THREE.Vector3(0, h / 2, .35).applyMatrix4(B.M); H.glows.push([p.x, p.y, p.z, Math.max(w, h) * 2.4, 0xff9a45, .34]); }
  B.pop();
}
function doorEx(B, H, x, z, o = {}) {
  B.push(x, o.y || 0, z); B.box('wood', 1.05, 2.15, .09, 0, 0, .02, { t: o.t || 0x7a2f22 }); for (const s of [-1, 1]) { B.box('paint', .13, 2.3, .16, s * .59, 0, .04, { t: o.trim || 0xeee9df }); for (const yy of [.2, 1.1]) B.box('wood', .36, .75, .05, s * .24, yy, .06, { t: o.t || 0x7a2f22, r: .02 }); }
  B.box('paint', 1.34, .15, .18, 0, 2.2, .05, { t: o.trim || 0xeee9df }); B.sph('gold', .04, .04, .04, .4, 1.05, .12);
  // リース
  const rng = makeRng(31); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, g = new THREE.PlaneGeometry(.2, .2); B.geo('fir0', g, Math.cos(a) * .22, 1.6 + Math.sin(a) * .22, .1 + rng.f(0, .05), { rz: a + rng.f(-1, 1) }); if (i % 5 === 0) B.sph('gloss', .025, .025, .025, Math.cos(a) * .22, 1.6 + Math.sin(a) * .22, .17, { t: 0xc01818, n: 8, m: 6 }); }
  B.box('wood', 1.7, .16, .8, 0, -.12, .4, { t: 0x9a8a7a }); B.box('snow', 1.6, .06, .5, .1, .03, .55, { r: .025 });
  const p = new THREE.Vector3(.95, 1.95, .2).applyMatrix4(B.M); B.box('iron', .13, .24, .13, .95, 1.8, .14); B.box('glow', .09, .15, .09, .95, 1.84, .15, { r: 0 }); H.glows.push([p.x, p.y, p.z + .1, 1.5, 0xffb060, .7]); H.lamp = [p.x, p.y, p.z + .5];
  B.pop();
}
function chimneyEx(B, H, x, z, y0, y1, w, mat = 'brick', t) {
  const th = .16; for (const s of [-1, 1]) { B.box(mat, w, y1 - y0, th, x, y0, z + s * (w / 2 - th / 2), { r: 0, t }); B.box(mat, th, y1 - y0, w - th * 2, x + s * (w / 2 - th / 2), y0, z, { r: 0, t }); B.box(mat, w + .16, .16, th + .09, x, y1 - .14, z + s * (w / 2 - .06), { t, r: .015 }); B.box(mat, th + .09, .16, w + .16, x + s * (w / 2 - .06), y1 - .14, z, { t, r: .015 });
    B.box('snow', w + .12, .1, th + .02, x, y1, z + s * (w / 2 - .05), { r: .045 }); B.box('snow', th + .02, .1, w + .12, x + s * (w / 2 - .05), y1, z, { r: .045 }); }
  B.box('void', w - .3, .02, w - .3, x, y1 - 1.25, z, { r: 0 }); H.chimney = [x, y1, z];
}
const bulbs = (B, H, x0, x1, y, z) => { const n = Math.round(Math.abs(x1 - x0) / .38); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), yy = y - Math.abs(Math.sin(i * .8)) * .1; B.sph('bulb' + i % 4, .035, .05, .035, x, yy, z, { n: 6, m: 5 }); if (i % 3 === 0) H.glows.push([x, yy, z + .05, .55, [0xff3b30, 0xffd23f, 0x3fa7ff, 0x54e07a][i % 4], .5]); } };

const HOUSES = {
  brick(B, H, rng) {
    const w = 8.4, d = 6.4, h = 5.6, tr = 0xf0ebe0; B.box('brick', w, h, d, 0, 0, 0, { r: .01 }); B.box('stone', w + .3, .7, d + .3, 0, -.1, 0); B.box('paint', w + .12, .16, d + .12, 0, 2.85, 0, { t: tr });
    gable(B, { w, d, y: h, h: 2.7, wall: 'brick', t: 0x8f8c96, trim: tr });
    for (const x of [-3, 3]) { winEx(B, H, x, .95, d / 2, 1.15, 1.6, rng.chance(.6), { trim: tr, shut: 0x1f3a2c, ny: 3 }); }
    for (const x of [-3, 0, 3]) winEx(B, H, x, 3.55, d / 2, 1.05, 1.5, rng.chance(.4), { trim: tr, shut: 0x1f3a2c, ny: 3 });
    for (const s of [-1, 1]) for (const y of [.95, 3.55]) for (const z of [-1.5, 1.5]) winEx(B, H, s * w / 2, y, z, 1, 1.5, rng.chance(.35), { ry: s * Math.PI / 2, trim: tr });
    for (const s of [-1, 1]) { gable(B, { w: 1.5, d: 1.9, y: h + 1.15, h: .8, ov: .18, wall: 'siding', x: s * 2.1, z: d / 2 - 1.35, ax: 'z', t: 0x8f8c96, trim: tr }); B.box('siding', 1.5, 1.3, 1.9, s * 2.1, h - .1, d / 2 - 1.35); winEx(B, H, s * 2.1, h + .3, d / 2 - .38, .7, .8, rng.chance(.6), { trim: tr }); }
    doorEx(B, H, 0, d / 2, { trim: tr }); for (const s of [-1, 1]) { B.cyl('paint', .11, .13, 2.5, s * 1.15, 0, d / 2 + 1.2, { t: tr }); B.box('paint', .34, .12, .34, s * 1.15, 2.42, d / 2 + 1.2, { t: tr }); }
    gable(B, { w: 2.8, d: 1.6, y: 2.52, h: .75, ov: .15, wall: 'siding', z: d / 2 + .7, ax: 'z', t: 0x8f8c96, trim: tr }); bulbs(B, H, -w / 2, w / 2, h - .12, d / 2 + .42); chimneyEx(B, H, 2.7, -.9, h, h + 4, 1.15);
  },
  kominka(B, H, rng) {
    const w = 10, d = 6.6, h = 3.1, tr = 0x3a2a20; B.box('stone', w + .4, .5, d + .4, 0, -.1, 0); B.box('stucco', w, h, d, 0, .2, 0, { t: 0xf4ead4 });
    for (let i = 0; i <= 8; i++) B.box('wood', .17, h, .12, -w / 2 + i * w / 8, .2, d / 2 + .02, { t: 0x4a3324 }); for (const y of [.35, 2.55, 3.1]) B.box('wood', w + .1, .16, .14, 0, y, d / 2 + .03, { t: 0x4a3324 }); for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) B.box('wood', .12, h, .16, s * (w / 2 + .02), .2, -d / 2 + i * d / 4, { t: 0x4a3324 });
    for (const x of [-3.75, -2.5, -1.25, 2.5, 3.75]) winEx(B, H, x, .85, d / 2 - .01, 1.02, 1.6, rng.chance(.6), { trim: tr, nx: 4, ny: 5, cur: 0xd8c8a0 });
    gable(B, { w, d, y: h + .2, h: 3.5, ov: 1.0, mat: 'kawara', wall: 'stucco', wt: 0xf4ead4, trim: tr });
    B.box('wood', 6, .14, 1.1, -2, .45, d / 2 + .7, { t: 0xa07850 }); for (let i = 0; i < 5; i++) B.box('stone', .22, .5, .22, -4.8 + i * 1.4, 0, d / 2 + 1.1); B.box('snow', 6, .09, .5, -2, .58, d / 2 + 1, { r: .04 });
    for (let i = 0; i < 9; i++) B.box('kawara', 1.15, .1, 1.3, -w / 2 + .6 + i * 1.1, 2.75, d / 2 + .75, { rx: .3 }); B.box('snow', w, .14, 1.05, 0, 2.86, d / 2 + .72, { rx: .3, r: .06 });
    doorEx(B, H, .65, d / 2 + .02, { y: .25, t: 0x6a4a34, trim: tr }); for (const s of [-1, 1]) { B.sph('winLit', .17, .24, .17, .65 + s * 1.05, 2.1, d / 2 + .4); H.glows.push([.65 + s * 1.05, 2.1, d / 2 + .6, 1.4, 0xff8a3a, .55]); }
    chimneyEx(B, H, -2.6, -.8, h + 1.4, h + 4.9, .95, 'soot');
  },
  log(B, H, rng) {
    const w = 8.2, d = 6.4, n = 11, R = .17; for (let i = 0; i < n; i++) { const y = .2 + i * R * 1.86 + R; for (const s of [-1, 1]) { B.cyl('wood', R, R, w + .9, 0, y, s * d / 2, { c: 1, rz: Math.PI / 2, t: [0xa87048, 0x9a6640, 0xb67c50][i % 3], n: 14 }); B.cyl('wood', R, R, d + .9, s * w / 2, y + R * .93, 0, { c: 1, rx: Math.PI / 2, t: [0xa87048, 0x9a6640, 0xb67c50][(i + 1) % 3], n: 14 }); } } const h = .2 + n * R * 1.86;
    B.box('wood', w, h, d, 0, 0, 0, { t: 0x5a3c28 }); B.box('stone', w + .7, .5, d + .7, 0, -.2, 0);
    gable(B, { w, d, y: h, h: 3.6, ov: .8, wall: 'wood', wt: 0xa87850, t: 0x9a7a68, ax: 'z', trim: 0x6a4630 });
    for (const x of [-2.6, 2.6]) winEx(B, H, x, 1.05, d / 2 + .14, 1.3, 1.25, rng.chance(.75), { trim: 0x6a4630, cur: 0xa03028 }); winEx(B, H, 0, h + .7, d / 2 + .06, 1.4, 1.2, true, { trim: 0x6a4630, cur: 0xa03028 });
    for (const s of [-1, 1]) winEx(B, H, s * (w / 2 + .14), 1.05, .5, 1.2, 1.2, rng.chance(.5), { ry: s * Math.PI / 2, trim: 0x6a4630 });
    B.box('wood', w, .18, 2, 0, .1, d / 2 + 1.1, { t: 0x9a7050 }); B.box('snow', w - 2, .07, .8, -.6, .28, d / 2 + 1.7, { r: .03 }); for (const x of [-4, -1.4, 1.4, 4]) B.cyl('wood', .1, .11, 2.6, x, .2, d / 2 + 2, { t: 0x9a6640 }); for (const s of [-1, 1]) { B.cyl('wood', .06, .06, 2.6, s * 2.7, 1.05, d / 2 + 2, { c: 1, rz: Math.PI / 2, t: 0x9a6640 }); B.cyl('wood', .06, .06, 2.6, s * 2.7, .65, d / 2 + 2, { c: 1, rz: Math.PI / 2, t: 0x9a6640 }); }
    B.box('shingle', w + .4, .12, 2.6, 0, 2.95, d / 2 + 1.25, { rx: .16, t: 0x9a7a68 }); B.box('snow', w + .3, .2, 2.4, 0, 3.05, d / 2 + 1.25, { rx: .16, r: .09 }); bulbs(B, H, -4.1, 4.1, 2.78, d / 2 + 2.56);
    doorEx(B, H, 0, d / 2 + .16, { y: .3, t: 0x7a4a2a, trim: 0x6a4630 }); chimneyEx(B, H, 2.6, -.4, 1, h + 4.5, 1.3, 'stone');
    for (let i = 0; i < 24; i++) B.cyl('wood', .11, .11, .6, w / 2 + .75 + (i % 6) * .2, .12 + (i / 6 | 0) * .2, 1.9, { rx: Math.PI / 2, t: 0xc0905c, c: 1, n: 9 });
  },
  modern(B, H, rng) {
    const tr = 0x26282c; B.box('stucco', 8.6, 3, 6.4, 0, 0, 0); B.box('stucco', 6, 2.8, 5.6, 1.6, 3, -.2, { t: 0xf8f8f6 }); B.box('wood', 2.5, 2.9, .12, -2.95, .05, 3.22, { t: 0xb07a4a }); for (let i = 0; i < 13; i++) B.box('wood', .1, 2.9, .08, -4.1 + i * .19, .05, 3.3, { t: 0x9a663c });
    for (const [x, y, z, w, d] of [[0, 3, 0, 9.1, 6.9], [1.6, 5.8, -.2, 6.5, 6.1]]) { B.box('stucco', w, .22, d, x, y, z, { t: 0x5a5e64 }); B.box('snow', w - .1, .24, d - .1, x, y + .2, z, { r: .1 }); }
    winEx(B, H, 1.7, .35, 3.21, 3.6, 2.2, true, { trim: tr, nx: 3, ny: 1, cur: 0xc8bca8 }); winEx(B, H, .2, 3.7, 2.62, 1.8, 1.5, rng.chance(.5), { trim: tr, nx: 2, ny: 1, cur: 0x8a96a8 }); winEx(B, H, 3.2, 3.7, 2.62, 1.6, 1.5, rng.chance(.6), { trim: tr, nx: 2, ny: 1, cur: 0x8a96a8 });
    for (const s of [-1, 1]) winEx(B, H, s * 4.31, 1, 0, 1.6, 1.4, rng.chance(.4), { ry: s * Math.PI / 2, trim: tr, ny: 1 });
    B.box('iron', 5.6, .06, .06, 1.7, 4.0, 3.3); for (let i = 0; i < 24; i++) B.box('iron', .025, .85, .025, -1.05 + i * .24, 3.2, 3.3, { r: 0 });
    B.box('stucco', 3, .16, 1.5, -2.7, 2.75, 3.8, { t: 0x5a5e64 }); B.box('snow', 2.9, .16, 1.4, -2.7, 2.9, 3.8, { r: .07 }); doorEx(B, H, -2.7, 3.34, { t: 0x3a3e44, trim: tr }); chimneyEx(B, H, 3.2, -1, 5.8, 8.2, 1.1, 'stucco', 0xe8e4dc);
  },
  victorian(B, H, rng) {
    const c = rng.pick([0x7f98b4, 0x8c7f9c, 0x8fa088]), tr = 0xf2eee6; B.box('siding', 7.4, 6, 6, .3, 0, 0, { t: c }); B.box('stone', 7.7, .7, 6.3, .3, -.1, 0); B.box('paint', 7.5, .2, 6.12, .3, 2.95, 0, { t: tr });
    gable(B, { w: 7.4, d: 6, x: .3, y: 6, h: 3.6, wall: 'siding', wt: c, t: 0x74707c, trim: tr }); B.box('siding', 2.8, 6, .9, 1.9, 0, 3.4, { t: c }); gable(B, { w: 2.8, d: 3.4, x: 1.9, z: 2.2, y: 6, h: 2.5, ov: .3, ax: 'z', wall: 'shingle', wt: 0xd8d0c4, t: 0x74707c, trim: tr });
    B.cyl('siding', 1.5, 1.5, 7.2, -3.3, 0, 2.6, { t: c, n: 8 }); B.cyl('paint', 1.62, 1.62, .22, -3.3, 7.05, 2.6, { t: tr, n: 8 }); B.cyl('paint', 1.56, 1.56, .2, -3.3, 2.95, 2.6, { t: tr, n: 8 }); B.cyl('shingle', .02, 1.95, 3.9, -3.3, 7.2, 2.6, { t: 0x74707c, n: 16 }); B.cyl('snow', .02, 1.55, 3.2, -3.3, 8, 2.6, { n: 16 }); B.cyl('iron', .015, .03, 1, -3.3, 11, 2.6);
    for (const y of [1, 3.9, 5.6]) for (const a of [0, -TAU / 8, TAU / 8]) winEx(B, H, -3.3 + Math.sin(a) * 1.39, y, 2.6 + Math.cos(a) * 1.39, .72, y > 5 ? .9 : 1.5, rng.chance(.45), { ry: a, trim: tr, nx: 1 });
    for (const y of [1, 3.8]) winEx(B, H, 1.9, y, 3.86, 1.5, 1.6, rng.chance(.6), { trim: tr }); winEx(B, H, 1.9, 6.6, 3.92, .6, .9, true, { trim: tr }); for (const y of [1, 3.8]) for (const z of [-1, 1.2]) winEx(B, H, 4.01, y, z, 1, 1.5, rng.chance(.4), { ry: Math.PI / 2, trim: tr });
    doorEx(B, H, -.8, 3.02, { t: 0x3a2038, trim: tr }); B.box('shingle', 3.4, .1, 1.7, -.7, 2.65, 3.8, { rx: .2, t: 0x74707c }); B.box('snow', 3.3, .16, 1.55, -.7, 2.75, 3.8, { rx: .2, r: .07 }); for (const x of [-1.6, .3]) { B.cyl('paint', .06, .08, 2.55, x, 0, 4.5, { t: tr }); for (const s of [-1, 1]) B.box('paint', .3, .05, .05, x + s * .12, 2.3, 4.5, { t: tr, rz: s * .8 }); }
    chimneyEx(B, H, 2.2, -1.1, 6.5, 11, 1, 'brick');
  },
  cottage(B, H, rng) {
    const w = 7.6, d = 6, h = 2.8, tr = 0x5a4230; B.box('stone', w, h, d, 0, 0, 0, { r: .04 }); gable(B, { w, d, y: h, h: 4, ov: .55, wall: 'stone', t: 0x9a8a78, trim: tr }); B.box('stone', 2.6, 3, 1.4, -1.6, 0, 3.3); gable(B, { w: 2.6, d: 3.2, x: -1.6, z: 2.4, y: 3, h: 2.4, ov: .3, ax: 'z', wall: 'stone', t: 0x9a8a78, trim: tr });
    winEx(B, H, 1.1, .95, d / 2, 1.2, 1.2, true, { trim: tr, nx: 3, ny: 3 }); winEx(B, H, 2.9, .95, d / 2, 1, 1.2, rng.chance(.5), { trim: tr, nx: 3, ny: 3 }); winEx(B, H, -1.6, 3.3, 4.02, .7, .85, rng.chance(.7), { trim: tr }); for (const s of [-1, 1]) { winEx(B, H, s * w / 2, 1, .3, 1.1, 1.2, rng.chance(.5), { ry: s * Math.PI / 2, trim: tr, nx: 3, ny: 3 }); winEx(B, H, s * w / 2, 3.5, 0, .9, 1, rng.chance(.5), { ry: s * Math.PI / 2, trim: tr }); }
    doorEx(B, H, -1.6, 4.02, { t: 0x2c5240, trim: tr }); bulbs(B, H, 0, 3.9, h - .18, d / 2 + .5); chimneyEx(B, H, 2.5, -.7, h, h + 5.2, 1.2, 'stone');
    B.cyl('wood', .42, .36, .8, 3.4, 0, d / 2 + .8, { t: 0x8a6040 }); B.sph('snow', .42, .14, .42, 3.4, .8, d / 2 + .8);
  }
};
function buildHouse(style, seed) {
  const g = new THREE.Group(), H = { glows: [], chimney: [0, 5, 0] }, B = new Builder(); HOUSES[style](B, H, makeRng(seed)); B.b.build(g);
  for (const [x, y, z, s, c, o] of H.glows) { const sp = glowSprite(c, s, o); sp.position.set(x, y, z); g.add(sp); }
  g.userData = H; return g;
}

/* ---------- ソリとトナカイとサンタ ---------- */
function santaFigure(B) {
  const R = 0xa81418, W = 0xf4f2ee; B.sph('fabric', .34, .38, .3, 0, .42, 0, { t: R }); B.cyl('leather', .345, .345, .08, 0, .34, 0, { t: 0x141212 }); B.box('gold', .1, .1, .03, 0, .33, .335); B.sph('carpet', .31, .06, .27, 0, .1, 0, { t: W });
  B.sph('skin', .15, .17, .15, 0, .9, .03, { t: 0xe0a888 }); B.sph('carpet', .15, .2, .11, 0, .78, .11, { t: W }); B.sph('skin', .03, .03, .03, 0, .91, .18, { t: 0xd88470 }); for (const s of [-1, 1]) { B.sph('black', .014, .018, .01, s * .055, .95, .165, { n: 8, m: 6 }); B.sph('carpet', .07, .03, .03, s * .05, .86, .17, { t: W, rz: -s * .3 }); B.cap('fabric', .085, .3, s * .33, .52, .18, { t: R, rx: 1.1 }); B.sph('leather', .075, .075, .09, s * .3, .42, .42, { t: 0x141212 }); }
  B.cyl('carpet', .165, .165, .07, 0, 1.0, 0, { t: W }); B.geo('fabric', new THREE.ConeGeometry(.155, .4, 14, 4).translate(0, .2, 0), 0, 1.05, 0, { t: R, rx: -.35 }); B.sph('carpet', .05, .05, .05, 0, 1.42, -.14, { t: W });
}
function buildSleigh() {
  const root = new THREE.Group(), B = new Builder(), legs = [];
  const sh = new THREE.Shape(); sh.moveTo(-.9, 0); sh.lineTo(.6, 0); sh.quadraticCurveTo(1.05, .05, 1.1, .75); sh.quadraticCurveTo(.8, .45, .35, .42); sh.quadraticCurveTo(-.2, .4, -.55, .75); sh.quadraticCurveTo(-.9, 1.05, -1.25, 1); sh.quadraticCurveTo(-1.1, .3, -.9, 0);
  B.push(0, .32, 0, -Math.PI / 2); for (const s of [-1, 1]) { B.geo('gloss', new THREE.ExtrudeGeometry(sh, { depth: .06, bevelSize: .02, bevelThickness: .02, curveSegments: 14 }), 0, 0, s * .52 - .03, { t: 0x7c0f14 }); B.tube('gold', [[-1.25, 1, s * .54], [-.9, 1.02, s * .54], [-.55, .77, s * .54], [-.1, .47, s * .54], [.35, .44, s * .54], [.8, .5, s * .54], [1.1, .77, s * .54]], .025); B.tube('gold', [[-1.2, -.24, s * .45], [0, -.27, s * .45], [1, -.24, s * .45], [1.45, 0, s * .45], [1.35, .3, s * .45], [1.15, .22, s * .45]], .03, { n: 30 }); for (const x of [-.7, .5]) B.cyl('gold', .02, .02, .28, x, -.26, s * .45, { n: 8 }); }
  B.box('gloss', 1.6, .06, 1.04, -.1, 0, 0, { t: 0x7c0f14 }); B.box('gloss', .06, .8, 1.02, -1.02, .1, 0, { t: 0x7c0f14, rz: .22 }); B.pop(); B.box('leather', .92, .16, .5, 0, .6, -.15, { t: 0x4a1a12, r: .06 });
  B.sph('fabric', .44, .5, .4, 0, .95, -.72, { t: 0x5a3c22 }); for (let i = 0; i < 6; i++) B.box('gloss', .22, .2, .22, -.3 + (i % 3) * .3, 1.28 + (i > 2 ? .12 : 0), -.72 + (i > 2 ? .16 : -.12), { t: [0x1f6a3a, 0xc8a040, 0x24508a, 0xb02428, 0xe8e0d0, 0x6a2a6a][i], ry: i * .7 });
  B.push(0, .72, -.05); santaFigure(B); B.pop(); B.b.build(root);
  for (let k = 0; k < 4; k++) {
    const x = (k & 1 ? 1 : -1) * .42, z = 2.6 + (k >> 1) * 1.65, F1 = 0x8a5c3a, D = new Builder(); D.push(x, 0, z);
    D.sph('leather', .2, .24, .48, 0, .98, 0, { t: F1 }); D.sph('leather', .19, .25, .22, 0, 1.0, .33, { t: 0xa87c54 }); D.cap('leather', .1, .4, 0, 1.3, .52, { t: 0xa87c54, rx: .55 }); D.sph('leather', .095, .1, .17, 0, 1.58, .72, { t: F1 }); D.sph('leather', .06, .06, .09, 0, 1.54, .87, { t: 0x5a3c28 }); D.sph(k === 3 ? 'bulb0' : 'black', .032, .03, .03, 0, 1.56, .955, { n: 10, m: 8 }); D.cyl('fabric', .225, .225, .06, 0, 1.0, .1, { c: 1, rx: Math.PI / 2, t: 0xa81418 }); D.sph('snow', .06, .08, .05, 0, 1.1, -.5);
    for (const s of [-1, 1]) { D.sph('leather', .03, .08, .02, s * .11, 1.65, .62, { t: F1, rz: -s * .9 }); D.sph('black', .012, .015, .012, s * .083, 1.61, .77, { n: 6, m: 5 }); D.tube('wood', [[s * .05, 1.66, .63], [s * .2, 1.85, .55], [s * .26, 2.08, .6], [s * .2, 2.25, .72]], .016, { t: 0xc8a880 }); D.tube('wood', [[s * .17, 1.82, .56], [s * .16, 1.95, .7], [s * .14, 2.04, .78]], .012, { t: 0xc8a880, n: 8 }); D.tube('wood', [[s * .25, 2.02, .59], [s * .36, 2.12, .54], [s * .4, 2.24, .56]], .011, { t: 0xc8a880, n: 8 }); D.tube('leather', [[s * .2, 1.05, .3], [s * .25, 1, -1], [s * .25, .95, k > 1 ? -3 : -1.6]], .012, { t: 0x2a1410, n: 8 }); }
    D.pop(); D.b.build(root);
    for (let j = 0; j < 4; j++) { const L = new THREE.Group(), E = new Builder(); E.cap('leather', .05, .34, 0, -.2, 0, { t: F1 }); E.cap('leather', .032, .36, 0, -.58, .02, { t: 0x5a3c28 }); E.cyl('black', .035, .045, .07, 0, -.86, .02, { n: 8 }); E.b.build(L); L.position.set(x + (j & 1 ? .1 : -.1), .88, z + (j > 1 ? .3 : -.32)); root.add(L); legs.push([L, j > 1 ? 0 : Math.PI, k * .7]); }
  }
  const gl = glowSprite(0xff3020, .7, .8); gl.position.set(.42, 1.56, 5.2); root.add(gl);
  root.userData.tick = (t) => { for (const [l, ph, o] of legs) l.rotation.x = Math.sin(t * 7 + ph + o) * .65; }; return root;
}

/* ---------- 外のシーン ---------- */
function skyDome() {
  return new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(vec3(.052,.078,.13),vec3(.006,.012,.034),smoothstep(0.,.55,y));vec3 q=floor(n*150.);float s=h(q);vec3 f=fract(n*150.)-.5;c+=step(.9965,s)*smoothstep(.42,.0,length(f))*vec3(.8,.88,1.)*smoothstep(.04,.3,y)*(.3+h(q+3.)*.9);gl_FragColor=vec4(c,1.);#include <colorspace_fragment>
  }`.replace(';#include', ';\n#include') }));
}
function moonSprite(size) {
  const c = canvasOf(512, 512), g = c.getContext('2d'); let r = g.createRadialGradient(256, 256, 90, 256, 256, 256); r.addColorStop(0, 'rgba(170,195,240,.5)'); r.addColorStop(.35, 'rgba(120,150,210,.14)'); r.addColorStop(1, 'rgba(100,130,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  const im = g.getImageData(0, 0, 512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const q = Math.hypot(x - 256, y - 256); if (q < 101) { const m = S(F.low, x + 40, y), h = S(F.mid, x, y), v = (.62 + sstep(.35, .62, m) * .3 + h * .16) * (1 - Math.pow(q / 101, 6) * .25), i = (y * 512 + x) * 4, a = clamp(101 - q); im.data[i] = lerp(im.data[i], 250 * v, a); im.data[i + 1] = lerp(im.data[i + 1], 246 * v, a); im.data[i + 2] = lerp(im.data[i + 2], 228 * v, a); im.data[i + 3] = lerp(im.data[i + 3], 255, a); } } g.putImageData(im, 0, 0);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texOf(c, true, false), transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); return s;
}
const groundY = (x, z) => { const near = smooth((Math.hypot(x * .55, z - 4) - 9) / 16); return (Math.sin(x * .21 + z * .13) * .5 + Math.sin(x * .09 - z * .17) * .8 + .5) * near + Math.sin(x * 1.3 + Math.sin(z)) * .025; };
class Exterior {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0x0b1424, 34, 125); s.add(skyDome()); this.camera = new THREE.PerspectiveCamera(42, 1, .1, 400);
    this.moon = moonSprite(62); this.moon.position.set(34, 58, -150); s.add(this.moon);
    s.add(new THREE.HemisphereLight(0x6f8fd0, 0x2a3448, .75)); const m = this.moonL = new THREE.DirectionalLight(0xa9c2ff, 1.75); m.position.set(-24, 30, 26); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); Object.assign(m.shadow.camera, { left: -32, right: 32, top: 24, bottom: -18, near: 1, far: 110 }); m.shadow.bias = -.0006; m.shadow.normalBias = .04; s.add(m);
    const g = new THREE.PlaneGeometry(190, 150, 190, 150); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20); const p = g.attributes.position, u = g.attributes.uv, col = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z)); u.setXY(i, x / 3, z / 3); col.push(1, 1, 1); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const gr = new THREE.Mesh(g, MAT.snow); gr.receiveShadow = true; s.add(gr);
    const rng = makeRng(newSeed()), B = new Builder(); for (let i = 0; i < 44; i++) { const back = i < 34, x = back ? rng.f(-52, 52) : rng.pick([-1, 1]) * rng.f(20, 27), z = back ? rng.f(-32, -9) : rng.f(-4, 5); firTree(B, rng, rng.f(4.5, 10), 1, x, z, groundY(x, z) - .15); }
    for (const x of [-7, 7]) firTree(B, rng, rng.f(3.2, 4.4), 1, x + rng.f(-.4, .4), rng.f(-3, 0));
    // 雪をのせた柵、街灯
    for (let x = -24; x <= 24; x += .42) { if (Math.abs(((x + 21) % 14) - 7) < 1.15) continue; const y = groundY(x, 9.4); B.box('wood', .11, .85, .05, x, y - .1, 9.4, { t: 0x8a7866, r: .012 }); B.box('snow', .13, .07, .09, x, y + .74, 9.4, { r: .03 }); B.box('wood', .44, .07, .04, x, y + .3, 9.36, { t: 0x7a6a5a, r: 0 }); }
    for (const x of [-7, 7]) { B.cyl('iron', .045, .08, 3.2, x, 0, 10.2, { n: 10 }); B.cyl('iron', .2, .12, .4, x, 3.2, 10.2, { n: 6 }); B.cyl('glow', .12, .08, .3, x, 3.25, 10.2, { n: 6 }); B.geo('iron', new THREE.ConeGeometry(.28, .2, 6), x, 3.7, 10.2); B.sph('snow', .22, .1, .22, x, 3.76, 10.2); const gl = glowSprite(0xffb870, 3.6, .75); gl.position.set(x, 3.4, 10.3); s.add(gl); const L = new THREE.PointLight(0xffa85c, 26, 15, 2); L.position.set(x, 3.3, 10.6); s.add(L); }
    B.b.build(s); this.snow = snowfall(1700, 60, 26, 46); this.snow.position.set(0, 0, 4); s.add(this.snow);
    this.porch = [0, 1, 2].map(() => { const L = new THREE.PointLight(0xffa050, 14, 9, 2); s.add(L); return L; });
    this.sleigh = buildSleigh(); s.add(this.sleigh); this.houses = []; this.t = 0; this.focus = -1; this.camP = new THREE.Vector3(0, 4, 28); this.camT = new THREE.Vector3(0, 3.6, 0);
    this.trail = []; for (let i = 0; i < 90; i++) { const q = glowSprite(i % 3 ? 0xffe0a0 : 0xbfd8ff, .35, 0); s.add(q); this.trail.push({ s: q, life: 0, v: new THREE.Vector3() }); } this.ti = 0;
  }
  setHouses(specs) {
    for (const h of this.houses) { this.scene.remove(h); disposeTree(h); } this.houses = specs.map((sp, i) => { const h = buildHouse(sp.style, sp.seed); h.position.x = (i - 1) * 14; h.rotation.y = (1 - i) * .16; h.updateMatrixWorld(true); this.scene.add(h); const l = h.userData.lamp; this.porch[i].position.copy(h.localToWorld(new THREE.Vector3(l[0], l[1], l[2] + .3))); return h; }); this.moonL.shadow.autoUpdate = false; this.moonL.shadow.needsUpdate = true;
  }
  selectTarget(aspect) {
    const f = this.focus, wide = aspect > 1.15; if (f < 0 && wide) { const D = Math.max(23, 43 / (2 * Math.tan(21 * Math.PI / 180) * aspect)); return [new THREE.Vector3(Math.sin(this.t * .12) * .9, 4.6, D), new THREE.Vector3(0, 3.1 + D * .02, 0)]; }
    const x = (Math.max(f, 0) - 1) * 14; if (f < 0) return [new THREE.Vector3(0, 4, 26 / Math.min(1, aspect * 1.5)), new THREE.Vector3(0, 3.4, 0)]; const d = 19 / Math.min(1, aspect * 1.05); return [new THREE.Vector3(x * .84 + Math.sin(this.t * .2) * .5, 3.6, Math.min(d, 34)), new THREE.Vector3(x, aspect < .9 ? 1.6 : 3.3, 0)];
  }
  tick(dt, mode, aspect) {
    this.t += dt; this.snow.userData.tick(dt, this.t); this.sleigh.userData.tick(this.t);
    for (const p of this.trail) if (p.life > 0) { p.life -= dt * .55; p.s.position.addScaledVector(p.v, dt); p.s.material.opacity = Math.max(0, p.life) * (.6 + Math.random() * .4); }
    if (mode === 'select') {
      const [P, T] = this.selectTarget(aspect), k = 1 - Math.exp(-dt * 2.6); this.camP.lerp(P, k); this.camT.lerp(T, k); this.camera.position.copy(this.camP); this.camera.lookAt(this.camT);
      const a = (this.t * .035) % 1; this.sleigh.position.set(lerp(-75, 85, a), 21 + Math.sin(a * 6) * 3, -34); this.sleigh.rotation.set(-Math.cos(a * 6) * .15, Math.PI / 2, 0, 'YXZ'); this.sleigh.visible = true;
    }
  }
  spark(n) { for (let i = 0; i < n; i++) { const p = this.trail[this.ti = (this.ti + 1) % this.trail.length]; p.life = 1; p.s.position.copy(this.sleigh.position).add(new THREE.Vector3(Math.random() - .5, Math.random() * .6, Math.random() - .5)); p.v.set(Math.random() - .5, -.6 - Math.random(), Math.random() - .5); } }
  chimneyWorld(i) { const h = this.houses[i], c = h.userData.chimney; return h.localToWorld(new THREE.Vector3(...c)); }
}
