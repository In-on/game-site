// 進行、操作、家族と幽霊のふるまい
{
const $ = id => document.getElementById(id), show = (id, v) => { $(id).hidden = !v; };
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.santa = { state: 'load', specs: [], sel: -1, tweens: [], paused: false, drag: false, touch: false, keys: {}, t: 0 };
let R, ext, cam, hand;

/* ---------- 演出用の時間割り ---------- */
const tween = (dur, fn, ease = smooth) => new Promise(res => G.tweens.push({ t: 0, dur, fn, ease, res }));
const wait = s => tween(s, () => { });
const fade = (to, dur) => { const a = +$('fade').style.opacity || 0; return tween(dur, k => { $('fade').style.opacity = lerp(a, to, k); }); };
function runTweens(dt) { const l = G.tweens; G.tweens = []; const keep = []; for (const w of l) { w.t += dt; w.fn(w.ease(clamp(w.t / w.dur))); if (w.t >= w.dur) w.res(); else keep.push(w); } G.tweens = keep.concat(G.tweens); }

/* ---------- 起動 ---------- */
async function boot() {
  if (!window.THREE) { $('lt').textContent = '3Dライブラリを読み込めませんでした。通信を確認して、ページを開きなおしてください。'; return; }
  try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('lt').textContent = 'この環境ではWebGLが使えないため、遊べません。ブラウザのハードウェアアクセラレーションをオンにしてください。'; return; }
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; MAX_ANISO = Math.min(8, R.capabilities.getMaxAnisotropy()); G.R = R;
  const beat = () => new Promise(r => setTimeout(r, 0));
  for (let i = 0; i < TEX_JOBS.length; i++) { $('lt').textContent = TEX_JOBS[i][0] + 'を作っています'; $('lb').style.width = i / (TEX_JOBS.length + 1) * 100 + '%'; await beat(); TEX_JOBS[i][1](); }
  // 金属や陶器に映る、暗い部屋の環境
  const es = new THREE.Scene(); es.background = new THREE.Color(0x0a0d14); for (const [x, y, z, c, s] of [[4, 2, 0, 0x6a4a28, 2], [-4, 3, 2, 0x304468, 3], [0, 4, -3, 0x283040, 3]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, .2), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); } G.env = new THREE.PMREMGenerator(R).fromScene(es, .04).texture;
  $('lt').textContent = '家を建てています'; await beat(); ext = G.ext = new Exterior(); ext.scene.environment = G.env; G.faces = {}; for (const k in GHOSTS) G.faces[k] = jumpFace(k);
  const gc = canvasOf(256, 256), gx = gc.getContext('2d'), im = gx.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255; } gx.putImageData(im, 0, 0); $('grain').style.backgroundImage = `url(${gc.toDataURL()})`;
  cam = G.cam = new THREE.PerspectiveCamera(72, 1, .04, 90); cam.rotation.order = 'YXZ'; hand = buildHands(); cam.add(hand); size(); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 300)); for (const id of ['pick', 'go', 'resume', 'again']) $(id).addEventListener('click', landscape); bind(); toSelect(); show('load', false); show('mute', true); requestAnimationFrame(loop);
}
let dpr = Math.min(devicePixelRatio || 1, 1.5); const cap = dpr;
// スマホやタブレットを縦に持っているときは、画面全体を90度回して横画面にする
const coarse = matchMedia('(pointer:coarse)');
function pt(e) { return G.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
// 対応する端末(主にAndroid)では、全画面にして向きそのものを横に固定する
async function landscape() { if (!coarse.matches) return; try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { } }
function size() { G.rot = coarse.matches && innerHeight > innerWidth; const w = G.vw = G.rot ? innerHeight : innerWidth, h = G.vh = G.rot ? innerWidth : innerHeight, sg = $('stage').style; sg.width = w + 'px'; sg.height = h + 'px'; sg.transform = G.rot ? `translateX(${h}px) rotate(90deg)` : ''; R.setPixelRatio(dpr); R.setSize(w, h, false); for (const c of [cam, ext.camera]) { c.aspect = w / h; c.updateProjectionMatrix(); } if (cam) { cam.fov = w < h ? 82 : 70; cam.updateProjectionMatrix(); } }

function buildHands() {
  const H = new THREE.Group(), B = new Builder(), red = 0xa01218, arm = (s) => { B.push(s * .205, -.19, -.36, s * .3, .62, 0); B.cyl('carpet', .05, .066, .3, 0, 0, .2, { c: 1, rx: Math.PI / 2, t: 0xc01820 }); B.cyl('carpet', .058, .058, .05, 0, 0, .045, { c: 1, rx: Math.PI / 2, t: 0xf4f2ee }); B.sph('leather', .038, .034, .05, 0, 0, -.005, { t: 0x1c1816 }); B.sph('leather', .033, .036, .04, -s * .012, .004, -.032, { t: 0x1c1816 }); B.cap('leather', .012, .03, -s * .02, .036, -.012, { t: 0x1c1816, rx: 1.2 }); B.pop(); };
  arm(1); B.push(.2, -.165, -.42, .06, .04, 0); B.cyl('iron', .015, .013, .15, 0, 0, 0, { c: 1, rx: -Math.PI / 2 }); B.cyl('iron', .025, .017, .04, 0, 0, -.09, { c: 1, rx: -Math.PI / 2 }); B.pop(); B.b.build(H, false); const lens = new THREE.Mesh(new THREE.CircleGeometry(.022, 18), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); lens.position.set(.194, -.161, -.532); lens.rotation.y = Math.PI; H.add(lens); H.userData.lens = lens;
  const L = new THREE.Group(); arm(-1); giftInto(B, -.2, -.2, -.46, .1); B.b.build(L, false); H.add(L); H.userData.left = L; return H;
}
function giftInto(B, x, y, z, s) { B.box('gloss', s, s * .85, s, x, y, z, { t: 0x1d6038, r: .004, ry: .3 }); B.box('gloss', s * .18, s * .87, s * 1.02, x, y, z, { t: 0xc8202a, r: .002, ry: .3 }); B.box('gloss', s * 1.02, s * .87, s * .18, x, y, z, { t: 0xc8202a, r: .002, ry: .3 }); for (const q of [-1, 1]) B.geo('gloss', new THREE.TorusGeometry(s * .17, s * .045, 8, 16), x + q * s * .15, y + s * .95, z, { t: 0xc8202a, ry: .3, rx: .3, rz: q * .4 }); }

/* ---------- 家を選ぶ ---------- */
// 難易度: fam は起きている家族の人数、best は自己ベストの保存先、wide はどの家も広い間取りにする
// dash は走る足音が鳴る間隔 [最短秒, 幅]
// ghost: odds は振り向いたときに出る確率、must はこの秒数出なければ必ず出す、miss は出なかったあとの間、gap は出たあとの間 [最短, 幅]、rare は笑う花嫁が出る家の割合
const MODES = {
  easy: { n: '簡単', label: '簡単', fam: 1, best: 'santa-best-easy', dash: [30, 30], ghost: { odds: .5, must: 34, miss: 4, gap: [13, 12], rare: .35 } },
  normal: { n: '普通', label: '普通(お化け多め)', fam: 1, best: 'santa-best', wide: 1, dash: [22, 26], ghost: { odds: .85, must: 16, miss: 1.5, gap: [6, 5], rare: .65 } }
};
let mode = 'easy'; try { if (localStorage.getItem('santa-mode') in MODES) mode = localStorage.getItem('santa-mode'); } catch (e) { }
// 家の広さ [横, 縦, 説明]。base は簡単モードでの広さ
const SIZES = [[11, 9, 'こぢんまりした'], [12, 10, 'ほどよい広さの'], [13, 11, '広くて迷いやすい']];
function fit(s) { const m = MODES[mode]; s.fam = m.fam; [s.W, s.H, s.size] = SIZES[m.wide ? 2 : s.base]; return s; }
function setMode(k) { mode = k; try { localStorage.setItem('santa-mode', k); } catch (e) { } G.specs.forEach(fit); showMode(); if (G.sel >= 0) describe(); }
function showMode() { $('mode').replaceChildren(...Object.keys(MODES).map(k => { const b = document.createElement('button'); b.textContent = MODES[k].label; b.setAttribute('aria-pressed', k === mode); b.onclick = () => setMode(k); return b; })); }
function describe() { const s = G.specs[G.sel]; $('desc').textContent = `${s.size}家。家族が${s.fam}人、起きている。${MODES[mode].wide ? 'お化けがよく出る。' : ''}近所の噂では、${GHOSTS[s.ghost].rumor}`; }
function rollSpecs() {
  const rng = makeRng(newSeed()), sty = rng.shuffle(Object.keys(STYLES)).slice(0, 3), gh = rng.shuffle(Object.keys(GHOSTS).filter(k => !GHOSTS[k].rare)), base = rng.shuffle([0, 1, 2]); showMode();
  G.specs = sty.map((s, i) => fit({ style: s, seed: newSeed(), name: rng.pick(STYLES[s].names), base: base[i], gim: base[i] ? 3 : 2, ghost: gh[i] })); ext.setHouses(G.specs);
  $('pick').replaceChildren(...G.specs.map((s, i) => { const b = document.createElement('button'); b.id = 'h' + i; b.textContent = s.name; b.setAttribute('aria-pressed', 'false'); b.onclick = () => focusHouse(i); return b; }));
}
function toSelect() { G.state = 'select'; G.sel = -1; ext.focus = -1; dropHouse(); rollSpecs(); for (const k of ['hud', 'touch', 'end', 'pause', 'vig', 'slit', 'yell', 'jump']) show(k, false); $('red').style.opacity = 0; $('fade').style.opacity = 0; show('sel', true); show('go', false); $('desc').textContent = '家をクリックすると、近くで様子を見られます。'; Snd.mood(.06, 0); R.toneMappingExposure = 1.35; document.exitPointerLock && document.exitPointerLock(); }
function focusHouse(i) { if (G.state !== 'select') return; Snd.init(); Snd.mood(.06, 0); G.sel = ext.focus = i; const s = G.specs[i]; [...$('pick').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); describe(); show('go', true); Snd.bells(3); }

/* ---------- 煙突へ ---------- */
async function enter() {
  if (G.state !== 'select' || G.sel < 0) return; Snd.init(); G.state = 'enter'; lock(); show('sel', false); Snd.bells(8); const c = ext.camera, h = ext.chimneyWorld(G.sel), p0 = c.position.clone(), T0 = ext.camT.clone(), a = new THREE.CatmullRomCurve3([p0, new THREE.Vector3(h.x + 4, h.y + 1.5, 12), new THREE.Vector3(h.x + 1.4, h.y + 3.6, h.z + 4.2), new THREE.Vector3(h.x, h.y + 3.1, h.z + .25)]);
  await tween(3, k => { c.position.copy(a.getPoint(k)); const t = T0.clone().lerp(h, smooth(k * 1.6)); c.up.set(0, 1, 0); if (k > .75) c.up.lerp(new THREE.Vector3(0, .2, -1), (k - .75) * 4).normalize(); c.lookAt(t.x, t.y - k * .5, t.z); });
  Snd.noise(1.3, 300, .8, .5, { f2: 1200, a: .5 }); const y0 = c.position.y, z0 = c.position.z; tween(.95, k => { $('fade').style.opacity = smooth((k - .55) / .45); }, k => k); await tween(1, k => { c.position.y = lerp(y0, h.y - 1.15, k); c.position.z = lerp(z0, h.z, Math.min(1, k * 1.7)); c.rotateZ(.012); }, k => k * k); c.up.set(0, 1, 0); await startHouse();
}
function dropHouse() { if (!G.I) return; G.I.scene.remove(cam); disposeTree(G.I.scene); G.I = null; G.fam = []; G.ghost = null; }
async function startHouse() {
  dropHouse(); $('fade').style.opacity = 1; const spec = G.specs[G.sel]; let I; for (let k = 0; ; k++) { I = new Interior(spec, newSeed()); if (k > 11 || I.playable()) break; disposeTree(I.scene); } G.I = I; const rng = I.rng, sc = I.scene; sc.environment = G.env; sc.add(cam);
  if (!G.torch) { const T = G.torch = new THREE.SpotLight(0xffe2b0, 0, 17, .54, .75, 1.55); T.castShadow = true; T.shadow.mapSize.set(1024, 1024); T.shadow.camera.near = .12; T.shadow.bias = -.0016; T.shadow.normalBias = .012; T.position.set(.2, -.15, -.58); T.target.position.set(.05, -.12, -5); G.fill = new THREE.PointLight(0xffd8a8, .22, 3.4, 1.6); G.fill.position.set(0, 0, -.25); cam.add(T, T.target, G.fill); }
  G.fill.distance = 3.4; G.p = { x: I.start.x, z: I.start.z, yaw: I.start.yaw, pitch: 0, eye: .5, crouch: false, light: true, bob: 0, v: 0, hide: null, gift: true, given: false }; hand.visible = true; hand.userData.left.visible = true; G.time = 0; $('time').textContent = '0.0'; G.run = false; G.stick = [0, 0]; marks(); G.turn = 0; G.first = 0; G.cool = 5; G.since = 0; G.ghost = null; G.seen = 0; G.target = null; G.hold = 0; G.alert = 0; G.stepD = 0; G.breathT = 0; G.beatT = 0; G.ev = rng.f(16, 28); G.dash = null; G.dashAt = 12 + Math.random() * 20; G.glassAt = 25 + Math.random() * 35; G.dark = 0; G.lastYaw = G.p.yaw; I.L.live.r.vis = 1;
  // 家族
  const L = I.L, D = bfs(L, [L.live.x, L.live.y]), roles = rng.shuffle(Object.keys(ROLES)).slice(0, spec.fam), okRoom = L.rooms.filter(r => r.type !== 'kid' && r.type !== 'living'), cells = okRoom.flatMap(r => r.cells).filter(c => !L.blocked.has(c + '')), far = cells.filter(c => D.get(c + '') >= 11);
  G.fam = roles.map((role, i) => { const kind = i === 0 ? 'patrol' : rng.pick(['errand', 'watch']), light = kind === 'patrol' ? (role === 'grandma' ? 'candle' : 'torch') : rng.pick(['candle', 'torch', null]), f = new Fam(role, light, kind, rng.pick(far.length ? far : cells), cells, rng); sc.add(f.P.g); return f; });
  G.gm = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.5), gmat(spec.ghost)); G.gm.geometry.translate(0, 1.22, 0); G.gm.visible = false; sc.add(G.gm); gmat('bride'); G.rareAt = Math.random() < MODES[mode].ghost.rare ? 18 + Math.random() * 50 : 1e9; placeCam(); R.toneMappingExposure = 1.5; try { R.compile(sc, cam); } catch (e) { } G.state = 'arrive'; show('vig', true); Snd.thud(); Snd.mood(.018, .05); await wait(.35); $('obj').textContent = ''; fade(0, 1.6);
  const yaw = G.p.yaw; await tween(1.5, k => { G.p.eye = lerp(.5, 1.55, k); G.p.pitch = Math.sin(k * Math.PI) * -.22; G.p.yaw = yaw + Math.sin(k * TAU) * .22; }); G.lastYaw = G.p.yaw; show('hud', true); show('touch', G.touch); G.state = 'play'; $('obj').textContent = '光が漏れている扉の子供部屋を探し、枕元にプレゼントを置く'; if (G.away) pause();
}
function placeCam() { const p = G.p; cam.position.set(p.x, p.eye + (CALM ? 0 : Math.sin(p.bob * 2) * .022), p.z); cam.rotation.set(p.pitch, p.yaw, CALM ? 0 : Math.sin(p.bob) * .004); }

/* ---------- 家族 ---------- */
class Fam {
  constructor(role, light, kind, c, cells, rng) { this.P = new Person(role, light); Object.assign(this, { kind, x: (c[0] + .5) * C, z: (c[1] + .5) * C, th: rng.f(0, TAU), rng, path: [], wait: rng.f(5, 12), meter: 0, state: 'idle', look: 0, sd: 0 }); const home = cells.filter(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) > 4); this.way = kind === 'errand' ? [c, rng.pick(home.length ? home : cells)] : kind === 'watch' ? rng.shuffle(cells).slice(0, 3).concat([c]) : null; this.cells = cells; this.wi = 0; this.sync(); }
  sync() { this.P.g.position.set(this.x, 0, this.z); this.P.g.rotation.y = this.th; }
  go(c) { const p = pathTo(G.I.L, G.I.cellOf(this.x, this.z), c); if (p) this.path = p; return !!p; }
  hear(x, z) { if (this.state === 'search' && this.path.length > 1) return; const c = G.I.cellOf(x, z); let t = c; if (G.I.L.blocked.has(c + '')) { t = SIDES.map(s => [c[0] + s[0], c[1] + s[1]]).find(q => G.I.L.at(...q) >= 0 && !G.I.L.blocked.has(q + '')); } if (t && this.go(t)) { this.state = 'search'; this.wait = .9; this.look = 0; if (this.path.length > 3) this.path.pop(); say(this.P.role, this.P.role.hm); } }
  tick(dt) {
    const I = G.I, p = G.p, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz) || .01, ang = Math.abs(angDiff(Math.atan2(dx, dz), this.th)); let sp = 0;
    // 見つける
    let see = 0; if (!p.hide || this.meter > .45) { const range = 5.4 * (p.crouch ? .66 : 1) * (p.light && !G.dark ? 1.12 : .74); if ((d < range && ang < .78 || d < .9) && I.los(this.x, 1.5 * this.P.role.h, this.z, p.x, p.eye, p.z)) see = d < .9 && ang > .78 ? .5 : lerp(.21, 1.3, 1 - d / range); } const was = this.meter; this.meter = clamp(this.meter + (see ? see : -.45) * dt); if (was < .12 && this.meter >= .12) { Snd.alert(); }
    if (this.meter >= 1 && G.state === 'play') return caught(this);
    if (see && this.meter > .3) { this.turn(Math.atan2(dx, dz), dt * 4); this.wait = Math.max(this.wait, .5); this.sus = 1; }
    else if (this.sus && !see) { this.sus = 0; this.hear(p.x, p.z); }
    else if (this.wait > 0) { this.wait -= dt; this.look += dt; this.th += Math.sin(this.look * (this.state === 'search' ? 1.5 : .8)) * dt * (this.state === 'search' ? 1.5 : .7); if (this.wait <= 0 && this.state === 'search' && !this.path.length) { this.state = 'idle'; say(this.P.role, '……気のせいか。'); } }
    else if (this.path.length) {
      const [cx, cy] = this.path[0], tx = (cx + .5) * C, tz = (cy + .5) * C, ex = tx - this.x, ez = tz - this.z, l = Math.hypot(ex, ez), here = I.cellOf(this.x, this.z);
      const s = SIDES.findIndex(q => q[0] === cx - here[0] && q[1] === cy - here[1]); let hold = false; if (s >= 0) { const k = ek(here[0], here[1], s), dr = I.doors.find(q => q.key === k); if (dr) { if (!dr.open) { dr.open = true; Snd.door([dr.pos.x, dr.pos.z]); } dr.auto = 2.2; if (dr.a < .9) hold = true; } }
      const a = Math.atan2(ex, ez), da = Math.abs(angDiff(a, this.th)); this.turn(a, dt * 3.6); if (l < .12) { this.path.shift(); if (!this.path.length) { this.wait = this.state === 'search' ? 3.4 : this.kind === 'patrol' ? this.rng.f(2.5, 6) : this.kind === 'errand' ? this.rng.f(8, 14) : this.rng.f(12, 20); this.look = 0; } } else if (da < .9 && !(hold && l > .85 && l < 1.5)) { sp = this.state === 'search' ? 1.2 : this.kind === 'patrol' ? .85 : .75; const m = Math.min(l, sp * dt); this.x += ex / l * m; this.z += ez / l * m; }
    } else { if (this.way) { this.wi = (this.wi + 1) % this.way.length; if (!this.go(this.way[this.wi]) || !this.path.length) this.wait = 2; } else if (!this.go(this.rng.pick(this.cells)) || !this.path.length) this.wait = 1; }
    this.sd += sp * dt; if (this.sd > .68) { this.sd = 0; Snd.step(d < 14 ? .8 : .2, [this.x, this.z]); } this.sync(); this.P.pose(dt, sp); const L = this.P.light; if (L) { const n = d < 17; L.intensity = n ? this.P.pow * (this.P.cone ? 1 : .85 + .15 * Math.sin(G.t * 13 + this.x)) : 0; L.shadow.autoUpdate = n; }
  }
  turn(a, k) { this.th += clamp(angDiff(a, this.th), -k, k); }
}
function say(role, text) { const s = $('sub'); s.textContent = `${role.n}「${text}」`; s.style.opacity = 1; clearTimeout(G.subT); G.subT = setTimeout(() => { s.style.opacity = 0; }, 2600); Snd.say(text, role.pitch); }
function noise(x, z, r) { const I = G.I; let who = null, bd = 1e9; for (const f of G.fam) { const p = pathTo(I.L, I.cellOf(f.x, f.z), I.cellOf(x, z)), d = p ? p.length * C : Math.hypot(f.x - x, f.z - z) * 1.5; if (d < r * 1.25 || Math.hypot(f.x - x, f.z - z) < r * .45) if (d < bd) { bd = d; who = f; } } if (who) who.hear(x, z); }
const allSolid = () => { G.target = null; show('act', false); };

async function caught(f) {
  if (G.state !== 'play') return; G.state = 'caught'; allSolid(); show('touch', false); show('slit', false); vanish(); Snd.sting(); const p = G.p, y0 = p.yaw, p0 = p.pitch; p.hide = null; $('warn').style.opacity = 0; $('sub').style.opacity = 0; $('eye').style.opacity = 0;
  const to = y0 + angDiff(Math.atan2(-(f.x - p.x), -(f.z - p.z)), y0), dist = Math.hypot(f.x - p.x, f.z - p.z), k1 = Math.max(0, 1 - 1.25 / dist), x0 = f.x, z0 = f.z, e0 = p.eye; f.angry = 1; f.th = Math.atan2(p.x - f.x, p.z - f.z);
  await tween(.42, k => { p.yaw = lerp(y0, to, k); p.pitch = lerp(p0, 0, k); });
  Snd.noise(.05, 2600, 4, .5); if (f.P.light) f.P.light.intensity = 0; if (f.P.cone) f.P.cone.visible = false; G.I.hemi.intensity = 1.5; G.fill.intensity = 1.3; G.fill.distance = 7; show('hud', false); show('yell', true); const lines = f.P.role.lines, y = $('yell').firstElementChild; y.textContent = lines[0]; Snd.say(lines[0], f.P.role.pitch);
  tween(1.1, k => { f.x = lerp(x0, x0 + (p.x - x0) * k1, k); f.z = lerp(z0, z0 + (p.z - z0) * k1, k); f.sync(); p.eye = lerp(e0, 1.45, k); f.walk = k < .95 ? 1.6 : 0; }); await wait(1.7); y.textContent = lines[1]; Snd.say(lines[1], f.P.role.pitch); await wait(1.7); y.textContent = lines[2]; Snd.say(lines[2], f.P.role.pitch); Snd.siren(4); await wait(1.9); G.siren = 1; await fade(.75, .9); G.siren = 0; show('yell', false); over('見つかった', `${f.P.role.n}に見つかり、プレゼントは届かなかった。`);
}

/* ---------- 幽霊 ---------- */
function gmat(k) { const m = G.gmats = G.gmats || {}; return m[k] = m[k] || ghostTexture(k); }
// 強い霊: 視界の外、背後に立つ
function spawnBride() {
  const I = G.I, p = G.p; for (let k = 0; k < 30; k++) { const d = lerp(2.6, 1.3, k / 30), a = p.yaw + Math.PI + (Math.random() - .5) * 1.5, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (I.L.at(Math.floor(x / C), Math.floor(z / C)) < 0 || I.solids.some(b => x > b.x0 - .2 && x < b.x1 + .2 && z > b.z0 - .2 && z < b.z1 + .2) || !I.los(p.x, p.eye, p.z, x, 1.3, z)) continue; G.ghost = { x, z, type: 'bride', t: 0, look: 0, away: 0, o: 0 }; G.gm.material = gmat('bride'); G.gm.visible = true; G.gm.material.opacity = 0; G.cool = Math.max(G.cool, 12); G.rareAt = 1e9; return true; } return false;
}
function spawnGhost() {
  const I = G.I, p = G.p; for (let k = 0; k < 26; k++) { const d = lerp(6.8, 2.7, k / 26), a = p.yaw + (Math.random() - .5) * .5, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (I.L.at(Math.floor(x / C), Math.floor(z / C)) < 0) continue; if (I.solids.some(b => x > b.x0 - .25 && x < b.x1 + .25 && z > b.z0 - .25 && z < b.z1 + .25) || !I.los(p.x, p.eye, p.z, x, 1.3, z)) continue; G.ghost = { x, z, type: G.specs[G.sel].ghost, t: 0, look: 0, away: 0, o: 0 }; G.gm.material = gmat(G.ghost.type); G.gm.visible = true; G.gm.material.opacity = 0; G.since = 0; const gap = MODES[mode].ghost.gap; G.cool = gap[0] + Math.random() * gap[1]; G.seen++; Snd.sting(); return true; } return false;
}
function vanish() { if (G.ghost) { G.ghost = null; if (G.gm) G.gm.visible = false; $('warn').style.opacity = 0; $('red').style.opacity = 0; } }
// 姿のない誰かが、近くをドタドタと走りぬける。たまに遠くでガラスも割れる。音だけで、家族は反応しない
function dashTick(dt) {
  if (G.time > G.glassAt && !G.dash) { const a = Math.random() * TAU, r = 3 + Math.random() * 1.5; G.glassAt = G.time + 45 + Math.random() * 45; G.dashAt = Math.max(G.dashAt, G.time + 4); Snd.glass([G.p.x + Math.cos(a) * r, G.p.z + Math.sin(a) * r]); }
  if (!G.dash) { if (G.time < G.dashAt) return; const a = Math.random() * TAU, near = 1.8 + Math.random() * 2.4, half = 4 + Math.random() * 2, c = Math.cos(a), s = Math.sin(a), x = G.p.x + s * near, z = G.p.z + c * near, q = Math.random() < .5 ? 1 : -1; G.dash = { x0: x - c * half * q, z0: z + s * half * q, x1: x + c * half * q, z1: z - s * half * q, t: 0, len: half * 2 / 4.4, next: 0, n: 0 }; }
  const d = G.dash; d.t += dt; if (d.t >= d.next) { const k = d.t / d.len; Snd.stomp(d.n++, [lerp(d.x0, d.x1, k), lerp(d.z0, d.z1, k)]); d.next += .15 + Math.random() * .05; }
  if (d.t > d.len) { const g = MODES[mode].dash; G.dash = null; G.dashAt = G.time + g[0] + Math.random() * g[1]; }
}
function ghostTick(dt, dyaw) {
  const p = G.p, I = G.I; G.cool -= dt; G.since += dt; G.turn = G.turn * Math.exp(-dt * 1.5) + dyaw;
  if (!G.ghost && G.time > G.rareAt && !p.hide && !G.fam.some(f => f.meter > .1) && !spawnBride()) G.rareAt = G.time + 1;
  if (!G.ghost) { if (Math.abs(G.turn) > 1.25 && G.cool <= 0 && !p.hide && !G.fam.some(f => f.meter > .1)) { G.turn = 0; const m = MODES[mode].ghost; if (Math.random() < m.odds || G.since > m.must) { if (!spawnGhost()) G.cool = 1; } else G.cool = m.miss; } return; }
  const g = G.ghost, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(Math.atan2(-dx, -dz), p.yaw)), view = a < .62 && I.los(p.x, p.eye, p.z, g.x, 1.3, g.z); g.t += dt; g.o = Math.min(1, g.o + dt * 4); G.gm.position.set(g.x, Math.sin(g.t * 2) * .03, g.z); G.gm.rotation.y = Math.atan2(-dx, -dz); G.gm.material.opacity = g.o * (hash(Math.floor(g.t * 18)) > .12 || CALM ? .96 : .4); if (GHOSTS[g.type].hint) { $('warn').textContent = GHOSTS[g.type].hint; $('warn').style.opacity = g.t > .25 ? 1 : 0; } let danger = 0;
  if (p.hide) return vanish();
  if (g.type === 'bride') { if (view) return kill(g); if (d > 2) { const s = Math.min(d - 2, 3.4 * dt); g.x -= dx / d * s; g.z -= dz / d * s; } if (g.t > 6) vanish(); return; } // 予告なし。文字も赤みも音も出さない
  else if (g.type === 'gaze') { if (view) { g.look += dt; g.away = 0; } else if (a > .85 || !view) g.away += dt; danger = g.look / 1.5; if (g.look > 1.5) return kill(g); if (g.away > .3) return vanish(); }
  else if (g.type === 'creep') { if (view) g.look += dt; else if (g.t > .4) { const s = Math.min(d, 2.5 * dt); g.x -= dx / d * s; g.z -= dz / d * s; } danger = clamp(1 - (d - .9) / 4); if (d < .95) return kill(g); if (g.look > 2.6 || g.t > 14) return vanish(); }
  else { if (g.t > .8 && p.v > .25) g.look += dt; danger = g.look / .4; if (g.look > .4) return kill(g); if (g.t > 3.4) return vanish(); }
  $('red').style.opacity = clamp(danger) * .9;
}
async function kill(g) {
  if (G.state !== 'play') return; G.state = 'ghosted'; allSolid(); show('hud', false); show('touch', false); const p = G.p, near = g.type === 'bride', y0 = p.yaw, y1 = near ? y0 + angDiff(Math.atan2(p.x - g.x, p.z - g.z), y0) : y0, fx = p.x - Math.sin(y1) * .55, fz = p.z - Math.cos(y1) * .55, x0 = near ? g.x : p.x - Math.sin(y1) * 3, z0 = near ? g.z : p.z - Math.cos(y1) * 3; p.pitch = 0; G.gm.visible = true; G.gm.material.opacity = 1; G.gm.rotation.y = y1; Snd.scream(); await tween(.24, k => { p.yaw = lerp(y0, y1, Math.min(1, k * 2.5)); G.gm.position.set(lerp(x0, fx, k), (g.type === 'still' ? .7 : 0) * k + p.eye - 1.55, lerp(z0, fz, k)); }, k => k * k);
  const j = $('jump'), c = G.faces[g.type]; j.replaceChildren(c); show('jump', true); await tween(1.5, k => { const s = .62 + k * .55, q = CALM ? 0 : (1 - k * .5) * 26; c.style.transform = `translate(${(Math.random() - .5) * q}px,${(Math.random() - .5) * q}px) scale(${s}) rotate(${CALM ? 0 : (Math.random() - .5) * 5}deg)`; c.style.filter = !CALM && Math.random() < .09 ? 'invert(1)' : `brightness(${1.25 - k * .4}) contrast(1.2)`; }, k => 1 - Math.pow(1 - k, 3)); $('fade').style.opacity = 1; show('jump', false); $('red').style.opacity = 0; await wait(.8); over('連れていかれた', GHOSTS[g.type].over);
}

/* ---------- 触れるもの ---------- */
function findTarget() {
  const I = G.I, p = G.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); if (p.hide) return { label: '外に出る', act: leaveHide }; let best = null, bs = 9; const free = (x, z, o) => { const [nx, nz] = o.n || [0, 0], k = (p.x - x) * nx + (p.z - z) * nz < 0 ? -.14 : .14; return !I.walled(p.x, p.z, x + nx * k, z + nz * k, o.door); }, test = (x, z, r, wide, o) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > r) return; const c = (dx * fx + dz * fz) / (d || 1); if (c < wide || !free(x, z, o)) return; const s = d * (1.6 - c); if (s < bs) { bs = s; best = o; } };
  if (!p.given) test(I.giftAt.x, I.giftAt.z, 2.0, .5, { label: 'プレゼントを置く', act: giveGift }); else test(I.win.p.x, I.win.p.z, 1.75, .45, { label: '窓の鍵を開ける(長押し)', hold: 1.1, act: escape, n: [I.win.nx, I.win.nz] });
  for (const d of I.doors) test(d.pos.x, d.pos.z, 1.55, .6, { label: d.open ? '扉を閉める' : '扉を開ける', door: d, n: [Math.sin(d.at[2]), Math.cos(d.at[2])], act: () => { d.open = !d.open; d.auto = 0; Snd.door([d.pos.x, d.pos.z]); noise(d.pos.x, d.pos.z, p.crouch ? 1.4 : 2.6); } }); for (const h of I.hides) test(h.x, h.z, 1.45, .6, { label: '中に隠れる', act: () => goHide(h) }); return best;
}
function goHide(h) { const p = G.p; p.hide = h; p.x = h.x; p.z = h.z; p.yaw = G.lastYaw = h.yaw; p.pitch = 0; Snd.door(); show('slit', true); hand.visible = false; vanish(); }
function leaveHide() { const p = G.p, h = p.hide; p.x = h.ox; p.z = h.oz; p.hide = null; Snd.door(); show('slit', false); hand.visible = true; }
function giveGift() { const p = G.p, I = G.I, B = new Builder(); p.given = true; hand.userData.left.visible = false; giftInto(B, I.giftAt.x, I.giftAt.y, I.giftAt.z, .3); B.b.build(I.scene); Snd.thud(); Snd.bells(5); I.win.gl.material.opacity = 1; $('obj').textContent = '置けた。寝ている子供のとなりの窓の鍵を開けて、脱出する'; $('sub').textContent = '窓の鍵を開けろ'; $('sub').style.opacity = 1; clearTimeout(G.subT); G.subT = setTimeout(() => $('sub').style.opacity = 0, 3500); }

/* ---------- 脱出 ---------- */
async function escape() {
  if (G.state !== 'play') return; G.state = 'escape'; allSolid(); vanish(); const I = G.I, W = I.win, p = G.p; for (const id of ['hud', 'touch']) show(id, false); $('eye').style.opacity = 0; W.gl.material.opacity = 0; Snd.lock(); const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), look = (from, to) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0)));
  const a = W.at(-.29, 1.5, .85), b = W.at(-.29, 1.42, -.35), c = W.at(-.1, 1.5, -2.1), out = W.at(-.29, 1.5, -6); tween(.3, k => { W.lev.rotation.z = k * Math.PI * .9; }); await tween(.7, k => { cam.position.lerpVectors(p0, a, k); cam.quaternion.slerpQuaternions(q0, look(a, out), k); });
  Snd.slide(); await tween(.42, k => { W.a.position.x = lerp(-.29, .29, k); }); Snd.wind && Snd.mood(.12, 0); hand.visible = false; Snd.noise(.6, 500, 1, .35, { f2: 1100, a: .2 }); await tween(.95, k => { cam.position.copy(k < .5 ? a.clone().lerp(b, k * 2) : b.clone().lerp(c, k * 2 - 1)); });
  const q1 = cam.quaternion.clone(), back = look(c, W.at(-.05, 1.42, 0)); await tween(.5, k => { cam.quaternion.slerpQuaternions(q1, back, k); }); Snd.slide(); await tween(.2, k => { W.a.position.x = lerp(.29, -.29, k); }, k => k * k); Snd.thud(); await wait(.65); Snd.bells(26); const q2 = cam.quaternion.clone(), up = look(c, c.clone().add(new THREE.Vector3(-W.nx * 2, 6, -W.nz * 2))); fade(1, .75); await tween(.8, k => { cam.position.y = lerp(1.5, 3.2, k * k); cam.quaternion.slerpQuaternions(q2, up, k); }, k => k);
  // 空へ
  G.state = 'fly'; show('vig', false); R.toneMappingExposure = 1.35; const hx = (G.sel - 1) * 14, S1 = ext.sleigh, m = ext.moon.position, path = new THREE.CatmullRomCurve3([[hx + 5, .9, 7], [hx + 8, 3, 9], [hx + 10, 8, 2], [hx + 2, 17, -16], [hx + 12, 30, -52], [m.x - 5, m.y - 1, m.z + 14]].map(v => new THREE.Vector3(...v))), cc = ext.camera; cc.up.set(0, 1, 0); fade(0, .7); Snd.melody(); const aim = new THREE.Vector3(hx + 4, 2.4, 5);
  await tween(6.2, k => { const u = Math.min(.999, k); S1.position.copy(path.getPointAt(u)); S1.lookAt(path.getPointAt(Math.min(1, u + .01))); S1.scale.setScalar(k > .93 ? Math.max(.001, (1 - k) / .07) : 1); aim.lerp(S1.position, .09); cc.position.set(hx - 3 + k * 2, 2.7 + k * 2, 22); cc.lookAt(aim); ext.spark(k > .93 ? 4 : 1); }, k => lerp(k, k * k, .75)); S1.scale.setScalar(1); S1.visible = false; ext.camP.copy(cc.position); ext.camT.copy(aim); await wait(.5); win();
}

/* ---------- 結果 ---------- */
const GIMN = { creak: 'きしむ床板', toy: '散らかったおもちゃ', clock: '鳴りだす柱時計', phone: '深夜の電話', dark: '切れかけのライト', polter: 'ひとりでに動く扉' };
function tonight() { const row = (a, b) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }; $('tonight').replaceChildren(...row('モード', MODES[mode].n), ...row('起きていた人', G.fam.map(f => f.P.role.n).join('、')), ...row('幽霊', `${GHOSTS[G.specs[G.sel].ghost].n}(${G.seen}回現れた)`), ...row('家の仕掛け', G.I.gim.map(k => GIMN[k]).join('、'))); }
function endCard(win) { G.state = 'over'; tonight(); $('end').classList.toggle('win', win); show('sec', win); show('best', win); show('end', true); show('slit', false); if (document.exitPointerLock) document.exitPointerLock(); Snd.mood(.05, 0); $('again').focus({ preventScroll: true }); }
function over(t, m) { $('et').textContent = t; $('em').textContent = m; endCard(false); $('fade').style.opacity = .55; }
function win() { const s = Math.round(G.time * 100) / 100; let b = null; try { b = parseFloat(localStorage.getItem(MODES[mode].best)); } catch (e) { } const nw = !(b <= s); if (nw) try { localStorage.setItem(MODES[mode].best, s); } catch (e) { } $('et').textContent = '配達完了'; $('em').textContent = '誰にも見られず、夜空へ帰った。'; $('sec').innerHTML = `${s.toFixed(2)}<small>秒</small>`; $('best').textContent = nw ? (b ? `自己ベスト更新(これまで ${b.toFixed(2)}秒)` : '最初の記録です') : `自己ベスト ${b.toFixed(2)}秒`; endCard(true); }

/* ---------- 操作 ---------- */
// Escの直後はブラウザがロックを断るので、一度でも成功していれば少し待って取り直す
const lockFail = () => { if (document.pointerLockElement) return; if (!G.locked) G.drag = true; else if (!G.retry) G.retry = setTimeout(() => { G.retry = 0; if (G.state === 'play' && !G.paused && !document.pointerLockElement) lock(); }, 1400); };
function lock() { const c = $('c'); if (G.touch || G.drag || !c.requestPointerLock) { if (!G.touch) G.drag = true; return; } try { const r = c.requestPointerLock(); if (r && r.catch) r.catch(lockFail); } catch (e) { lockFail(); } }
// ルールの札。家を選ぶ画面の「ルール」と、一時停止の両方で使う
const BRIDE = 'まれに「笑う花嫁」が音もなく背後に立つ。振り向いて目が合えば即終わり。むやみに振り向かないこと。';
function card(title, ghosts, rules) { const t = G.touch || coarse.matches; $('pt').textContent = title; $('pg').textContent = ghosts + BRIDE; document.querySelector('.keys').hidden = t; show('pk', t); show('pn', t); show('resume', !rules); show('quit', !rules); show('shut', rules); show('pause', true); $('pause').scrollTop = 0; }
function rules(open) { if (G.state !== 'select') return; $('sel').inert = open; if (open) { card('ルール', Object.values(GHOSTS).filter(g => !g.rare).map(g => g.rumor + '\n').join(''), true); $('shut').focus({ preventScroll: true }); } else { show('pause', false); $('rule').focus({ preventScroll: true }); } }
function pause() { if (G.state !== 'play') return; G.paused = true; G.keys = {}; G.stick = [0, 0]; $('stick').firstElementChild.style.transform = ''; card('一時停止', GHOSTS[G.specs[G.sel].ghost].rumor, false); if (document.pointerLockElement) document.exitPointerLock(); }
function resume() { G.paused = false; show('pause', false); lock(); }
function look(dx, dy, s) { if (G.paused || G.state !== 'play') return; const p = G.p; p.yaw -= dx * s; p.pitch = clamp(p.pitch - dy * s, -1.35, 1.35); if (p.hide) p.yaw = p.hide.yaw + clamp(angDiff(p.yaw, p.hide.yaw), -.6, .6); }
const act = () => { const t = G.target; if (G.paused || G.state !== 'play' || !t || t.hold) return; t.act(); };
function bind() {
  const c = $('c'); $('go').onclick = enter; $('rule').onclick = () => rules(true); $('shut').onclick = () => rules(false); $('pause').addEventListener('click', e => { if (e.target === $('pause')) rules(false); }); $('reroll').onclick = () => { Snd.init(); rollSpecs(); G.sel = ext.focus = -1; show('go', false); $('desc').textContent = '家をクリックすると、近くで様子を見られます。'; }; $('resume').onclick = () => { Snd.init(); resume(); }; const back = () => { G.paused = false; toSelect(); }; $('quit').onclick = back; $('other').onclick = back; $('again').onclick = () => { show('end', false); G.state = 'enter'; lock(); startHouse(); }; $('mute').onclick = () => { Snd.init(); Snd.mute(Snd.on); $('mute').textContent = Snd.on ? '音を消す' : '音を出す'; if (!Snd.on) Snd.hush(); $('mute').blur(); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && $('sel').inert) return rules(false); if (e.repeat) { if (G.state === 'play' && /^(Space|Arrow)/.test(e.code)) e.preventDefault(); return; } if (G.state === 'play' && !G.paused) { if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.code === 'KeyE' || e.code === 'Space') { G.keys.KeyE = 1; act(); return; } if (e.code === 'KeyC') G.p.crouch = !G.p.crouch; if (e.code === 'KeyF') flip(); if (e.code === 'KeyP' || e.code === 'Escape') return pause(); } G.keys[e.code] = 1; }); addEventListener('keyup', e => { G.keys[e.code === 'Space' ? 'KeyE' : e.code] = 0; }); addEventListener('focus', () => { G.away = false; }); document.addEventListener('visibilitychange', () => { const h = document.hidden; if (h) pause(); if (Snd.ctx) h ? Snd.ctx.suspend() : Snd.ctx.resume(); }); addEventListener('blur', () => { G.keys = {}; G.away = true; if (G.state === 'play' && !G.paused) pause(); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) G.locked = true; if (!document.pointerLockElement && G.state === 'play' && !G.paused && !G.drag) pause(); }); document.addEventListener('pointerlockerror', lockFail); document.addEventListener('mousemove', e => { if (document.pointerLockElement === c) look(e.movementX, e.movementY, .0022); });
  addEventListener('pointerdown', e => { G.touch = e.pointerType === 'touch'; if (G.state === 'play') show('touch', G.touch); }, true);
  let dg = null; c.addEventListener('pointerdown', e => { if (G.state === 'select') { const r = new THREE.Raycaster(), a = new THREE.Vector2(pt(e)[0] / G.vw * 2 - 1, 1 - pt(e)[1] / G.vh * 2); r.setFromCamera(a, ext.camera); const h = r.intersectObjects(ext.houses, true).find(q => q.object.isMesh); if (h) focusHouse(ext.houses.findIndex(o => { let q = h.object; while (q) { if (q === o) return true; q = q.parent; } return false; })); return; } if (G.state === 'play') { if (document.pointerLockElement === c) { if (e.button === 0) { G.keys.KeyE = 1; act(); } } else if (!G.paused && !dg) { if (e.pointerType === 'mouse' && !G.drag) lock(); dg = { id: e.pointerId, x: pt(e)[0], y: pt(e)[1] }; try { c.setPointerCapture(e.pointerId); } catch (_) { } } } });
  c.addEventListener('pointermove', e => { if (dg && dg.id === e.pointerId) { const [x, y] = pt(e); look(x - dg.x, y - dg.y, .0052); dg.x = x; dg.y = y; } }); const up = e => { if (dg && dg.id === e.pointerId) dg = null; if (e.pointerType === 'mouse') G.keys.KeyE = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault());
  const st = $('stick'), kn = st.firstElementChild; G.stick = [0, 0]; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50; if (G.rot) [x, y] = [y, -x]; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } G.stick = [x, y]; kn.style.transform = `translate(${x * 38}px,${y * 38}px)`; }; st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (st.hasPointerCapture(e.pointerId)) mv(e); }; st.onpointerup = st.onpointercancel = () => { G.stick = [0, 0]; kn.style.transform = ''; };
  $('tE').onpointerdown = () => { G.keys.KeyE = 1; act(); }; $('tE').onpointerup = $('tE').onpointercancel = () => { G.keys.KeyE = 0; }; // clickは2本目の指では発生しないので、触れた瞬間に反応させる(スティックと同時に使える)
  $('tR').onpointerdown = () => { G.run = !G.run; if (G.run) G.p.crouch = false; marks(); }; $('tC').onpointerdown = () => { G.p.crouch = !G.p.crouch; if (G.p.crouch) G.run = false; marks(); }; $('tF').onpointerdown = flip; $('tP').onclick = () => pause();
}
function marks() { $('tR').classList.toggle('on', !!G.run); $('tC').classList.toggle('on', G.p.crouch); }
function flip() { G.p.light = !G.p.light; Snd.noise(.03, 3000, 5, .3); }

/* ---------- 毎フレーム ---------- */
function playTick(dt, real) {
  const p = G.p, I = G.I, K = G.keys; G.time += real; $('time').textContent = G.time.toFixed(1);
  const ty = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); if (ty) look(ty * dt * 1000, 0, .0024); let mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + G.stick[0], mz = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0) + G.stick[1]; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const run = (K.ShiftLeft || K.ShiftRight || G.run) && !p.crouch, sp = p.crouch ? 1.05 : run ? 3.3 : 1.95; let v = 0;
  if (!p.hide) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x0 = p.x, z0 = p.z; p.x += (mx * c + mz * s) * sp * dt; p.z += (-mx * s + mz * c) * sp * dt; I.collide(p, .26); v = Math.hypot(p.x - x0, p.z - z0) / dt; } p.v = lerp(p.v, v, .4); p.bob += v * dt * 3.1; p.eye += ((p.hide ? 1.5 : p.crouch ? .82 : 1.55) - p.eye) * (1 - Math.exp(-dt * 10)); placeCam();
  G.stepD += v * dt; if (G.stepD > (run ? 1.05 : .72)) { G.stepD = 0; Snd.step(p.crouch ? .16 : run ? 1 : .42, null, p.crouch); if (!p.crouch) noise(p.x, p.z, run ? 7 : 1.4); }
  for (const c of I.creaks) { const n = Math.hypot(c.x - p.x, c.z - p.z) < .42; if (n && !c.on && v > .3) { if (!p.crouch) { Snd.creak(1); Snd.creak(.8); noise(p.x, p.z, 5.5); } else Snd.creak(.2); } c.on = n; } for (const c of I.toys) { const n = Math.hypot(c.x - p.x, c.z - p.z) < .3; if (n && !c.on) { Snd.squeak([c.x, c.z]); noise(p.x, p.z, 6.5); } c.on = n; }
  // 仕掛け
  dashTick(dt);
  if ((G.ev -= dt) <= 0) { G.ev = 20 + Math.random() * 18; const g = I.gim[Math.random() * I.gim.length | 0]; if (g === 'clock' && I.clock) { Snd.chime([I.clock.x, I.clock.z], 3); } else if (g === 'phone' && I.phone) { for (let i = 0; i < 3; i++) setTimeout(() => G.state === 'play' && !G.paused && Snd.phone(I.phone), i * 2200); const f = G.fam[0]; f.hear(I.phone[0], I.phone[1]); } else if (g === 'dark') G.dark = 4.5; else if (g === 'polter') { const d = I.doors.filter(q => !q.kid && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 9 && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 1.2); if (d.length) { const q = d[Math.random() * d.length | 0]; q.open = !q.open; q.fast = 1; q.auto = 0; Snd.slam([q.pos.x, q.pos.z]); } if (I.tvM && !I.tvOn && Math.random() < .6) { I.tvOn = 1; I.lamps.push({ p: I.tvP, c: 0x8fb4ff, i: 3, fl: 3, r: 6 }); Snd.noise(2.5, 3000, .5, .25, { pos: [I.tvP.x, I.tvP.z] }); } } else G.ev = 6; }
  if (G.dark > 0) G.dark = Math.max(0, G.dark - dt); const fl = G.dark > 0 ? (G.dark > 3.9 || G.dark < .5 ? hash(Math.floor(G.t * 24)) > .5 ? 1 : 0 : .02) : 1; G.torch.intensity = p.light && !p.hide ? 21 * fl : 0; hand.userData.lens.material.color.setScalar(p.light && fl > .5 ? 1 : .08); G.fill.intensity = p.light ? .22 * fl + .05 : .09;
  // 家族
  let m = 0, near = 99; for (const f of G.fam) { f.tick(dt); if (G.state !== 'play') return; m = Math.max(m, f.meter); near = Math.min(near, Math.hypot(f.x - p.x, f.z - p.z)); } $('eye').style.opacity = m > .03 ? 1 : 0; $('er').setAttribute('y', 44 - m * 44);
  const dy = p.yaw - G.lastYaw; G.lastYaw = p.yaw; ghostTick(dt, dy); if (G.state !== 'play') return; const seen = G.ghost && G.ghost.type !== 'bride'; if (!seen) $('red').style.opacity = m * .5;
  if ((G.beatT -= dt) <= 0 && (near < 7 || seen)) { const k = seen ? 1 : 1 - near / 7; Snd.beat(.25 + k * .7); G.beatT = lerp(1.15, .5, k); } if ((G.breathT -= dt) <= 0) { G.breathT = 3.6; Snd.breath([I.headAt.x, I.headAt.z]); }
  // 目の前のもの
  const t = G.target = findTarget(); show('act', !!t); if (t) { $('act').children[0].textContent = G.touch ? '調べる' : 'E'; $('act').children[1].textContent = t.label; show('bar', !!t.hold); if (t.hold) { G.hold = K.KeyE ? G.hold + dt : 0; $('bar').firstElementChild.style.width = clamp(G.hold / t.hold) * 100 + '%'; if (G.hold >= t.hold) { G.hold = 0; t.act(); } } } else G.hold = 0;
  if (p.given && G.state === 'play') I.win.gl.material.opacity = .65 + .35 * Math.sin(G.t * 5);
}
function step(real) {
  const dt = Math.min(real, .05); if (G.paused) { render(); return; } G.t += dt; runTweens(dt); const s = G.state;
  if (s === 'play') playTick(dt, Math.min(real, .25)); if (G.I && s !== 'fly' && s !== 'select' && s !== 'over') { G.I.tick(dt, G.t, G.p); if (s !== 'escape') placeCam(); if (s === 'caught') for (const f of G.fam) if (f.angry) f.P.pose(dt, f.walk || 0, 1); if (s === 'arrive') G.torch.intensity = 21; if (G.siren) G.I.hemi.color.setHSL(Math.sin(G.t * 9) > 0 ? 0 : .62, .9, .55); Snd.ear(G.p.x, G.p.z, G.p.yaw); }
  if (s === 'select' || s === 'enter' || s === 'fly' || (s === 'over' && $('end').classList.contains('win'))) ext.tick(dt, s, G.vw / G.vh); render();
}
function render() { const s = G.state; if (s === 'select' || s === 'enter' && !G.I || s === 'fly' || (s === 'over' && $('end').classList.contains('win'))) R.render(ext.scene, ext.camera); else if (G.I) R.render(G.I.scene, cam); }
let last = 0, acc = 0, cnt = 0; function loop(t) { requestAnimationFrame(loop); const real = Math.min(.5, (t - last) / 1000 || 0); last = t; if (G.manual) return; step(real); acc += real; if (++cnt === 45) { const ms = acc / cnt * 1000; acc = cnt = 0; if (ms > 27 && dpr > .55) { dpr = Math.max(.55, dpr * .85); size(); } else if (ms < 13 && dpr < cap) { dpr = Math.min(cap, dpr * 1.08); size(); } } }
G.step = step; G.kill = kill; G.caught = caught; G.spawnGhost = spawnGhost; G.escape = escape; G.giveGift = giveGift; G.focusHouse = focusHouse; G.enter = enter; G.startHouse = startHouse; boot();
}
