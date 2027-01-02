// 共通の道具: 乱数、手続き型テクスチャ、マテリアル、形状ビルダー
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function makeRng(seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    r, f: (a, b) => a + (b - a) * r(), i: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: (a) => a[Math.floor(r() * a.length)], chance: (p) => r() < p,
    shuffle: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };
}
const newSeed = () => (Math.random() * 4294967296) >>> 0;

/* ---------- ノイズ (512pxで継ぎ目なし) ---------- */
const N = 512, MASK = 511;
function noiseField(seed, fx, fy, oct, gain = 0.5) {
  const rng = makeRng(seed), out = new Float32Array(N * N);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct && fx <= N && fy <= N; o++, fx *= 2, fy *= 2, amp *= gain) {
    const g = new Float32Array(fx * fy); for (let i = 0; i < g.length; i++) g[i] = rng.r();
    tot += amp;
    for (let y = 0; y < N; y++) {
      const v = y * fy / N, j = v | 0, a = v - j, ty = a * a * (3 - 2 * a), r0 = j * fx, r1 = ((j + 1) % fy) * fx;
      for (let x = 0; x < N; x++) {
        const u = x * fx / N, i = u | 0, b = u - i, tx = b * b * (3 - 2 * b), i1 = (i + 1) % fx;
        const p = g[r0 + i] + (g[r0 + i1] - g[r0 + i]) * tx, q = g[r1 + i] + (g[r1 + i1] - g[r1 + i]) * tx;
        out[y * N + x] += (p + (q - p) * ty) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
const F = {};
const S = (f, x, y) => f[((y & MASK) << 9) | (x & MASK)];
const hash = (a, b = 0) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
const sstep = (a, b, x) => smooth((x - a) / (b - a));

/* ---------- テクスチャ生成 ---------- */
let MAX_ANISO = 4;
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = MAX_ANISO; return t;
}
// fn(x, y, o): o = [r, g, b, 高さ, 粗さ]
function pixelTex(w, h, bump, fn) {
  const col = canvasOf(w, h), nor = canvasOf(w, h), rou = canvasOf(w / 2, h / 2);
  const ci = new ImageData(w, h), ni = new ImageData(w, h), ri = new ImageData(w / 2, h / 2);
  const H = new Float32Array(w * h), o = [0, 0, 0, 0, 0.8];
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) {
    fn(x, y, o); const i = k * 4;
    ci.data[i] = o[0]; ci.data[i + 1] = o[1]; ci.data[i + 2] = o[2]; ci.data[i + 3] = 255; H[k] = o[3];
    if (!(x & 1) && !(y & 1)) { const q = ((y >> 1) * (w >> 1) + (x >> 1)) * 4; ri.data[q] = ri.data[q + 1] = ri.data[q + 2] = o[4] * 255; ri.data[q + 3] = 255; }
  }
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) {
    const dx = (H[y * w + (x + 1) % w] - H[y * w + (x + w - 1) % w]) * bump, dy = (H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x]) * bump;
    const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = k * 4;
    ni.data[i] = (-dx * l * 0.5 + 0.5) * 255; ni.data[i + 1] = (dy * l * 0.5 + 0.5) * 255; ni.data[i + 2] = (l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
  }
  col.getContext('2d').putImageData(ci, 0, 0); nor.getContext('2d').putImageData(ni, 0, 0); rou.getContext('2d').putImageData(ri, 0, 0);
  return { map: texOf(col), normalMap: texOf(nor, false), roughnessMap: texOf(rou, false) };
}
const rgb = (o, r, g, b, h, ro) => { o[0] = r; o[1] = g; o[2] = b; o[3] = h; o[4] = ro; };

const MAT = {};
// s = テクスチャ1枚が覆う実寸(m)
function reg(name, s, maps, extra = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 0 }, maps || {}, extra));
  m.userData.s = s; m.name = name; MAT[name] = m; return m;
}

const brickAt = (x, y, cols, rows, W, o, base, mortar) => {
  const bh = W / rows, row = Math.floor(y / bh), bw = W / cols, xx = (x + (row & 1 ? bw / 2 : 0)) % W, col = Math.floor(xx / bw);
  const w1 = (S(F.mid, x, y) - 0.5) * 5, fx = xx - col * bw, fy = y - row * bh;
  const e = Math.min(fx, bw - fx, fy, bh - fy) + w1, k = sstep(2.5, 7, e), id = hash(col + 1, row + 3), n = S(F.hi, x, y), m = S(F.low, x, y);
  const l = (0.62 + id * 0.42) * (0.72 + n * 0.5) * (0.75 + m * 0.45);
  rgb(o, lerp(mortar[0] * (0.7 + n * .5), base[0] * l + id * 14, k), lerp(mortar[1] * (0.7 + n * .5), base[1] * l, k), lerp(mortar[2] * (0.7 + n * .5), base[2] * l, k), k * 0.75 + n * 0.3 * k + n * .1, 0.95 - k * 0.12);
};
const plankAt = (x, y, W, n, o, c, gap = 1.6) => {
  const bw = W / n, b = Math.floor(x / bw), fx = x - b * bw, id = hash(b, 7), joint = Math.floor(id * W), yy = (y + joint) % W, half = Math.floor(yy / (W / 2)), id2 = hash(b, half + 11);
  const fy = yy - half * W / 2, e = Math.min(fx, bw - fx, fy, W / 2 - fy), k = sstep(0, gap * 2, e);
  const g = S(F.grain, x + (id2 * 500 | 0), y + (id * 300 | 0)), f = S(F.fine, x * 1 + (id2 * 200 | 0), y), m = S(F.low, x, y);
  const ring = 0.5 + 0.5 * Math.sin((g * 16 + id2 * 6) * 3);
  const l = (0.62 + id2 * 0.38) * (0.66 + g * 0.36 + ring * 0.12 + f * 0.18) * (0.35 + 0.65 * k) * (.82 + m * .3);
  rgb(o, c[0] * l, c[1] * l, c[2] * l, k * 0.7 + f * 0.16 + ring * .05, 0.42 + f * 0.25 + (1 - k) * 0.3 + m * .12);
};

const TEX_JOBS = [
  ['ノイズ', () => {
    F.low = noiseField(1, 4, 4, 5); F.mid = noiseField(2, 16, 16, 4); F.hi = noiseField(3, 64, 64, 3, 0.7);
    F.grain = noiseField(4, 16, 2, 4); F.fine = noiseField(5, 128, 8, 3, 0.6); F.white = noiseField(6, 256, 256, 2);
  }],
  ['レンガ', () => reg('brick', 1.28, pixelTex(1024, 1024, 5, (x, y, o) => brickAt(x, y, 6, 16, 1024, o, [172, 84, 64], [128, 120, 112])))],
  ['煤けたレンガ', () => reg('soot', 1.0, pixelTex(512, 512, 5, (x, y, o) => { brickAt(x, y, 4, 8, 512, o, [104, 66, 54], [70, 64, 60]); }))],
  ['板壁', () => reg('siding', 1.6, pixelTex(512, 512, 5, (x, y, o) => {
    const p = (y % 64) / 64, n = S(F.fine, y * 1, x), m = S(F.low, x, y), l = (0.8 + n * .16 + m * .18) * (p < .06 ? .45 : 1);
    rgb(o, 226 * l, 224 * l, 218 * l, p * .9 + n * .12, .72 + n * .2);
  }))],
  ['漆喰', () => reg('stucco', 2, pixelTex(512, 512, 3, (x, y, o) => {
    const n = S(F.hi, x, y), m = S(F.low, x, y), l = .8 + n * .1 + m * .2; rgb(o, 232 * l, 228 * l, 218 * l, n * .6 + S(F.mid, x, y) * .5, .92);
  }))],
  ['石積み', () => {
    const rng = makeRng(9), pts = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) pts.push([(i + rng.f(.15, .85)) * 512 / 6, (j + rng.f(.2, .8)) * 512 / 7, rng.r()]);
    reg('stone', 1.8, pixelTex(512, 512, 7, (x, y, o) => {
      let a = 1e9, b = 1e9, id = 0; const wx = x + (S(F.mid, x, y) - .5) * 22, wy = y + (S(F.mid, x + 99, y + 50) - .5) * 22;
      for (const p of pts) { let dx = Math.abs(wx - p[0]), dy = Math.abs(wy - p[1]); if (dx > 256) dx = 512 - dx; if (dy > 256) dy = 512 - dy; const d = dx * dx + dy * dy * 1.7; if (d < a) { b = a; a = d; id = p[2]; } else if (d < b) b = d; }
      const e = Math.sqrt(b) - Math.sqrt(a), k = sstep(2, 13, e), n = S(F.hi, x, y), m = S(F.mid, x + 30, y), l = (.5 + id * .4) * (.65 + n * .4 + m * .3);
      rgb(o, lerp(66, 186 * l + id * 12, k), lerp(62, 178 * l, k), lerp(58, 166 * l - id * 10, k), k * .8 + m * .35 + n * .1, .92);
    }));
  }],
  ['屋根', () => {
    reg('shingle', 1.6, pixelTex(512, 512, 6, (x, y, o) => {
      const row = y >> 6, xx = (x + (row & 1 ? 32 : 0) + (hash(row) * 12 | 0)) & MASK, c = xx >> 6, fx = xx & 63, fy = y & 63, id = hash(c, row), n = S(F.hi, x, y);
      const e = Math.min(fx, 63 - fx), k = sstep(0, 3, e), l = (.6 + id * .5) * (.6 + n * .55) * (.4 + .6 * k) * (fy < 6 ? .4 + fy * .1 : 1);
      rgb(o, 118 * l, 114 * l, 118 * l, (fy / 64) * .8 * k + n * .2, .85);
    }));
    reg('kawara', 1.4, pixelTex(512, 512, 7, (x, y, o) => {
      const fx = (x & 63) / 64, row = y >> 6, fy = (y & 63) / 64, w = Math.sin(fx * Math.PI * 2) * .5 + .5, n = S(F.hi, x, y), id = hash(x >> 6, row), l = (.72 + id * .22) * (.7 + n * .3) * (.45 + w * .6) * (fy < .1 ? .45 : 1);
      rgb(o, 106 * l, 114 * l, 126 * l, w * 1.2 + fy * .5, .46 + n * .2);
    }));
  }],
  ['雪', () => reg('snow', 3, pixelTex(512, 512, 3.2, (x, y, o) => {
    const l = S(F.low, x, y), m = S(F.mid, x, y), w = S(F.white, x, y), v = .87 + l * .1 + m * .06 + (w > .82 ? .06 : 0); rgb(o, 236 * v, 243 * v, 255 * v, l * 2.2 + m * .7 + w * .16, w > .8 ? .3 : .75);
  }))],
  ['木材', () => {
    reg('wood', .9, pixelTex(512, 512, 2.4, (x, y, o) => {
      const g = S(F.grain, x, y), f = S(F.fine, x, y), r = .5 + .5 * Math.sin(g * 42), l = .55 + g * .3 + r * .14 + f * .22; rgb(o, 214 * l, 172 * l, 128 * l, f * .5 + r * .16, .38 + f * .3);
    }));
    reg('floor', 1.9, pixelTex(1024, 1024, 4, (x, y, o) => plankAt(x, y, 1024, 12, o, [176, 122, 78])), {});
  }],
  ['畳と布', () => {
    reg('tatami', .9, pixelTex(512, 512, 3, (x, y, o) => {
      const r = Math.abs(Math.sin(y * Math.PI / 5.12 * .5)), n = S(F.fine, x, y), q = S(F.fine, y, x), m = S(F.low, x, y), l = .66 + r * .18 + q * .22 + m * .12, edge = x < 16 ? 1 : 0;
      if (edge) rgb(o, 38 + n * 20, 48 + n * 18, 40 + n * 12, .8, .9); else rgb(o, 196 * l, 184 * l, 124 * l, r * .6 + q * .3, .82);
    }));
    reg('fabric', .28, pixelTex(256, 256, 3, (x, y, o) => {
      const a = Math.sin(x * TAU / 8), b = Math.sin(y * TAU / 8), w = ((x >> 3) + (y >> 3)) & 1 ? a : b, n = S(F.hi, x * 2, y * 2), l = .72 + Math.abs(w) * .2 + n * .14; rgb(o, 240 * l, 240 * l, 240 * l, Math.abs(w) * .6 + n * .3, .96);
    }));
    reg('stripe', .22, pixelTex(256, 256, 2, (x, y, o) => {
      const s = (x & 63) < 9 ? .5 : 1, n = S(F.hi, x * 2, y * 2), l = (.84 + n * .2) * s; rgb(o, 235 * l, 238 * l, 246 * l, n * .6, .95);
    }));
    reg('carpet', .8, pixelTex(256, 256, 4, (x, y, o) => { const n = S(F.white, x * 2, y * 2), m = S(F.mid, x * 2, y * 2), l = .55 + n * .4 + m * .15; rgb(o, 220 * l, 212 * l, 205 * l, n, 1); }));
  }],
  ['タイルと天井', () => {
    reg('tile', 1.2, pixelTex(512, 512, 5, (x, y, o) => {
      const fx = x & 127, fy = y & 127, e = Math.min(fx, 127 - fx, fy, 127 - fy), k = sstep(1, 4, e), n = S(F.low, x, y), d = S(F.mid, x, y), id = hash(x >> 7, y >> 7), l = .84 + id * .08 + n * .12 - (1 - k) * .45 - sstep(.6, .8, d) * .1;
      rgb(o, 214 * l, 222 * l, 220 * l, k, .16 + (1 - k) * .7 + n * .14);
    }));
    reg('ceil', 2.2, pixelTex(512, 512, 2, (x, y, o) => { const n = S(F.hi, x, y), m = S(F.low, x, y), st = sstep(.6, .75, m), l = .78 + n * .1 + m * .1; rgb(o, 212 * l - st * 12, 206 * l - st * 20, 194 * l - st * 34, n * .7, .96); }));
    reg('leather', .8, pixelTex(512, 512, 4, (x, y, o) => { const n = S(F.hi, x, y), m = S(F.mid, x, y), l = .6 + n * .25 + m * .25; rgb(o, 220 * l, 214 * l, 208 * l, n * .6 + m * .5, .36 + n * .3); }));
  }],
  ['壁紙', () => {
    // 高さ2.5mの壁全体を1枚に: 幅木、腰壁、上下の陰りも描き込む
    const W = 512, H = 1024, mk = (kind) => pixelTex(W, H, 4, (x, y, o) => {
      const v = 1 - y / H, n = S(F.hi, x, y), m = S(F.low, x, y), f = S(F.fine, x, y), ao = .5 + .5 * Math.min(sstep(0, .1, v), sstep(1.02, .86, v));
      const stain = 1 - sstep(.55, .85, S(F.low, x + 200, y >> 1)) * .22;
      if (kind === 'white') { const l = (.86 + n * .06 + m * .1) * ao; if (v < .035) return rgb(o, 200 * ao, 198 * ao, 192 * ao, 1, .5); return rgb(o, 226 * l, 224 * l, 218 * l, n * .3, .9); }
      if (kind === 'tile') { const fx = x & 63, fy = y % 51, e = Math.min(fx, 63 - fx, fy, 50 - fy), k = sstep(.5, 3, e), up = v > .72; const l = ao * (up ? .86 + n * .08 : .86 + m * .12 - (1 - k) * .4); return rgb(o, 206 * l, 218 * l, 216 * l, up ? n * .2 : k, up ? .9 : .18 + (1 - k) * .6); }
      if (kind === 'log') { const p = (y % 102) / 102, r = Math.sin(p * Math.PI), g = S(F.grain, y, x), l = (.3 + r * .6) * (.62 + g * .4 + S(F.fine, y, x) * .25) * ao; return rgb(o, 196 * l, 138 * l, 88 * l, r * 3.2 + g * .3, .7); }
      if (kind === 'juraku') {
        const post = x < 30 || x > 498, beam = v > .765 && v < .8 || v < .04;
        if (post || beam) { const l = (.45 + S(F.grain, x, y) * .4 + f * .2) * ao; return rgb(o, 122 * l, 84 * l, 58 * l, 1 + f * .1, .55); }
        const l = (.72 + n * .14 + m * .18) * ao * stain; return rgb(o, 190 * l, 172 * l, 132 * l, n * .3, .97);
      }
      const rail = v > .36 && v < .385, base = v < .055;
      if (v < .385) {
        const px = x % 128, py = (v - .055) / .305, e = Math.min(px, 127 - px) / 128, ey = Math.min(py, 1 - py), k = Math.min(sstep(.09, .115, e), sstep(.07, .1, ey)), g = S(F.grain, x, y), l = (.5 + g * .3 + f * .25) * ao * (rail || base ? 1.08 : .82 + k * .16);
        return rgb(o, 138 * l, 88 * l, 58 * l, rail || base ? 1.4 : k * .6 + f * .07, .4 + f * .2);
      }
      let t;
      if (kind === 'stripe') t = (x & 63) < 32 ? 1 : 0;
      else { const a = x / 128 * TAU, b = y / 170 * TAU, q = Math.cos(a) * Math.cos(b) + .45 * Math.cos(2 * a + Math.sin(b) * 1.6) * Math.cos(2 * b) + .3 * Math.cos(3 * a) * Math.sin(3 * b); t = sstep(.08, .2, Math.abs(q) - .1) * (1 - sstep(.75, .9, Math.abs(q))); }
      const l = (.7 + t * .16 + n * .05 + m * .16) * ao * stain; rgb(o, 206 * l, 190 * l, 160 * l, t * .07 + n * .06, .86 - t * .24);
    });
    for (const k of ['damask', 'stripeW', 'white', 'tileW', 'log', 'juraku']) reg('w_' + k, 1, mk(k === 'stripeW' ? 'stripe' : k === 'tileW' ? 'tile' : k));
  }],
  ['小物', () => {
    const P = (n, c, r, m = 0, x = {}) => reg(n, 1, null, Object.assign({ color: c, roughness: r, metalness: m }, x));
    P('paint', 0xffffff, .5); P('gloss', 0xffffff, .16); P('metal', 0xb9bcc0, .3, .9); P('iron', 0x2a2a2c, .55, .7); P('gold', 0xc79a48, .32, .9); P('black', 0x111114, .4);
    P('skin', 0xffffff, .58); P('void', 0x000000, 1); P('hair', 0xffffff, .5); P('leaf', 0x2f5a2c, .7);
    P('winLit', 0xffc57a, .5, 0, { emissive: 0xff9a3c, emissiveIntensity: 1.6 }); P('winDark', 0x0a1220, .08, .4);
    P('glow', 0xfff0d0, .5, 0, { emissive: 0xffd08a, emissiveIntensity: 3 });
    P('glass', 0x9fc0e8, .05, 0, { transparent: true, opacity: .16, depthWrite: false });
    P('ember', 0xff6a20, 1, 0, { emissive: 0xff4a08, emissiveIntensity: 1.3 });
    for (const [i, c] of [0xff3b30, 0xffd23f, 0x3fa7ff, 0x54e07a].entries()) P('bulb' + i, c, .3, 0, { emissive: c, emissiveIntensity: 2.2 });
    // モミの枝
    for (const snow of [0, 1]) {
      const c = canvasOf(256, 256), g = c.getContext('2d'), rng = makeRng(77 + snow); g.lineCap = 'round';
      const sprig = (x, y, a, len, d) => {
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.strokeStyle = '#3a2a1c'; g.lineWidth = d ? 2 : 4; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
        for (let t = 0; t < 1; t += d ? .035 : .02) for (const s of [-1, 1]) {
          const px = lerp(x, ex, t), py = lerp(y, ey, t), na = a + s * rng.f(.6, 1.1), nl = rng.f(9, 17) * (1.1 - t * .5), w = snow && rng.chance(.42);
          g.strokeStyle = w ? `rgb(${220 + rng.i(0, 35)},${232 + rng.i(0, 20)},250)` : `rgb(${rng.i(18, 44)},${rng.i(58, 98)},${rng.i(34, 56)})`; g.lineWidth = w ? 3.4 : 2.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); g.stroke();
        }
        if (!d) for (let t = .15; t < .9; t += .13) for (const s of [-1, 1]) sprig(lerp(x, ex, t), lerp(y, ey, t), a + s * .8, len * .5 * (1.05 - t), 1);
      };
      sprig(128, 250, -Math.PI / 2, 232, 0);
      reg('fir' + snow, 1, { map: texOf(c, true, false) }, { alphaTest: .35, side: THREE.DoubleSide, roughness: .85 });
    }
    // 絨毯
    reg('rug', 1, pixelTex(512, 512, 2, (x, y, o) => {
      const u = x / 512, v = y / 512, e = Math.min(u, 1 - u, v, 1 - v), n = S(F.white, x, y), l = .6 + n * .4, dx = u - .5, dy = v - .5, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) * (1 + .12 * Math.cos(a * 8));
      let c = [118, 26, 26]; if (e < .02) c = [180, 160, 120]; else if (e > .05 && e < .13) c = Math.sin(u * 90) * Math.sin(v * 90) > .1 ? [190, 156, 96] : [28, 36, 66]; else if (e > .13 && e < .145) c = [190, 160, 110];
      else if (r < .09) c = [196, 160, 100]; else if (r < .2) c = [28, 38, 70]; else if (r < .215) c = [196, 164, 110]; else if (e > .145 && Math.sin(u * 60) + Math.sin(v * 60) > 1.55) c = [186, 140, 84];
      rgb(o, c[0] * l, c[1] * l, c[2] * l, n, 1);
    }));
    // 額縁の絵 (4枚を縦に)
    const c = canvasOf(256, 1024), g = c.getContext('2d'), rng = makeRng(5);
    for (let k = 0; k < 4; k++) {
      const y0 = k * 256, bg = g.createRadialGradient(128, y0 + 100, 10, 128, y0 + 128, 190); bg.addColorStop(0, ['#6a5a3c', '#3f5560', '#54382c', '#70603f'][k]); bg.addColorStop(1, '#0d0b0a'); g.fillStyle = bg; g.fillRect(0, y0, 256, 256);
      g.save(); g.beginPath(); g.rect(0, y0, 256, 256); g.clip();
      if (k === 1) { for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${20 + i * 5},${34 - i * 4},${38 - i * 5},.9)`; g.beginPath(); g.moveTo(0, y0 + 256); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y0 + 110 + i * 26 + Math.sin(x / 30 + i * 2) * 14); g.lineTo(256, y0 + 256); g.fill(); } g.fillStyle = '#d8d0b0'; g.beginPath(); g.arc(190, y0 + 55, 13, 0, TAU); g.fill(); }
      else { g.fillStyle = '#17110f'; g.beginPath(); g.ellipse(128, y0 + 262, 84, 88, 0, 0, TAU); g.fill(); const f = g.createRadialGradient(118, y0 + 100, 4, 128, y0 + 110, 50); f.addColorStop(0, '#cbb08c'); f.addColorStop(1, '#4a3524'); g.fillStyle = f; g.beginPath(); g.ellipse(128, y0 + 112, 35, 47, 0, 0, TAU); g.fill(); g.fillStyle = k === 2 ? '#b8b0a4' : '#120d0b'; g.beginPath(); g.ellipse(128, y0 + 78, 41, 28, 0, 0, TAU); g.fill(); g.fillStyle = '#0c0807'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 14, y0 + 109, 6, 4, 0, 0, TAU); g.fill(); } g.strokeStyle = '#3a1c16'; g.lineWidth = 3; g.beginPath(); g.moveTo(114, y0 + 137); g.quadraticCurveTo(128, y0 + 134, 142, y0 + 137); g.stroke(); }
      for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${rng.i(0, 90)},${rng.i(0, 70)},${rng.i(0, 50)},.12)`; g.lineWidth = rng.f(1, 5); const x = rng.f(0, 256), y = y0 + rng.f(0, 256); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.f(-20, 20), y + rng.f(-14, 14)); g.stroke(); }
      g.restore();
    }
    reg('art', 1, { map: texOf(c, true, false) }, { roughness: .55 });
    reg('rugflat', 1, null, { roughness: 1 });
  }]
];

/* ---------- 形状をマテリアルごとに1つへまとめる ---------- */
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3();
class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geo, mtx, tint) {
    if (typeof mat === 'string') { if (!MAT[mat]) throw new Error('material ' + mat); mat = MAT[mat]; }
    let d = this.m.get(mat); if (!d) this.m.set(mat, d = { p: [], n: [], u: [], c: [], i: [] });
    const P = geo.attributes.position, NN = geo.attributes.normal, U = geo.attributes.uv, base = d.p.length / 3; _nm.getNormalMatrix(mtx);
    const fn = typeof tint === 'function'; if (!fn) _c.set(tint === undefined ? 0xffffff : tint);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mtx); _n.fromBufferAttribute(NN, i).applyMatrix3(_nm).normalize();
      if (fn) tint(_v, _n, _c, i);
      d.p.push(_v.x, _v.y, _v.z); d.n.push(_n.x, _n.y, _n.z); d.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); d.c.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) d.i.push(base + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) d.i.push(base + i);
    geo.dispose();
  }
  build(parent, cast = true, receive = true) {
    const out = [];
    for (const [mat, d] of this.m) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3));
      g.setIndex(d.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(d.i, 1) : new THREE.Uint16BufferAttribute(d.i, 1));
      const m = new THREE.Mesh(g, mat); m.castShadow = cast && !mat.transparent && mat.name !== 'glow'; m.receiveShadow = receive; parent.add(m); out.push(m);
    }
    this.m.clear(); return out;
  }
}
const _box3 = (c, h, r) => c < -.4 ? -h : c < 0 ? -h + r : c < .4 ? h - r : h;
function roundBox(w, h, d, r, s, off) {
  const hx = w / 2, hy = h / 2, hz = d / 2; r = Math.min(r, hx * .96, hy * .96, hz * .96);
  const g = r > 0 ? new THREE.BoxGeometry(1, 1, 1, 3, 3, 3) : new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, per = r > 0 ? 16 : 4;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (r > 0) {
      x = _box3(x, hx, r); y = _box3(y, hy, r); z = _box3(z, hz, r);
      const ix = clamp(x, -hx + r, hx - r), iy = clamp(y, -hy + r, hy - r), iz = clamp(z, -hz + r, hz - r); let dx = x - ix, dy = y - iy, dz = z - iz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      x = ix + dx * r; y = iy + dy * r; z = iz + dz * r; p.setXYZ(i, x, y, z); n.setXYZ(i, dx, dy, dz);
    }
    const f = Math.floor(i / per) >> 1; let a, b, da, db;
    if (f === 0) { a = z; b = y; da = d; db = h; } else if (f === 1) { a = x; b = z; da = w; db = d; } else { a = x; b = y; da = w; db = h; }
    if (da > db * 1.05) [a, b] = [b, a];
    u.setXY(i, a / s + off, b / s + off * 1.7);
  }
  return g;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
const mtxOf = (x, y, z, ry = 0, rx = 0, rz = 0, sc = _one) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), sc);
const uvReal = (g, a, b, mat) => { const s = MAT[mat].userData.s, u = g.attributes.uv, k = Math.max(1, Math.round(a / s)); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * b / s); };
class Builder {
  constructor(batch = new Batch()) { this.b = batch; this.M = new THREE.Matrix4(); this.st = []; this.k = 0; }
  push(x, y, z, ry, rx, rz) { this.st.push(this.M.clone()); this.M.multiply(mtxOf(x, y, z, ry, rx, rz)); return this; }
  pop() { this.M = this.st.pop(); return this; }
  geo(mat, g, x = 0, y = 0, z = 0, o = {}) { this.b.add(mat, g, this.M.clone().multiply(mtxOf(x, y, z, o.ry, o.rx, o.rz, o.sc)), o.t); return this; }
  // y は底面。o.c=1 なら中心
  box(mat, w, h, d, x, y, z, o = {}) { const s = MAT[mat].userData.s; return this.geo(mat, roundBox(w, h, d, o.r === undefined ? .008 : o.r, s, hash(++this.k)), x, o.c ? y : y + h / 2, z, o); }
  cyl(mat, rt, rb, h, x, y, z, o = {}) {
    const s = MAT[mat].userData.s, g = new THREE.CylinderGeometry(rt, rb, h, o.n || 16, 1, !!o.open), u = g.attributes.uv, k = hash(++this.k);
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(TAU * rb / s)) + k, u.getY(i) * h / s + k); return this.geo(mat, g, x, o.c ? y : y + h / 2, z, o);
  }
  sph(mat, rx, ry, rz, x, y, z, o = {}) { const g = new THREE.SphereGeometry(1, o.n || 18, o.m || 12); g.scale(rx, ry, rz); uvReal(g, TAU * rx, Math.PI * ry, mat); return this.geo(mat, g, x, y, z, o); }
  cap(mat, r, l, x, y, z, o = {}) { const g = new THREE.CapsuleGeometry(r, l, 5, 14); uvReal(g, TAU * r, l + 2 * r, mat); return this.geo(mat, g, x, y, z, o); }
  lathe(mat, pts, x, y, z, o = {}) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.n || 24); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (o.ux || 3), u.getY(i) * (o.uy || 3)); return this.geo(mat, g, x, y, z, o); }
  tube(mat, pts, r, o = {}) { return this.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.n || 20, r, 8), 0, 0, 0, o); }
}
// 雪をかぶったモミの木 / クリスマスツリー
function firTree(B, rng, h, snow, x = 0, z = 0, y = 0) {
  B.push(x, y, z); B.cyl('wood', .02 * h, .035 * h, h * .9, 0, 0, 0, { t: 0x5a4030, n: 8 });
  const L = Math.round(9 + h * 2.1);
  for (let i = 0; i < L; i++) {
    const t = i / (L - 1), yy = lerp(h * .13, h * .96, t), R = lerp(h * .34, h * .05, Math.pow(t, .85)), n = Math.round(lerp(13, 5, t));
    for (let k = 0; k < n; k++) {
      const a = (k + (i % 2) * .5 + rng.f(-.15, .15)) / n * TAU, len = R * rng.f(.85, 1.15) * 1.12, g = new THREE.PlaneGeometry(len * .95, len, 2, 2); const p = g.attributes.position; for (let q = 0; q < p.count; q++) { const v = p.getY(q) / len + .5; p.setZ(q, Math.abs(p.getX(q)) * -.3 - v * v * len * .18); } g.computeVertexNormals(); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2 + rng.f(.42, .8)); 
      const sh = lerp(.55, 1, t) * rng.f(.8, 1.1); B.geo('fir' + (snow ? 1 : 0), g, 0, yy, 0, { ry: a, t: new THREE.Color(sh, sh, sh) });
    }
  }
  B.pop();
}
function glowTex() {
  const c = canvasOf(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.42)'); r.addColorStop(.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return texOf(c, true, false);
}
let GLOW;
function glowSprite(color, size, op = 1) { GLOW = GLOW || glowTex(); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }
function snowfall(count, w, h, d) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(count * 3); for (let i = 0; i < count; i++) { a[i * 3] = (Math.random() - .5) * w; a[i * 3 + 1] = Math.random() * h; a[i * 3 + 2] = (Math.random() - .5) * d; }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); GLOW = GLOW || glowTex();
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size: .24, transparent: true, opacity: .85, depthWrite: false, color: 0xdfe9ff })); p.frustumCulled = false;
  p.userData.tick = (dt, t) => { for (let i = 0; i < count; i++) { a[i * 3 + 1] -= dt * (.7 + (i % 7) * .09); a[i * 3] += Math.sin(t * .6 + i) * dt * .25; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = h; } g.attributes.position.needsUpdate = true; };
  return p;
}
function disposeTree(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.shadow && m.shadow.map) { m.shadow.map.dispose(); m.shadow.map = null; } }); }
