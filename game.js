'use strict';
/* OLI: the world is dark. Your echo is the only light, and everything hunting you hears it too. */
const cv = $('c'), ctx = cv.getContext('2d');
let W = 1, H = 1, S = 40, dpr = 1;
const G = { state: 'title', t: 0, L: 0, time: 0, msg: '', msgT: 0, red: 0, hint: 0, demoT: 0, deadT: 0, winT: 0, punch: 0, fade: 1, chapter: 0, crystals: 0 };
const IN = { keys: {}, sx: 0, sy: 0, sneak: false, stick: null, touch: false };
let LV = null, P = null, lit = null, flash = null, mem = null, pings = [], flares = [], ents = [], items = [], crystalAt = null, shake = 0, stepT = 0, beatT = 0, exitMsgT = 0;
const cam = { x: 0, y: 0 };
const SPEED = 3.7;
const DIRS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
const pick = a => a[Math.floor(Math.random() * a.length)];
const vibe = p => { if (SET.vib && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } };
const say = (t, s) => { G.msg = t; G.msgT = s || 3; };

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  S = Math.max(30, Math.min(72, Math.round(Math.min(W, H) / 12)));
}

/* ---------- sound travels through open space: a flood over the cave ---------- */
function flood(sx, sy, maxR) {
  const w = LV.w, h = LV.h, g = LV.g, lim = Math.round(maxR * 10), dist = new Uint16Array(w * h).fill(65535), order = [], buckets = [];
  const s = sy * w + sx; dist[s] = 0; buckets[0] = [s];
  for (let d = 0; d <= lim; d++) {
    const b = buckets[d]; if (!b) continue;
    for (let k = 0; k < b.length; k++) {
      const i = b[k]; if (dist[i] !== d) continue;
      order.push(i); if (g[i] === 1) continue;
      const x = i % w, y = (i / w) | 0;
      for (let q = 0; q < 8; q++) {
        const nx = x + DIRS[q][0], ny = y + DIRS[q][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (q > 3 && (g[y * w + nx] === 1 || g[ny * w + x] === 1)) continue;
        const ni = ny * w + nx, nd = d + DIRS[q][2];
        if (nd < dist[ni] && nd <= lim + 14) { dist[ni] = nd; (buckets[nd] || (buckets[nd] = [])).push(ni); }
      }
    }
  }
  return { dist, order };
}
function emit(x, y, R, o) {
  o = o || {}; const f = flood(Math.floor(x), Math.floor(y), R), sp = o.speed || 13, prio = o.prio || 1;
  if (o.reveal) pings.push({ f, t0: G.t, speed: sp, ptr: 0, x, y });
  if (!P || G.state === 'title') return;
  for (const e of ents) {
    const i = Math.floor(e.y) * LV.w + Math.floor(e.x), d = f.dist[i];
    if (d === 65535 || d > R * 10) continue;
    if (e.state === 'hunt' && e.prio > prio && G.t - e.huntT < 4) continue;
    e.state = 'hunt'; e.field = f.dist; e.prio = prio; e.huntT = G.t; e.alertAt = G.t + d / 10 / sp; e.gx = null;
    if (prio >= 2) { const dd = Math.hypot(e.x - P.x, e.y - P.y); if (dd < 16) sfx('growl', 1 - dd / 16); }
  }
}

/* ---------- levels ---------- */
function newWorld(L) {
  LV = genLevel(L, DIFFS[SET.diff] || DIFFS.normal);
  const N = LV.w * LV.h; lit = new Float32Array(N); flash = new Float32Array(N); mem = new Uint8Array(N);
  pings = []; flares = []; decorate(L); themeUI(LV.zone);
}
const themeUI = z => document.documentElement.style.setProperty('--ac', ZONES[z].col.join(','));
function decorate(L) {
  const r = rng(L * 104729 + 7), w = LV.w, h = LV.h, g = LV.g, opens = [], edge = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (g[i] !== 0) continue; opens.push(i);
    const d = g[i - w] === 1 ? 0 : g[i + 1] === 1 ? 1 : g[i + w] === 1 ? 2 : g[i - 1] === 1 ? 3 : -1; if (d >= 0) edge.push([i, d]);
  }
  LV.deco = [];
  for (let k = 0, n = Math.floor(opens.length * .05); k < n && edge.length; k++) { const [i, d] = edge[Math.floor(r() * edge.length)]; LV.deco.push({ x: i % w, y: (i / w) | 0, d, s: .7 + r() * .6, ph: r() * 6 }); }
  LV.crystals = [];
  const far = (x, y, o, m) => Math.hypot(o.x - x, o.y - y) < m;
  for (let tries = 0; tries < 800 && LV.crystals.length < 5; tries++) {
    const i = opens[Math.floor(r() * opens.length)], x = i % w, y = (i / w) | 0;
    if (LV.hz[i] || LV.fl[i] || far(x, y, LV.start, 7) || far(x, y, LV.exit, 3) || LV.relics.some(q => far(x, y, q, 3)) || LV.crystals.some(c => far(x, y, c, 10))) continue;
    LV.crystals.push({ i, x, y, on: false, order: null, dist: null, t: 0 });
  }
  crystalAt = new Int16Array(w * h).fill(-1); LV.crystals.forEach((c, k) => { crystalAt[c.i] = k; });
}
function wake(n) {
  const k = LV.crystals[n]; if (k.on) return;
  const f = flood(k.x, k.y, 3.2); k.on = true; k.t = G.t; k.order = f.order; k.dist = f.dist;
  if (G.state !== 'play') return;
  G.crystals++; P.en = Math.min(P.maxen, P.en + 25); sfx('crystal'); vibe(20);
  if (G.crystals === LV.crystals.length) { P.hp = Math.min(P.maxhp, P.hp + 1); say('The cave sings. Every crystal is awake. You feel stronger.', 4); } else say(`Resonant crystal ${G.crystals} of ${LV.crystals.length}. Echo restored.`, 2.5);
}
function startLevel(L) {
  G.L = L; newWorld(L); const up = SAVE.up, Z = ZONES[LV.zone];
  P = { x: LV.start.x + .5, y: LV.start.y + .5, vx: 0, vy: 0, maxhp: 3 + up.heart, hp: 3 + up.heart, maxen: 100 + 25 * up.battery, en: 100 + 25 * up.battery, flares: 2, inv: 0, relics: 0, hits: 0, shards: 0 };
  items = [];
  LV.relics.forEach(r => items.push({ k: 'relic', x: r.x + .5, y: r.y + .5, got: false }));
  LV.orbs.forEach(r => items.push({ k: 'orb', x: r.x + .5, y: r.y + .5, got: false }));
  LV.hearts.forEach(r => items.push({ k: 'heart', x: r.x + .5, y: r.y + .5, got: false }));
  if (LV.shard) items.push({ k: 'shard', x: LV.shard.x + .5, y: LV.shard.y + .5, got: !!SAVE.shards[L] });
  ents = LV.enemies.map(e => ({ t: e.t, final: e.final, x: e.x + .5, y: e.y + .5, state: 'wander', field: null, alertAt: 0, prio: 0, huntT: -9, gx: null, gy: 0, search: 0, last: -1, dir: 0, blip: 0 }));
  P.trail = []; P.pings = 0; G.crystals = 0; G.chapter = 3.8; G.fade = 1; G.punch = 0; IN.sneak = false; $('bSneak').classList.remove('on'); G.state = 'play'; G.time = 0; G.hint = 14; G.red = 0; shake = 0; exitMsgT = 0;
  cam.x = P.x; cam.y = P.y; drone(LV.zone);
  sfx('chapter');
  emit(P.x, P.y, 7, { reveal: true, speed: 9 });
}
function demoStart() {
  newWorld(Math.floor(Math.random() * 15)); P = { x: LV.start.x + .5, y: LV.start.y + .5 }; ents = []; items = []; G.demoT = 0; cam.x = P.x; cam.y = P.y;
  drone(LV.zone);
}
function die() { G.state = 'dying'; G.deadT = 1.1; sfx('die'); vibe([200, 60, 200]); }
function winLevel() {
  G.state = 'winning'; G.winT = 1.3; sfx(G.L === 14 ? 'bell' : 'win'); vibe([40, 40, 80]);
  G.stats = { time: G.time, hits: P.hits, stars: P.hits === 0 ? 3 : P.hits <= 2 ? 2 : 1, crystals: G.crystals + '/' + LV.crystals.length };
}
function hurt(n) {
  if (P.inv > 0 || G.state !== 'play') return;
  P.hp -= n; P.hits++; P.inv = 1.5; shake = .6; G.red = 1; sfx('hurt'); vibe(90);
  if (P.hp <= 0) { P.hp = 0; die(); }
}

/* ---------- player actions ---------- */
function ping(kind) {
  if (G.state !== 'play') return;
  const big = kind === 'big', cost = big ? 34 : 10;
  if (P.en < cost) { sfx('deny'); return; }
  P.en -= cost; P.pings++; if (big) G.punch = 1;
  emit(P.x, P.y, big ? 15 * ZONES[LV.zone].ping * (1 + .15 * SAVE.up.echo) : 6, { reveal: true, speed: big ? 13 : 10, prio: big ? 3 : 2 });
  sfx(big ? 'ping' : 'whisper'); if (big) vibe(25);
}
function flare() {
  if (G.state !== 'play') return;
  if (P.flares <= 0) { sfx('deny'); return; }
  P.flares--; const f = flood(Math.floor(P.x), Math.floor(P.y), 3.5);
  flares.push({ x: P.x, y: P.y, t: 14, order: f.order, dist: f.dist }); emit(P.x, P.y, 8, { prio: 2 }); sfx('flare');
}

/* ---------- movement and enemies ---------- */
const solid = (x, y) => x < 0 || y < 0 || x >= LV.w || y >= LV.h || LV.g[Math.floor(y) * LV.w + Math.floor(x)] === 1;
const blocked = (x, y, r) => solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r);
function moveP(dx, dy) {
  const r = .27;
  if (!blocked(P.x + dx, P.y, r)) P.x += dx; else P.vx = 0;
  if (!blocked(P.x, P.y + dy, r)) P.y += dy; else P.vy = 0;
}
const canStep = (cx, cy, nx, ny, q) => nx >= 0 && ny >= 0 && nx < LV.w && ny < LV.h && LV.g[ny * LV.w + nx] === 0 && (q < 4 || (LV.g[cy * LV.w + nx] === 0 && LV.g[ny * LV.w + cx] === 0));
function updEnemy(e, dt, D) {
  const giant = e.t === 'G', sp = (giant ? (e.final ? 2 : 1.6) : 2.5) * D.es, wsp = (giant ? .8 : .9) * D.es, w = LV.w;
  if (e.state === 'search') { e.search -= dt; if (e.search <= 0) e.state = 'wander'; return; }
  if (e.state === 'hunt' && G.t < e.alertAt) return;
  if (e.gx == null) {
    const cx = Math.floor(e.x), cy = Math.floor(e.y), ci = cy * w + cx; let bi = -1;
    if (e.state === 'hunt') {
      let bd = e.field[ci];
      if (bd <= 12) { e.state = 'search'; e.search = 2.5 + Math.random() * 2; return; }
      for (let q = 0; q < 8; q++) {
        const nx = cx + DIRS[q][0], ny = cy + DIRS[q][1]; if (!canStep(cx, cy, nx, ny, q)) continue;
        const ni = ny * w + nx; if (e.field[ni] < bd) { bd = e.field[ni]; bi = ni; }
      }
      if (bi < 0) { e.state = 'search'; e.search = 2; return; }
    } else {
      const opts = [];
      for (let q = 0; q < 8; q++) { const nx = cx + DIRS[q][0], ny = cy + DIRS[q][1]; if (canStep(cx, cy, nx, ny, q) && ny * w + nx !== e.last) opts.push([q, ny * w + nx]); }
      if (!opts.length) { e.last = -1; return; }
      const same = opts.find(o => o[0] === e.dir), c = same && Math.random() < .7 ? same : pick(opts);
      e.dir = c[0]; bi = c[1];
    }
    e.last = ci; e.gx = (bi % w) + .5; e.gy = ((bi / w) | 0) + .5;
  }
  const dx = e.gx - e.x, dy = e.gy - e.y, d = Math.hypot(dx, dy), s = (e.state === 'hunt' ? sp : wsp) * dt;
  if (d <= s) { e.x = e.gx; e.y = e.gy; e.gx = null; } else { e.x += dx / d * s; e.y += dy / d * s; }
}

function lightStep(dt) {
  for (let i = 0; i < lit.length; i++) { if (lit[i] > 0) lit[i] = Math.max(0, lit[i] - dt * .3); if (flash[i] > 0) flash[i] = Math.max(0, flash[i] - dt * 2.4); }
  for (let k = pings.length - 1; k >= 0; k--) {
    const p = pings[k], D = (G.t - p.t0) * p.speed * 10, o = p.f.order, ds = p.f.dist;
    while (p.ptr < o.length && ds[o[p.ptr]] <= D) { const i = o[p.ptr++]; lit[i] = 1; flash[i] = 1; mem[i] = 1; if (crystalAt[i] >= 0) wake(crystalAt[i]); }
    if (p.ptr >= o.length) pings.splice(k, 1);
  }
  for (let k = flares.length - 1; k >= 0; k--) {
    const f = flares[k]; f.t -= dt; if (f.t <= 0) { flares.splice(k, 1); continue; }
    const a = Math.min(1, f.t / 3) * .9;
    for (const i of f.order) { lit[i] = Math.max(lit[i], a); mem[i] = 1; }
  }
  for (const k of LV.crystals) if (k.on) for (const i of k.order) if (k.dist[i] <= 32) lit[i] = Math.max(lit[i], .55 * (1 - k.dist[i] / 40));
  if (P && G.state !== 'title') {
    const px = Math.floor(P.x), py = Math.floor(P.y);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = px + dx, y = py + dy; if (x < 0 || y < 0 || x >= LV.w || y >= LV.h) continue;
      const d = Math.hypot(x + .5 - P.x, y + .5 - P.y); if (d < 1.6) { const i = y * LV.w + x; lit[i] = Math.max(lit[i], .42 * (1 - d / 2.2)); mem[i] = 1; }
    }
  }
}

function update(dt) {
  G.t += dt; if (!LV) return;
  G.fade = Math.max(0, G.fade - dt * 1.3); G.punch = Math.max(0, G.punch - dt * 4);
  if (G.state === 'title') {
    G.demoT -= dt;
    if (G.demoT <= 0) {
      G.demoT = 2.3; const x = Math.floor(cam.x + (Math.random() - .5) * 14), y = Math.floor(cam.y + (Math.random() - .5) * 9);
      if (x > 0 && y > 0 && x < LV.w && y < LV.h && LV.g[y * LV.w + x] === 0) emit(x + .5, y + .5, 13, { reveal: true, speed: 11 });
      else emit(P.x, P.y, 13, { reveal: true, speed: 11 });
    }
    cam.x += (P.x + Math.sin(G.t * .07) * 7 - cam.x) * dt * .4; cam.y += (P.y + Math.cos(G.t * .05) * 5 - cam.y) * dt * .4;
    lightStep(dt); return;
  }
  if (G.state === 'dying') { G.deadT -= dt; lightStep(dt); G.red = Math.max(0, G.red - dt); if (G.deadT <= 0) { G.state = 'dead'; onDead(); } return; }
  if (G.state === 'winning') { G.winT -= dt; lightStep(dt); if (G.winT <= 0) { G.state = 'won'; onWin(G.stats); } return; }
  if (G.state !== 'play') return;
  const up = SAVE.up, Z = ZONES[LV.zone], D = DIFFS[SET.diff] || DIFFS.normal;
  G.time += dt; G.chapter = Math.max(0, G.chapter - dt); G.msgT -= dt; G.hint -= dt; P.inv -= dt; shake = Math.max(0, shake - dt); G.red = Math.max(0, G.red - dt * 1.6); exitMsgT -= dt;
  const k = IN.keys;
  let ix = IN.sx + ((k.ArrowRight || k.d || k.D) ? 1 : 0) - ((k.ArrowLeft || k.a || k.A) ? 1 : 0);
  let iy = IN.sy + ((k.ArrowDown || k.s || k.S) ? 1 : 0) - ((k.ArrowUp || k.w || k.W) ? 1 : 0);
  let mag = Math.hypot(ix, iy); if (mag > 1) { ix /= mag; iy /= mag; mag = 1; }
  const sneak = IN.sneak || k.Shift || (IN.stick && mag > .08 && mag < .55), spd = SPEED * (1 + .08 * up.fins) * (sneak ? .5 : 1);
  const tx = mag > .08 ? ix / mag * spd : 0, ty = mag > .08 ? iy / mag * spd : 0, acc = Z.ice ? 2.4 : 18;
  P.vx += (tx - P.vx) * Math.min(1, acc * dt); P.vy += (ty - P.vy) * Math.min(1, acc * dt);
  const ti = Math.floor(P.y) * LV.w + Math.floor(P.x), fl = LV.fl[ti];
  moveP((P.vx + (fl ? [1, 0, -1, 0][fl - 1] * 2.2 : 0)) * dt, (P.vy + (fl ? [0, 1, 0, -1][fl - 1] * 2.2 : 0)) * dt);
  const moving = Math.hypot(P.vx, P.vy) > .8;
  if (moving) P.trail.push({ x: P.x, y: P.y, t: .7 });
  for (const q of P.trail) q.t -= dt;
  while (P.trail.length && P.trail[0].t <= 0) P.trail.shift();
  if (moving && !sneak) { stepT -= dt; if (stepT <= 0) { stepT = .36; emit(P.x, P.y, 4.5 * (1 - .25 * up.steps), { prio: 1 }); } } else stepT = Math.min(stepT, .12);
  P.en = Math.min(P.maxen, P.en + (moving ? 5 : 11) * D.regen * dt);
  if (LV.hz[ti]) hurt(1);
  for (const it of items) {
    if (it.got || Math.hypot(it.x - P.x, it.y - P.y) > .65) continue;
    it.got = true;
    if (it.k === 'relic') { P.relics++; sfx('relic'); vibe(30); say(P.relics >= LV.relics.length ? 'The gate is awake. Follow the golden arrow.' : `Relic ${P.relics} of ${LV.relics.length}`, 3); }
    else if (it.k === 'orb') { P.en = Math.min(P.maxen, P.en + 50); P.flares = Math.min(4, P.flares + (Math.random() < .4 ? 1 : 0)); sfx('orb'); }
    else if (it.k === 'heart') { P.hp = Math.min(P.maxhp, P.hp + 1); sfx('orb'); say('A heart pearl. You feel stronger.', 2.5); }
    else if (it.k === 'shard') { SAVE.shards[G.L] = true; saveAll(); sfx('shard'); say(LORE[G.L] || '', 7); }
  }
  if (Math.hypot(LV.exit.x + .5 - P.x, LV.exit.y + .5 - P.y) < .75) {
    if (P.relics >= LV.relics.length) winLevel();
    else if (exitMsgT <= 0) { exitMsgT = 2.5; say(`The gate sleeps. Relics ${P.relics} of ${LV.relics.length}`, 2.2); }
  }
  let near = 99;
  for (const e of ents) {
    const was = e.state; updEnemy(e, dt, D);
    const d = Math.hypot(e.x - P.x, e.y - P.y); near = Math.min(near, d);
    if (d < (e.t === 'G' ? .8 : .5)) hurt(e.t === 'G' ? 2 : 1);
    if (was !== 'hunt' && e.state === 'hunt' && d < 12) sfx('growl', 1 - d / 12);
  }
  if (near < 7) { beatT -= dt; if (beatT <= 0) { beatT = .3 + near * .09; sfx('beat', 1 - near / 7); } shake = Math.max(shake, near < 3 ? (3 - near) * .08 : 0); }
  cam.x += (P.x - cam.x) * Math.min(1, dt * 6); cam.y += (P.y - cam.y) * Math.min(1, dt * 6);
  lightStep(dt);
}

/* ---------- input ---------- */
function onKey(e, down) {
  const k = e.key; IN.keys[k] = down;
  if (!down) return;
  audioInit();
  if ((k === ' ' || k === 'Enter') && G.state === 'play') { e.preventDefault(); ping('big'); }
  else if (k === 'q' || k === 'Q') ping('whisper');
  else if (k === 'e' || k === 'E') flare();
  else if (k === 'f' || k === 'F') toggleFs();
  else if (k === 'Escape' || k === 'p' || k === 'P') { G.state === 'play' ? openPause() : resume(); }
  else if (k.startsWith('Arrow')) e.preventDefault();
}
addEventListener('keydown', e => onKey(e, true)); addEventListener('keyup', e => onKey(e, false));
addEventListener('blur', () => { IN.keys = {}; if (G.state === 'play') openPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') openPause(); });
cv.addEventListener('pointerdown', e => {
  audioInit();
  if (e.pointerType === 'touch') {
    IN.touch = true; syncHud();
    if (e.clientX < W * .55 && !IN.stick) { IN.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} }
  } else if (G.state === 'play') { if (e.button === 2) ping('whisper'); else ping('big'); }
});
cv.addEventListener('pointermove', e => {
  const s = IN.stick; if (!s || s.id !== e.pointerId) return;
  let dx = (e.clientX - s.x) / 52, dy = (e.clientY - s.y) / 52; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  s.dx = dx; s.dy = dy; IN.sx = dx; IN.sy = dy;
});
const endStick = e => { if (IN.stick && IN.stick.id === e.pointerId) { IN.stick = null; IN.sx = 0; IN.sy = 0; } };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);
cv.addEventListener('contextmenu', e => e.preventDefault());
const btn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); IN.touch = true; fn(); });
btn('bPing', () => ping('big')); btn('bWhisper', () => ping('whisper')); btn('bFlare', flare);
btn('bSneak', () => { IN.sneak = !IN.sneak; $('bSneak').classList.toggle('on', IN.sneak); });
addEventListener('resize', resize); addEventListener('orientationchange', resize);

let last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  update(dt); draw(); requestAnimationFrame(frame);
}
IN.touch = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0);
resize(); bootUI(); requestAnimationFrame(t => { last = t; frame(t); });
