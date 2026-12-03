'use strict';
/* HUSH: the world is dark. Your echo is the only light, and everything hunting you hears it too. */
const cv = $('c'), ctx = cv.getContext('2d');
let W = 1, H = 1, S = 40, dpr = 1;
const G = { state: 'title', t: 0, L: 0, time: 0, msg: '', msgT: 0, red: 0, hint: 0, demoT: 0, deadT: 0, winT: 0, lore: '' };
const IN = { keys: {}, sx: 0, sy: 0, sneak: false, stick: null, touch: false };
let LV = null, P = null, lit = null, flash = null, mem = null, pings = [], flares = [], ents = [], items = [], dust = [], shake = 0, stepT = 0, beatT = 0, exitMsgT = 0;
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
  pings = []; flares = []; dust = [];
  for (let i = 0; i < 36; i++) dust.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .01, vy: -Math.random() * .012, a: .05 + Math.random() * .12 });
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
  IN.sneak = false; $('bSneak').classList.remove('on'); G.state = 'play'; G.time = 0; G.hint = 14; G.red = 0; shake = 0; exitMsgT = 0;
  cam.x = P.x; cam.y = P.y; drone(LV.zone);
  say(L === 14 ? 'Find three relics, then ring the Heart Bell.' : `${Z.name}  -  find ${LV.relics.length} relics, then the gate`, 4.5);
  emit(P.x, P.y, 7, { reveal: true, speed: 9 });
}
function demoStart() {
  newWorld(Math.floor(Math.random() * 15)); P = { x: LV.start.x + .5, y: LV.start.y + .5 }; ents = []; items = []; G.demoT = 0; cam.x = P.x; cam.y = P.y;
  drone(LV.zone);
}
function die() { G.state = 'dying'; G.deadT = 1.1; sfx('die'); vibe([200, 60, 200]); }
function winLevel() {
  G.state = 'winning'; G.winT = 1.3; sfx(G.L === 14 ? 'bell' : 'win'); vibe([40, 40, 80]);
  G.stats = { time: G.time, hits: P.hits, stars: P.hits === 0 ? 3 : P.hits <= 2 ? 2 : 1 };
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
  P.en -= cost;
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
    while (p.ptr < o.length && ds[o[p.ptr]] <= D) { const i = o[p.ptr++]; lit[i] = 1; flash[i] = 1; mem[i] = 1; }
    if (p.ptr >= o.length) pings.splice(k, 1);
  }
  for (let k = flares.length - 1; k >= 0; k--) {
    const f = flares[k]; f.t -= dt; if (f.t <= 0) { flares.splice(k, 1); continue; }
    const a = Math.min(1, f.t / 3) * .9;
    for (const i of f.order) { lit[i] = Math.max(lit[i], a); mem[i] = 1; }
  }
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
  for (const d of dust) { d.x = (d.x + d.vx * dt * 6 + 1) % 1; d.y = (d.y + d.vy * dt * 6 + 1) % 1; }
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
  G.time += dt; G.msgT -= dt; G.hint -= dt; P.inv -= dt; shake = Math.max(0, shake - dt); G.red = Math.max(0, G.red - dt * 1.6); exitMsgT -= dt;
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

/* ---------- drawing ---------- */
function heart(x, y, s, full) {
  ctx.beginPath(); ctx.moveTo(x, y + s * .38);
  ctx.bezierCurveTo(x - s * .7, y - s * .05, x - s * .55, y - s * .65, x, y - s * .25);
  ctx.bezierCurveTo(x + s * .55, y - s * .65, x + s * .7, y - s * .05, x, y + s * .38); ctx.closePath();
  if (full) { ctx.fillStyle = '#ff5a78'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(255,90,120,.45)'; ctx.lineWidth = 2; ctx.stroke(); }
}
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Z = ZONES[LV ? LV.zone : 0], cs = Z.col.join(',');
  ctx.fillStyle = `rgb(${Z.bg})`; ctx.fillRect(0, 0, W, H);
  if (!LV) return;
  const rf = SET.reduce ? .45 : 1, jx = shake > 0 ? (Math.random() - .5) * shake * 16 : 0, jy = shake > 0 ? (Math.random() - .5) * shake * 16 : 0;
  const ox = W / 2 - cam.x * S + jx, oy = H / 2 - cam.y * S + jy, w = LV.w, g = LV.g;
  const x0 = Math.max(0, Math.floor(cam.x - W / 2 / S) - 1), x1 = Math.min(w - 1, Math.ceil(cam.x + W / 2 / S) + 1);
  const y0 = Math.max(0, Math.floor(cam.y - H / 2 / S) - 1), y1 = Math.min(LV.h - 1, Math.ceil(cam.y + H / 2 / S) + 1);
  ctx.lineCap = 'round';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, l = lit[i], f = flash[i] * rf, m = (SET.memory && mem[i]) ? .1 : 0, a = Math.max(l, m);
    if (a < .012 && f < .012) continue;
    const px = ox + x * S, py = oy + y * S;
    if (g[i] === 1) {
      ctx.fillStyle = `rgba(${cs},${a * .3 + f * .4})`; ctx.fillRect(px, py, S + .5, S + .5);
      const ea = Math.min(1, a * 1.15 + f);
      ctx.strokeStyle = `rgba(${cs},${ea})`; ctx.lineWidth = Math.max(1.5, S / 22); ctx.beginPath();
      if (y > 0 && g[i - w] === 0) { ctx.moveTo(px, py); ctx.lineTo(px + S, py); }
      if (y < LV.h - 1 && g[i + w] === 0) { ctx.moveTo(px, py + S); ctx.lineTo(px + S, py + S); }
      if (x > 0 && g[i - 1] === 0) { ctx.moveTo(px, py); ctx.lineTo(px, py + S); }
      if (x < w - 1 && g[i + 1] === 0) { ctx.moveTo(px + S, py); ctx.lineTo(px + S, py + S); }
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(${cs},${a * .09 + f * .28})`; ctx.fillRect(px, py, S + .5, S + .5);
      const hz = LV.hz[i];
      if (hz && a > .1) {
        if (hz === 2) { ctx.fillStyle = `rgba(255,${90 + 50 * Math.sin(G.t * 3 + x)},30,${a * .65 + f * .3})`; ctx.fillRect(px + 1, py + 1, S - 2, S - 2); }
        else { ctx.fillStyle = `rgba(255,80,100,${a * .9})`; for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.moveTo(px + S * (.15 + q * .3), py + S * .85); ctx.lineTo(px + S * (.3 + q * .3), py + S * .3); ctx.lineTo(px + S * (.45 + q * .3), py + S * .85); ctx.fill(); } }
      }
      const fl = LV.fl[i];
      if (fl && a > .1) {
        const ang = (fl - 1) * Math.PI / 2, cx = px + S / 2, cy = py + S / 2, ph = (G.t * 1.2) % 1;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillStyle = `rgba(${cs},${a * .8})`;
        for (let q = 0; q < 2; q++) { const o = ((ph + q * .5) % 1 - .5) * S * .7; ctx.beginPath(); ctx.moveTo(o + S * .12, 0); ctx.lineTo(o - S * .08, -S * .17); ctx.lineTo(o - S * .08, S * .17); ctx.fill(); }
        ctx.restore();
      }
    }
  }
  const tl = (x, y) => { const i = Math.floor(y) * w + Math.floor(x); return Math.min(1, lit[i] * 1.3 + flash[i] * 1.2 * rf); };
  const open = P && P.relics >= LV.relics.length;
  { // the gate or the Bell
    const ex = ox + (LV.exit.x + .5) * S, ey = oy + (LV.exit.y + .5) * S, a = Math.max(tl(LV.exit.x + .5, LV.exit.y + .5), open ? .55 + .2 * Math.sin(G.t * 3) : 0);
    if (a > .03 && ex > -S * 4 && ey > -S * 4 && ex < W + S * 4 && ey < H + S * 4) {
      const final = G.L === 14, c = open ? '255,220,120' : cs, gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, S * (open ? 2.2 : 1.1));
      gr.addColorStop(0, `rgba(${c},${a * .8})`); gr.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = gr; ctx.fillRect(ex - S * 3, ey - S * 3, S * 6, S * 6);
      ctx.strokeStyle = `rgba(${c},${a})`; ctx.lineWidth = 3;
      if (final) { ctx.beginPath(); ctx.arc(ex, ey - S * .05, S * .3, Math.PI, 0); ctx.lineTo(ex + S * .36, ey + S * .28); ctx.lineTo(ex - S * .36, ey + S * .28); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, ey + S * .36, S * .07, 0, 7); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(ex, ey, S * .36, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, ey, S * .2 + Math.sin(G.t * 4) * S * .04, 0, 7); ctx.stroke(); }
    }
  }
  for (const it of items) {
    if (it.got && it.k !== 'shard') continue;
    const a = tl(it.x, it.y); if (a < .05 || (it.got && it.k === 'shard')) continue;
    const sx = ox + it.x * S, sy = oy + it.y * S, bob = Math.sin(G.t * 3 + it.x) * S * .05;
    ctx.save(); ctx.translate(sx, sy + bob);
    if (it.k === 'relic') { ctx.fillStyle = `rgba(255,214,110,${a})`; ctx.strokeStyle = `rgba(255,240,190,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -S * .3); ctx.lineTo(S * .2, 0); ctx.lineTo(0, S * .3); ctx.lineTo(-S * .2, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (it.k === 'orb') { ctx.fillStyle = `rgba(120,230,255,${a})`; ctx.beginPath(); ctx.arc(0, 0, S * .13, 0, 7); ctx.fill(); }
    else if (it.k === 'heart') { ctx.globalAlpha = a; heart(0, 0, S * .4, true); }
    else { ctx.fillStyle = `rgba(190,170,255,${a})`; ctx.fillRect(-S * .12, -S * .12, S * .24, S * .24); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const f of flares) {
    const sx = ox + f.x * S, sy = oy + f.y * S, a = Math.min(1, f.t / 3), gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 3.5);
    gr.addColorStop(0, `rgba(255,200,120,${.5 * a})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - S * 4, sy - S * 4, S * 8, S * 8);
    ctx.fillStyle = `rgba(255,230,170,${a})`; ctx.beginPath(); ctx.arc(sx, sy, S * .1, 0, 7); ctx.fill();
  }
  for (const e of ents) {
    const a = tl(e.x, e.y); if (a < .08) continue;
    const sx = ox + e.x * S, sy = oy + e.y * S, giant = e.t === 'G', r = S * (giant ? .8 : .36) * (1 + .06 * Math.sin(G.t * 5 + e.x));
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.2); gr.addColorStop(0, `rgba(255,60,90,${a * .55})`); gr.addColorStop(1, 'rgba(255,60,90,0)');
    ctx.fillStyle = gr; ctx.fillRect(sx - r * 2.2, sy - r * 2.2, r * 4.4, r * 4.4);
    ctx.fillStyle = giant ? `rgba(60,10,40,${a})` : `rgba(40,6,20,${a})`; ctx.strokeStyle = `rgba(255,70,100,${a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); ctx.stroke();
    if (giant) for (let q = 0; q < 6; q++) { const an = q / 6 * Math.PI * 2 + G.t * .6; ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r); ctx.lineTo(sx + Math.cos(an + .3) * r * 1.6, sy + Math.sin(an + .3) * r * 1.6); ctx.stroke(); }
    ctx.fillStyle = `rgba(255,230,230,${a})`; const ex = r * .32;
    ctx.beginPath(); ctx.arc(sx - ex, sy - r * .1, r * .13, 0, 7); ctx.arc(sx + ex, sy - r * .1, r * .13, 0, 7); ctx.fill();
  }
  if (P && G.state !== 'title') {
    const sx = ox + P.x * S, sy = oy + P.y * S, gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 2.2);
    gr.addColorStop(0, 'rgba(210,255,250,.30)'); gr.addColorStop(1, 'rgba(210,255,250,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - S * 2.2, sy - S * 2.2, S * 4.4, S * 4.4);
    if (!(P.inv > 0 && Math.floor(P.inv * 12) % 2)) { ctx.fillStyle = '#eafffb'; ctx.beginPath(); ctx.arc(sx, sy, S * .2, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(${cs},.9)`; ctx.beginPath(); ctx.arc(sx, sy, S * .1, 0, 7); ctx.fill(); }
    for (const p of pings) { const r = (G.t - p.t0) * p.speed * S; if (r < S * 16) { ctx.strokeStyle = `rgba(${cs},${Math.max(0, .22 - r / (S * 70))})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox + p.x * S, oy + p.y * S, r, 0, 7); ctx.stroke(); } }
  }
  ctx.fillStyle = `rgba(${cs},1)`;
  for (const d of dust) { ctx.globalAlpha = d.a * .8; ctx.fillRect(d.x * W, d.y * H, 2, 2); }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (G.red > 0) { ctx.fillStyle = `rgba(255,30,60,${Math.min(.4, G.red * .4) * rf})`; ctx.fillRect(0, 0, W, H); }
  if (P && G.state !== 'title') drawHud(ox, oy, cs);
}
function drawHud(ox, oy, cs) {
  const u = Math.max(.85, Math.min(1.6, Math.min(W, H) / 560)), pad = 16 * u, top = Math.max(pad, 10);
  for (let i = 0; i < P.maxhp; i++) heart(pad + 12 * u + i * 26 * u, top + 12 * u, 13 * u, i < P.hp);
  const bw = 110 * u, by = top + 32 * u;
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(pad, by, bw, 7 * u);
  ctx.fillStyle = P.en < 34 ? '#ff8a5a' : `rgb(${cs})`; ctx.fillRect(pad, by, bw * P.en / P.maxen, 7 * u);
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(pad + bw * 34 / P.maxen, by - 2 * u, 1.5, 11 * u);
  ctx.font = `${12 * u}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillText(`flares ${P.flares}`, pad, by + 24 * u);
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(`${ZONES[LV.zone].name}  \u00B7  level ${G.L + 1}`, W / 2, top + 14 * u);
  for (let i = 0; i < LV.relics.length; i++) { const x = W / 2 + (i - (LV.relics.length - 1) / 2) * 24 * u, y = top + 36 * u; ctx.fillStyle = i < P.relics ? '#ffd66e' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x, y - 8 * u); ctx.lineTo(x + 6 * u, y); ctx.lineTo(x, y + 8 * u); ctx.lineTo(x - 6 * u, y); ctx.closePath(); ctx.fill(); }
  if (G.state === 'play') {
    if (P.relics >= LV.relics.length) {
      const ex = ox + (LV.exit.x + .5) * S, ey = oy + (LV.exit.y + .5) * S;
      if (ex < 0 || ey < 0 || ex > W || ey > H) {
        const ang = Math.atan2(ey - H / 2, ex - W / 2), rx = W / 2 - 34, ry = H / 2 - 34, kk = Math.min(rx / (Math.abs(Math.cos(ang)) || 1e-6), ry / (Math.abs(Math.sin(ang)) || 1e-6));
        ctx.save(); ctx.translate(W / 2 + Math.cos(ang) * kk, H / 2 + Math.sin(ang) * kk); ctx.rotate(ang); ctx.fillStyle = `rgba(255,214,110,${.7 + .3 * Math.sin(G.t * 5)})`;
        ctx.beginPath(); ctx.moveTo(14 * u, 0); ctx.lineTo(-10 * u, -10 * u); ctx.lineTo(-5 * u, 0); ctx.lineTo(-10 * u, 10 * u); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    if (IN.stick) {
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(IN.stick.x, IN.stick.y, 52, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(IN.stick.x + IN.stick.dx * 52, IN.stick.y + IN.stick.dy * 52, 22, 0, 7); ctx.fill();
    }
    if (G.msgT > 0) {
      ctx.globalAlpha = Math.min(1, G.msgT); ctx.font = `${15 * u}px system-ui,sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      const words = G.msg.split(' '), lines = []; let ln = '';
      words.forEach(wd => { const t = ln ? ln + ' ' + wd : wd; if (ctx.measureText(t).width > Math.min(W - 40, 520 * u)) { lines.push(ln); ln = wd; } else ln = t; });
      lines.push(ln); lines.forEach((t, i) => ctx.fillText(t, W / 2, H * .22 + i * 21 * u)); ctx.globalAlpha = 1;
    }
    if (G.hint > 0 && !IN.touch) {
      ctx.globalAlpha = Math.min(1, G.hint / 3) * .6; ctx.font = `${12 * u}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
      ctx.fillText('WASD / arrows move   SPACE ping   Q whisper   E flare   SHIFT sneak   F fullscreen', pad, H - pad); ctx.globalAlpha = 1;
    }
  }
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
