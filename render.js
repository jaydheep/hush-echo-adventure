'use strict';
/* Everything that is drawn: the glowing cave, creatures, crystals, the player and the HUD. */
const mod = (a, n) => ((a % n) + n) % n;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const FXV = { spore: .3, glint: 0, bubble: -1.2, petal: 1.4, static: 0, mote: -.5, ember: -3, fog: .1, rise: -.6, snow: 1.6, wisp: -.2 };
const deep = Array.from({ length: 70 }, () => ({ x: Math.random() * 3000, y: Math.random() * 3000, z: .12 + Math.random() * .5, ph: Math.random() * 6, s: .4 + Math.random() * 1.2, v: 4 + Math.random() * 12 }));
const tl = (x, y) => { const i = Math.floor(y) * LV.w + Math.floor(x); return Math.min(1, lit[i] * 1.3 + flash[i] * 1.2 * (SET.reduce ? .45 : 1)); };
const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };

function heart(x, y, s, full) {
  ctx.beginPath(); ctx.moveTo(x, y + s * .38);
  ctx.bezierCurveTo(x - s * .7, y - s * .05, x - s * .55, y - s * .65, x, y - s * .25);
  ctx.bezierCurveTo(x + s * .55, y - s * .65, x + s * .7, y - s * .05, x, y + s * .38); ctx.closePath();
  if (full) { ctx.fillStyle = '#ff5a78'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(255,90,120,.45)'; ctx.lineWidth = 2; ctx.stroke(); }
}

/* far-away glowing particles that slide at different speeds as the camera moves; the kind depends on the world */
function drawDeep(cs) {
  const fx = ZONES[LV.zone].fx, vy = FXV[fx];
  for (const p of deep) {
    const x = mod(p.x - cam.x * S * p.z + Math.sin(G.t * p.s + p.ph) * 12, W + 60) - 30;
    const y = mod(p.y - cam.y * S * p.z + G.t * p.v * vy, H + 60) - 30;
    const tw = .5 + .5 * Math.sin(G.t * p.s * 2 + p.ph), a = (.06 + .22 * tw) * (.4 + p.z);
    if (fx === 'spore' || fx === 'mote' || fx === 'rise') { ctx.fillStyle = `rgba(${cs},${a})`; ctx.beginPath(); ctx.arc(x, y, 1 + p.z * (fx === 'spore' ? 4 : 2.4), 0, 7); ctx.fill(); }
    else if (fx === 'glint') { ctx.fillStyle = `rgba(255,255,255,${a * 1.4})`; ctx.save(); ctx.translate(x, y); ctx.rotate(.78 + p.ph); ctx.fillRect(-1.5 - p.z * 2, -1.5 - p.z * 2, 3 + p.z * 4, 3 + p.z * 4); ctx.restore(); }
    else if (fx === 'bubble') { ctx.strokeStyle = `rgba(${cs},${a * 1.6})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 2 + p.z * 7, 0, 7); ctx.stroke(); }
    else if (fx === 'ember') { ctx.fillStyle = `rgba(255,${110 + 80 * tw | 0},50,${a * 2})`; ctx.fillRect(x, y, 2 + p.z * 2, 2 + p.z * 2); }
    else if (fx === 'petal') { ctx.fillStyle = `rgba(${cs},${a * 1.3})`; ctx.beginPath(); ctx.ellipse(x, y, 3 + p.z * 4, 1.6 + p.z * 2, p.ph + G.t * .5, 0, 7); ctx.fill(); }
    else if (fx === 'static') { if (tw > .55) { ctx.fillStyle = `rgba(${cs},${a * 2})`; ctx.fillRect(x, y, 6 + p.z * 14, 1.5); } }
    else if (fx === 'fog') { ctx.fillStyle = `rgba(${cs},${a * .35})`; ctx.beginPath(); ctx.arc(x, y, 18 + p.z * 60, 0, 7); ctx.fill(); }
    else if (fx === 'snow') { ctx.fillStyle = `rgba(255,255,255,${a * 1.5})`; ctx.beginPath(); ctx.arc(x, y, 1 + p.z * 2.6, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = `rgba(${cs},${a * .8})`; ctx.beginPath(); ctx.ellipse(x, y, 2 + p.z * 9, 1 + p.z * 2, p.ph, 0, 7); ctx.fill(); }
  }
}

function drawTiles(v) {
  const { ox, oy, x0, x1, y0, y1, cs, rf } = v, w = LV.w, g = LV.g;
  ctx.lineJoin = 'round';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, l = lit[i], f = flash[i] * rf, m = (SET.memory && mem[i]) ? .1 : 0, a = Math.max(l, m);
    if (a < .012 && f < .012) continue;
    const px = ox + x * S, py = oy + y * S;
    if (g[i] === 1) {
      ctx.fillStyle = `rgba(${cs},${a * .2 + f * .32})`; ctx.fillRect(px, py, S + .5, S + .5);
      const up = y > 0 && g[i - w] === 0, dn = y < LV.h - 1 && g[i + w] === 0, lf = x > 0 && g[i - 1] === 0, rt = x < w - 1 && g[i + 1] === 0;
      if (!(up || dn || lf || rt)) continue;
      ctx.beginPath();
      if (up) { ctx.moveTo(px, py); ctx.lineTo(px + S, py); } if (dn) { ctx.moveTo(px, py + S); ctx.lineTo(px + S, py + S); }
      if (lf) { ctx.moveTo(px, py); ctx.lineTo(px, py + S); } if (rt) { ctx.moveTo(px + S, py); ctx.lineTo(px + S, py + S); }
      ctx.strokeStyle = `rgba(${cs},${Math.min(1, a * .22 + f * .3)})`; ctx.lineWidth = Math.max(5, S / 7); ctx.stroke();
      ctx.strokeStyle = `rgba(${cs},${Math.min(1, a * 1.1 + f)})`; ctx.lineWidth = Math.max(1.5, S / 24); ctx.stroke();
      if (f > .25) { ctx.strokeStyle = `rgba(255,255,255,${f * .55})`; ctx.lineWidth = Math.max(1, S / 40); ctx.stroke(); }
    } else {
      ctx.fillStyle = `rgba(${cs},${a * .07 + f * .24})`; ctx.fillRect(px, py, S + .5, S + .5);
      if (LV.mud[i] && a > .06) { ctx.fillStyle = `rgba(150,120,40,${a * .5})`; ctx.fillRect(px + 1, py + 1, S - 2, S - 2); ctx.fillStyle = `rgba(255,220,120,${a * .35})`; ctx.fillRect(px + S * .25, py + S * .3, 3, 3); ctx.fillRect(px + S * .65, py + S * .65, 3, 3); }
      const hz = LV.hz[i];
      if (hz && a > .1) {
        if (hz === 2) { ctx.fillStyle = `rgba(255,${90 + 50 * Math.sin(G.t * 3 + x)},30,${a * .6 + f * .3})`; ctx.fillRect(px + 1, py + 1, S - 2, S - 2); }
        else { ctx.fillStyle = `rgba(255,80,100,${a * .9})`; for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.moveTo(px + S * (.15 + q * .3), py + S * .85); ctx.lineTo(px + S * (.3 + q * .3), py + S * .3); ctx.lineTo(px + S * (.45 + q * .3), py + S * .85); ctx.fill(); } }
      }
      const fl = LV.fl[i];
      if (fl && a > .1) {
        const cx = px + S / 2, cy = py + S / 2, ph = (G.t * 1.2) % 1;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((fl - 1) * Math.PI / 2); ctx.fillStyle = `rgba(${cs},${a * .8})`;
        for (let q = 0; q < 2; q++) { const o = ((ph + q * .5) % 1 - .5) * S * .7; ctx.beginPath(); ctx.moveTo(o + S * .12, 0); ctx.lineTo(o - S * .08, -S * .17); ctx.lineTo(o - S * .08, S * .17); ctx.fill(); }
        ctx.restore();
      }
    }
  }
}

/* glowing life on the cave walls, a different kind in every world, revealed as the echo reaches it */
function drawDeco(v) {
  const { ox, oy, cs } = v, kind = ZONES[LV.zone].deco, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (const dc of LV.deco) {
    const a = tl(dc.x + .5, dc.y + .5); if (a < .1) continue;
    const bx = ox + (dc.x + .5) * S, by = oy + (dc.y + .5) * S; if (bx < -S || by < -S || bx > W + S || by > H + S) continue;
    const [ux, uy] = DIR[dc.d], u = S * .5 * dc.s, pulse = .75 + .25 * Math.sin(G.t * 2 + dc.ph), ph = dc.ph;
    ctx.save(); ctx.translate(bx + ux * S * .46, by + uy * S * .46); ctx.rotate(Math.atan2(-uy, -ux) + Math.PI / 2);
    const gl = ctx.createRadialGradient(0, -u * .5, 0, 0, -u * .5, u * 1.6); gl.addColorStop(0, `rgba(${cs},${a * .35 * pulse})`); gl.addColorStop(1, `rgba(${cs},0)`);
    ctx.fillStyle = gl; ctx.fillRect(-u * 1.6, -u * 2.1, u * 3.2, u * 3.2);
    ctx.strokeStyle = `rgba(${cs},${a})`; ctx.fillStyle = `rgba(${cs},${a * .7 * pulse})`; ctx.lineWidth = 1.8;
    if (kind === 'shroom') {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * .5); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -u * .5, u * .55, u * .4, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a * .8})`; ctx.beginPath(); ctx.arc(-u * .2, -u * .65, u * .07, 0, 7); ctx.arc(u * .18, -u * .72, u * .06, 0, 7); ctx.fill();
    } else if (kind === 'crystal') {
      [[-.3, .55], [0, .95], [.3, .45]].forEach(c => { ctx.beginPath(); ctx.moveTo(u * (c[0] - .14), 0); ctx.lineTo(u * c[0], -u * c[1]); ctx.lineTo(u * (c[0] + .14), 0); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    } else if (kind === 'rune') {
      ctx.beginPath(); ctx.arc(0, -u * .5, u * .4, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -u * .85); ctx.lineTo(0, -u * .15); ctx.moveTo(-u * .25, -u * .65); ctx.lineTo(u * .25, -u * .35); ctx.stroke();
    } else if (kind === 'flower') {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(u * .15, -u * .35, 0, -u * .6); ctx.stroke();
      for (let q = 0; q < 5; q++) { const an = q / 5 * Math.PI * 2 + G.t * .3; ctx.beginPath(); ctx.ellipse(Math.cos(an) * u * .26, -u * .65 + Math.sin(an) * u * .26, u * .18, u * .1, an, 0, 7); ctx.fill(); }
      ctx.fillStyle = `rgba(255,240,200,${a})`; ctx.beginPath(); ctx.arc(0, -u * .65, u * .09, 0, 7); ctx.fill();
    } else if (kind === 'coral') {
      [[-.25, .55], [0, .85], [.28, .5]].forEach(c => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(u * c[0] * .4, -u * c[1] * .5, u * c[0], -u * c[1]); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${a * (.5 + .5 * Math.sin(G.t * 6 + c[0] * 9 + ph))})`; ctx.beginPath(); ctx.arc(u * c[0], -u * c[1], u * .06, 0, 7); ctx.fill(); });
    } else if (kind === 'egg') {
      ctx.beginPath(); ctx.ellipse(0, -u * .4, u * .3, u * .42, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a * .5 * pulse})`; ctx.beginPath(); ctx.ellipse(0, -u * .4, u * .12, u * .2, 0, 0, 7); ctx.fill();
    } else if (kind === 'crack') {
      ctx.strokeStyle = `rgba(255,${120 + 60 * pulse | 0},50,${a})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u * .12, -u * .3); ctx.lineTo(-u * .1, -u * .55); ctx.lineTo(u * .1, -u * .85); ctx.stroke();
      ctx.fillStyle = `rgba(255,190,90,${a})`; for (let q = 0; q < 2; q++) { const t = (G.t * .8 + q * .5 + ph) % 1; ctx.fillRect(Math.sin(t * 6 + q) * u * .2, -u * (.4 + t * 1.2), 2, 2); }
    } else if (kind === 'reed') {
      for (let q = -1; q <= 1; q++) { const sw = Math.sin(G.t * 1.5 + q + ph) * u * .15; ctx.beginPath(); ctx.moveTo(q * u * .2, 0); ctx.quadraticCurveTo(q * u * .2 + sw, -u * .5, q * u * .2 + sw * 1.6, -u * (.8 + q * .1)); ctx.stroke(); ctx.beginPath(); ctx.ellipse(q * u * .2 + sw * 1.6, -u * (.85 + q * .1), u * .06, u * .13, 0, 0, 7); ctx.fill(); }
    } else if (kind === 'candle') {
      ctx.fillStyle = `rgba(255,250,235,${a * .8})`; ctx.fillRect(-u * .08, -u * .5, u * .16, u * .5);
      const fl = .8 + .2 * Math.sin(G.t * 12 + ph); ctx.fillStyle = `rgba(255,200,100,${a})`; ctx.beginPath(); ctx.ellipse(0, -u * .68, u * .08 * fl, u * .17 * fl, 0, 0, 7); ctx.fill();
    } else if (kind === 'pearl') {
      ctx.beginPath(); ctx.ellipse(0, -u * .3, u * .5, u * .3, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); for (let q = -1; q <= 1; q++) { ctx.beginPath(); ctx.moveTo(q * u * .22, -u * .05); ctx.lineTo(q * u * .3, -u * .45); ctx.stroke(); }
      ctx.fillStyle = `rgba(255,255,255,${a * pulse})`; ctx.beginPath(); ctx.arc(0, -u * .3, u * .12, 0, 7); ctx.fill();
    } else if (kind === 'icicle') {
      [[-.3, .5], [0, .95], [.3, .62]].forEach(c => { ctx.beginPath(); ctx.moveTo(u * (c[0] - .08), 0); ctx.lineTo(u * c[0], -u * c[1]); ctx.lineTo(u * (c[0] + .08), 0); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    } else if (kind === 'lamp') {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * .35); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -u * .5, u * .16, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,230,230,${a * pulse})`; ctx.beginPath(); ctx.arc(0, -u * .5, u * .07, 0, 7); ctx.fill();
    } else if (kind === 'gear') {
      ctx.save(); ctx.translate(0, -u * .5); ctx.rotate(G.t * .5 + ph); ctx.beginPath(); ctx.arc(0, 0, u * .28, 0, 7); ctx.stroke();
      for (let q = 0; q < 8; q++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-u * .05, -u * .42, u * .1, u * .14); } ctx.restore();
    } else if (kind === 'spark') {
      ctx.fillRect(-u * .3, -u * .2, u * .6, u * .2); ctx.strokeRect(-u * .3, -u * .2, u * .6, u * .2);
      ctx.fillStyle = `rgba(255,230,140,${a})`; for (let q = 0; q < 3; q++) { const t = (G.t * 1.3 + q * .33 + ph) % 1; ctx.fillRect(Math.cos(q * 2 + ph) * u * t * .5, -u * (.3 + t * .9), 2, 2); }
    } else { // watching eye
      const blink = Math.sin(G.t * .6 + ph * 3) > .93;
      ctx.beginPath(); ctx.ellipse(0, -u * .45, u * .45, blink ? u * .04 : u * .22, 0, 0, 7); ctx.stroke();
      if (!blink) { ctx.fillStyle = `rgba(255,70,120,${a})`; ctx.beginPath(); ctx.ellipse(0, -u * .45, u * .09, u * .2, 0, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
}

/* resonant crystals: wake one with your echo and it keeps the cave lit around it */
function drawCrystals(v) {
  const { ox, oy, cs } = v;
  for (const k of LV.crystals) {
    const a = k.on ? 1 : tl(k.x + .5, k.y + .5); if (a < .06) continue;
    const sx = ox + (k.x + .5) * S, sy = oy + (k.y + .5) * S; if (sx < -S * 3 || sy < -S * 3 || sx > W + S * 3 || sy > H + S * 3) continue;
    const pulse = k.on ? 1 + .08 * Math.sin(G.t * 3 + k.x) : .8, gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * (k.on ? 2.6 : 1.3));
    gr.addColorStop(0, `rgba(${k.on ? '255,230,160' : cs},${a * (k.on ? .55 : .3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - S * 3, sy - S * 3, S * 6, S * 6);
    ctx.fillStyle = k.on ? `rgba(255,236,170,${a * .8})` : `rgba(${cs},${a * .45})`; ctx.strokeStyle = `rgba(255,255,255,${a * .9})`; ctx.lineWidth = 1.6;
    [[-.2, .34], [0, .55], [.2, .3]].forEach(c => { ctx.beginPath(); ctx.moveTo(sx + S * (c[0] - .09) * pulse, sy + S * .22); ctx.lineTo(sx + S * c[0] * pulse, sy - S * c[1] * pulse + S * .1); ctx.lineTo(sx + S * (c[0] + .09) * pulse, sy + S * .22); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    if (k.on && G.t - k.t < 1.4) { const r = (G.t - k.t) * S * 5; ctx.strokeStyle = `rgba(255,236,170,${Math.max(0, .6 - (G.t - k.t) * .45)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.stroke(); }
  }
}
/* paired doors: step into one and come out of the other */
function drawPortals(v) {
  const { ox, oy } = v;
  for (const p of LV.portals) for (const e of [p.a, p.b]) {
    const a = tl(e.x + .5, e.y + .5); if (a < .06) continue;
    const sx = ox + (e.x + .5) * S, sy = oy + (e.y + .5) * S, hue = (p.k * 83 + 120) % 360;
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 1.1); gr.addColorStop(0, `hsla(${hue},95%,65%,${a * .6})`); gr.addColorStop(1, `hsla(${hue},95%,65%,0)`); ctx.fillStyle = gr; ctx.fillRect(sx - S * 1.2, sy - S * 1.2, S * 2.4, S * 2.4);
    ctx.strokeStyle = `hsla(${hue},95%,75%,${a})`; ctx.lineWidth = 2.5;
    for (let q = 0; q < 3; q++) { const an = G.t * (1.5 + q * .6) * (q % 2 ? -1 : 1); ctx.beginPath(); ctx.arc(sx, sy, S * (.16 + q * .1), an, an + Math.PI * 1.3); ctx.stroke(); }
  }
}
/* the tide: always visible, so you can feel it coming */
function drawTide(v) {
  const T = LV.tide; if (!T) return;
  const fr = tideFront(), lava = T.kind === 'lava', c = lava ? '255,90,40' : '80,120,255', fx = T.dir > 0 ? fr : LV.w - fr, ex = v.ox + fx * S;
  const l = T.dir > 0 ? Math.max(0, v.ox) : Math.max(0, ex), r = T.dir > 0 ? Math.min(W, ex) : Math.min(W, v.ox + LV.w * S);
  if (r > l) { ctx.fillStyle = `rgba(${c},.2)`; ctx.fillRect(l, 0, r - l, H); }
  ctx.strokeStyle = `rgba(${c},.9)`; ctx.lineWidth = 4; ctx.beginPath();
  for (let y = -10; y <= H + 10; y += 12) { const x = ex + Math.sin(y * .05 + G.t * 3) * 5; y < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  const gr = ctx.createLinearGradient(ex - T.dir * 80, 0, ex, 0); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},.35)`); ctx.fillStyle = gr; ctx.fillRect(Math.min(ex, ex - T.dir * 80), 0, 80, H);
}

function drawHearker(e, sx, sy, a) {
  const alert = e.state === 'hunt' && G.t >= e.alertAt, col = alert ? '255,70,100' : e.state === 'search' ? '255,170,90' : '200,120,255', r = S * .34;
  const sw = Math.sin(G.t * 4 + e.x * 3), br = 1 + .07 * Math.sin(G.t * (alert ? 9 : 3) + e.x);
  const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3); gr.addColorStop(0, `rgba(${col},${a * (alert ? .6 : .32)})`); gr.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = gr; ctx.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
  ctx.strokeStyle = `rgba(${col},${a})`; ctx.lineWidth = 2;
  for (let q = 1; q <= 2; q++) { ctx.beginPath(); ctx.arc(sx - r * 1.05, sy - r * .15, r * (.4 + q * .28), Math.PI * .62, Math.PI * 1.38); ctx.stroke(); ctx.beginPath(); ctx.arc(sx + r * 1.05, sy - r * .15, r * (.4 + q * .28), -Math.PI * .38, Math.PI * .38); ctx.stroke(); }
  ctx.fillStyle = `rgba(24,4,30,${a})`; ctx.beginPath(); ctx.ellipse(sx, sy - r * .1, r * .9 * br, r * .85 * br, 0, Math.PI, 0); ctx.lineTo(sx + r * .9, sy + r * .45); ctx.quadraticCurveTo(sx, sy + r * .7, sx - r * .9, sy + r * .45); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let q = -1; q <= 1; q++) { ctx.beginPath(); ctx.moveTo(sx + q * r * .5, sy + r * .55); ctx.quadraticCurveTo(sx + q * r * .5 + sw * r * .35, sy + r * 1.0, sx + q * r * .5 - sw * r * .25, sy + r * 1.45); ctx.stroke(); }
  ctx.fillStyle = `rgba(255,${alert ? 240 : 200},${alert ? 240 : 255},${a})`; ctx.beginPath(); ctx.arc(sx - r * .33, sy - r * .1, r * (alert ? .17 : .12), 0, 7); ctx.arc(sx + r * .33, sy - r * .1, r * (alert ? .17 : .12), 0, 7); ctx.fill();
  if (alert) { const rg = (G.t * 2.2) % 1; ctx.strokeStyle = `rgba(255,70,100,${a * (1 - rg) * .7})`; ctx.beginPath(); ctx.arc(sx, sy, r * (1.4 + rg * 2.6), 0, 7); ctx.stroke(); }
}
function drawMoth(e, sx, sy, a) {
  const hunt = e.state === 'hunt', r = S * .22, fl = Math.sin(G.t * (hunt ? 26 : 12) + e.x * 5), col = hunt ? '255,120,210' : '255,170,230';
  const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4); gr.addColorStop(0, `rgba(${col},${a * (hunt ? .6 : .35)})`); gr.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gr; ctx.fillRect(sx - r * 4, sy - r * 4, r * 8, r * 8);
  ctx.fillStyle = `rgba(${col},${a * .75})`; ctx.strokeStyle = `rgba(255,240,250,${a})`; ctx.lineWidth = 1.5;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx + s * r * .8, sy - r * .1, r * (.9 + .25 * fl), r * .55, s * (.5 + .3 * fl), 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = `rgba(40,10,40,${a})`; ctx.beginPath(); ctx.ellipse(sx, sy, r * .28, r * .6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = `rgba(255,240,250,${a})`; ctx.beginPath(); ctx.moveTo(sx - r * .1, sy - r * .5); ctx.lineTo(sx - r * .4, sy - r); ctx.moveTo(sx + r * .1, sy - r * .5); ctx.lineTo(sx + r * .4, sy - r); ctx.stroke();
}
function drawGiant(e, sx, sy, a) {
  const r = S * .85 * (1 + .05 * Math.sin(G.t * 2)), gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.6);
  gr.addColorStop(0, `rgba(190,70,255,${a * .5})`); gr.addColorStop(1, 'rgba(190,70,255,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - r * 2.6, sy - r * 2.6, r * 5.2, r * 5.2);
  ctx.strokeStyle = `rgba(210,110,255,${a})`; ctx.lineWidth = 3;
  for (let q = 0; q < 9; q++) { const an = q / 9 * Math.PI * 2 + G.t * .4, w1 = Math.sin(G.t * 2 + q) * .35; ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * r * .8, sy + Math.sin(an) * r * .8); ctx.quadraticCurveTo(sx + Math.cos(an + w1) * r * 1.5, sy + Math.sin(an + w1) * r * 1.5, sx + Math.cos(an + w1 * 1.6) * r * 2.1, sy + Math.sin(an + w1 * 1.6) * r * 2.1); ctx.stroke(); }
  ctx.fillStyle = `rgba(30,6,44,${a})`; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = `rgba(255,60,120,${a * (.6 + .4 * Math.sin(G.t * 3))})`; ctx.beginPath(); ctx.ellipse(sx, sy + r * .2, r * .38, r * .16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(255,235,255,${a})`; ctx.beginPath(); ctx.arc(sx - r * .35, sy - r * .25, r * .1, 0, 7); ctx.arc(sx + r * .35, sy - r * .25, r * .1, 0, 7); ctx.fill();
}
function drawPlayer(ox, oy, cs) {
  const sx = ox + P.x * S, sy = oy + P.y * S, spd = Math.hypot(P.vx, P.vy), en = P.en / P.maxen;
  for (const q of P.trail || []) { ctx.fillStyle = `rgba(${cs},${Math.max(0, q.t) * .35})`; ctx.beginPath(); ctx.arc(ox + q.x * S, oy + q.y * S, S * .12 * q.t + 1, 0, 7); ctx.fill(); }
  const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 2.4); gr.addColorStop(0, `rgba(210,255,250,${.26 + .12 * en})`); gr.addColorStop(1, 'rgba(210,255,250,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - S * 2.4, sy - S * 2.4, S * 4.8, S * 4.8);
  if (P.inv > 0 && Math.floor(P.inv * 12) % 2) return;
  const r = S * (.17 + .04 * Math.sin(G.t * 5) * (spd > .5 ? 1 : .5));
  for (let q = 0; q < 2; q++) { const an = G.t * 3 + q * Math.PI; ctx.fillStyle = `rgba(${cs},.9)`; ctx.beginPath(); ctx.arc(sx + Math.cos(an) * r * 1.9, sy + Math.sin(an) * r * 1.9, S * .045, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#eafffb'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
  const lx = spd > .3 ? P.vx / spd : 0, ly = spd > .3 ? P.vy / spd : 0;
  ctx.fillStyle = '#06363a'; ctx.beginPath(); ctx.arc(sx + lx * r * .35 - r * .32, sy + ly * r * .35 - r * .05, r * .14, 0, 7); ctx.arc(sx + lx * r * .35 + r * .32, sy + ly * r * .35 - r * .05, r * .14, 0, 7); ctx.fill();
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Z = ZONES[LV ? LV.zone : 0], cs = Z.col.join(',');
  const bg = ctx.createRadialGradient(W / 2, H * .5, 0, W / 2, H * .5, Math.max(W, H) * .75);
  bg.addColorStop(0, `rgb(${Z.bg.map(c => Math.min(255, c * 2.4) | 0)})`); bg.addColorStop(1, `rgb(${Z.bg})`);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  if (!LV) return;
  const rf = SET.reduce ? .45 : 1, w = LV.w, jx = shake > 0 ? (Math.random() - .5) * shake * 16 : 0, jy = shake > 0 ? (Math.random() - .5) * shake * 16 : 0;
  const ox = W / 2 - cam.x * S + jx, oy = H / 2 - cam.y * S + jy;
  const v = { ox, oy, cs, rf, x0: Math.max(0, Math.floor(cam.x - W / 2 / S) - 1), x1: Math.min(w - 1, Math.ceil(cam.x + W / 2 / S) + 1), y0: Math.max(0, Math.floor(cam.y - H / 2 / S) - 1), y1: Math.min(LV.h - 1, Math.ceil(cam.y + H / 2 / S) + 1) };
  ctx.save(); ctx.lineCap = 'round';
  if (G.punch > 0) { const z = 1 + .035 * G.punch * G.punch; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
  ctx.globalCompositeOperation = 'lighter';
  drawDeep(cs); drawTiles(v); drawTide(v); drawDeco(v); drawCrystals(v); drawPortals(v);
  const open = P && P.relics !== undefined && gateOpen();
  { // the gate, or the Heart Bell
    const ex = ox + (LV.exit.x + .5) * S, ey = oy + (LV.exit.y + .5) * S, a = Math.max(tl(LV.exit.x + .5, LV.exit.y + .5), open ? .55 + .2 * Math.sin(G.t * 3) : 0);
    if (a > .03 && ex > -S * 4 && ey > -S * 4 && ex < W + S * 4 && ey < H + S * 4) {
      const final = G.L === FINAL, c = open ? '255,220,120' : cs, gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, S * (open ? 2.4 : 1.2));
      gr.addColorStop(0, `rgba(${c},${a * .8})`); gr.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = gr; ctx.fillRect(ex - S * 3, ey - S * 3, S * 6, S * 6);
      ctx.strokeStyle = `rgba(${c},${a})`; ctx.lineWidth = 3;
      if (final) { ctx.beginPath(); ctx.arc(ex, ey - S * .05, S * .3, Math.PI, 0); ctx.lineTo(ex + S * .36, ey + S * .28); ctx.lineTo(ex - S * .36, ey + S * .28); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, ey + S * .36, S * .07, 0, 7); ctx.stroke(); }
      else { for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(ex, ey, S * (.18 + q * .12) + Math.sin(G.t * 3 + q) * S * .03, 0, 7); ctx.stroke(); } }
    }
  }
  for (const it of items) {
    if (it.got) continue;
    const a = tl(it.x, it.y); if (a < .05) continue;
    const sx = ox + it.x * S, sy = oy + it.y * S + Math.sin(G.t * 3 + it.x) * S * .05;
    const col = it.k === 'relic' ? '255,214,110' : it.k === 'orb' ? '120,230,255' : it.k === 'heart' ? '255,90,120' : '190,170,255';
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .8); gr.addColorStop(0, `rgba(${col},${a * .5})`); gr.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gr; ctx.fillRect(sx - S, sy - S, S * 2, S * 2);
    ctx.save(); ctx.translate(sx, sy);
    if (it.k === 'relic') { ctx.fillStyle = `rgba(255,214,110,${a})`; ctx.strokeStyle = `rgba(255,245,200,${a})`; ctx.lineWidth = 2; ctx.rotate(Math.sin(G.t * 2) * .12); ctx.beginPath(); ctx.moveTo(0, -S * .3); ctx.lineTo(S * .2, 0); ctx.lineTo(0, S * .3); ctx.lineTo(-S * .2, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (it.k === 'orb') { ctx.fillStyle = `rgba(150,240,255,${a})`; ctx.beginPath(); ctx.arc(0, 0, S * .13, 0, 7); ctx.fill(); }
    else if (it.k === 'heart') { ctx.globalAlpha = a; heart(0, 0, S * .4, true); }
    else { ctx.fillStyle = `rgba(210,190,255,${a})`; ctx.rotate(.78); ctx.fillRect(-S * .11, -S * .11, S * .22, S * .22); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const f of flares) {
    const sx = ox + f.x * S, sy = oy + f.y * S, a = Math.min(1, f.t / 3), gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 3.5);
    gr.addColorStop(0, `rgba(255,200,120,${.5 * a})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - S * 4, sy - S * 4, S * 8, S * 8);
    ctx.fillStyle = `rgba(255,235,180,${a})`; ctx.beginPath(); ctx.arc(sx, sy, S * .1 + Math.sin(G.t * 20) * S * .015, 0, 7); ctx.fill();
  }
  for (const e of ents) {
    const a = tl(e.x, e.y); if (a < .08) continue;
    const sx = ox + e.x * S, sy = oy + e.y * S;
    ctx.globalCompositeOperation = 'source-over'; if (e.t === 'G') drawGiant(e, sx, sy, a); else if (e.t === 'M') drawMoth(e, sx, sy, a); else drawHearker(e, sx, sy, a);
    ctx.globalCompositeOperation = 'lighter';
  }
  ctx.globalCompositeOperation = 'source-over';
  if (P && G.state !== 'title') {
    ctx.globalCompositeOperation = 'lighter'; drawPlayer(ox, oy, cs); ctx.globalCompositeOperation = 'source-over';
    for (const p of pings) { const r = (G.t - p.t0) * p.speed * S; if (r < S * 18) { ctx.strokeStyle = `rgba(${cs},${Math.max(0, .26 - r / (S * 64))})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ox + p.x * S, oy + p.y * S, r, 0, 7); ctx.stroke(); } }
  }
  ctx.restore();
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .28, W / 2, H / 2, Math.max(W, H) * .78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (G.jam && G.state === 'play') drawStatic();
  if (P && G.state === 'play') dangerSense();
  if (G.red > 0) { ctx.fillStyle = `rgba(255,30,60,${Math.min(.4, G.red * .4) * rf})`; ctx.fillRect(0, 0, W, H); }
  if (P && G.state !== 'title') drawHud(v);
  if (G.chapter > 0 && G.state === 'play') drawChapter(cs);
  if (G.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, W, H); }
}

function drawStatic() {
  ctx.fillStyle = 'rgba(190,230,255,.07)'; ctx.fillRect(0, 0, W, H);
  const n = SET.reduce ? 6 : 28;
  for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(220,245,255,${.06 + Math.random() * .14})`; ctx.fillRect(Math.random() * W * .5, Math.random() * H, W * (.2 + Math.random() * .6), 1 + Math.random() * 3); }
}
/* a red glow on the edge of the screen shows which way danger is, even when you cannot see it */
function dangerSense() {
  let nd = 99, ne = null;
  for (const e of ents) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < nd) { nd = d; ne = e; } }
  if (!ne || nd > 10) return;
  const ang = Math.atan2(ne.y - P.y, ne.x - P.x), k = 1 - nd / 10, ex = W / 2 + Math.cos(ang) * W * .6, ey = H / 2 + Math.sin(ang) * H * .6, R = Math.max(W, H) * .4;
  const gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, R); gr.addColorStop(0, `rgba(255,40,70,${(.22 + .12 * Math.sin(G.t * 6)) * k})`); gr.addColorStop(1, 'rgba(255,40,70,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}
function drawChapter(cs) {
  const u = Math.max(.85, Math.min(1.6, Math.min(W, H) / 560)), t = G.chapter, a = Math.min(1, t / .8, (3.8 - t) / .7), Z = ZONES[LV.zone];
  const sub = G.L === FINAL ? 'Find the relics, then ring the Heart Bell' : LV.need ? `Find ${LV.relics.length} relics and wake ${LV.need} crystals, then the gate` : `Find ${LV.relics.length} relics, then the gate`;
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.fillStyle = `rgb(${cs})`;
  ctx.font = `600 ${12 * u}px system-ui,sans-serif`; ctx.fillText(`WORLD ${ROMAN[LV.zone]}  \u00B7  LEVEL ${G.L + 1} OF ${TOTAL}`, W / 2, H * .36);
  ctx.font = `700 ${Math.min(36 * u, W / 15)}px system-ui,sans-serif`; ctx.fillStyle = '#fff'; ctx.shadowColor = `rgb(${cs})`; ctx.shadowBlur = 24;
  ctx.fillText(Z.name.toUpperCase().split('').join(' '), W / 2, H * .36 + 42 * u); ctx.shadowBlur = 0;
  ctx.font = `${14 * u}px system-ui,sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(sub, W / 2, H * .36 + 70 * u);
  if (LV.mod.name) { ctx.fillStyle = `rgb(${cs})`; ctx.fillText(LV.mod.name, W / 2, H * .36 + 94 * u); }
  ctx.restore();
}
function drawHud(v) {
  const { ox, oy, cs } = v, u = Math.max(.85, Math.min(1.6, Math.min(W, H) / 560)), pad = 16 * u, top = Math.max(pad, 10);
  ctx.shadowColor = '#ff5a78'; ctx.shadowBlur = 10 * u;
  for (let i = 0; i < P.maxhp; i++) heart(pad + 12 * u + i * 26 * u, top + 12 * u, 13 * u, i < P.hp);
  ctx.shadowBlur = 0;
  const bw = 120 * u, by = top + 32 * u, low = P.en < 34;
  rr(pad, by, bw, 8 * u, 4 * u); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
  if (P.en > 0) { rr(pad, by, Math.max(8 * u, bw * P.en / P.maxen), 8 * u, 4 * u); ctx.fillStyle = low ? `rgba(255,138,90,${.6 + .4 * Math.sin(G.t * 10)})` : `rgb(${cs})`; ctx.shadowColor = `rgb(${cs})`; ctx.shadowBlur = low ? 0 : 8 * u; ctx.fill(); ctx.shadowBlur = 0; }
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(pad + bw * 34 / P.maxen, by - 2 * u, 1.5, 12 * u);
  ctx.font = `${11 * u}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(`ECHO   \u00B7   flares ${P.flares}`, pad, by + 24 * u);
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(`${ZONES[LV.zone].name}  \u00B7  level ${G.L + 1}`, W / 2, top + 14 * u);
  for (let i = 0; i < LV.relics.length; i++) { const x = W / 2 + (i - (LV.relics.length - 1) / 2) * 24 * u, y = top + 36 * u; ctx.fillStyle = i < P.relics ? '#ffd66e' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x, y - 8 * u); ctx.lineTo(x + 6 * u, y); ctx.lineTo(x, y + 8 * u); ctx.lineTo(x - 6 * u, y); ctx.closePath(); ctx.fill(); }
  if (LV.crystals.length) { ctx.fillStyle = LV.need && G.crystals < LV.need ? 'rgba(255,200,120,.95)' : 'rgba(255,236,170,.75)'; ctx.fillText(LV.need ? `crystals ${G.crystals}/${LV.need} needed (${LV.crystals.length} in the cave)` : `crystals ${G.crystals}/${LV.crystals.length}`, W / 2, top + 58 * u); }
  if (G.state !== 'play') return;
  let ty = top + 78 * u; ctx.font = `600 ${12 * u}px system-ui,sans-serif`;
  if (LV.stat) { const j = G.jam; if (j || G.jamWarn < 4) { ctx.fillStyle = j ? 'rgba(190,230,255,.95)' : `rgba(255,220,120,${.6 + .4 * Math.sin(G.t * 10)})`; ctx.fillText(j ? 'STATIC: echo jammed' : `static in ${Math.ceil(G.jamWarn)}`, W / 2, ty); ty += 16 * u; } }
  if (LV.tide) { const pp = LV.tide.dir > 0 ? P.x : LV.w - P.x, gap = pp - tideFront(); if (gap < 8) { ctx.fillStyle = `rgba(255,120,120,${.6 + .4 * Math.sin(G.t * 9)})`; ctx.fillText(gap < 0 ? 'THE TIDE HAS YOU. RUN!' : 'THE TIDE IS CLOSE', W / 2, ty); ty += 16 * u; } }
  if (G.wind) { const wa = Math.atan2(G.wind[1], G.wind[0]), wm = Math.hypot(G.wind[0], G.wind[1]); ctx.save(); ctx.translate(W / 2, ty + 6 * u); ctx.rotate(wa); ctx.strokeStyle = `rgba(215,240,255,${.4 + wm * .3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12 * u, 0); ctx.lineTo(12 * u, 0); ctx.lineTo(7 * u, -4 * u); ctx.moveTo(12 * u, 0); ctx.lineTo(7 * u, 4 * u); ctx.stroke(); ctx.restore(); }
  if (gateOpen()) {
    const ex = ox + (LV.exit.x + .5) * S, ey = oy + (LV.exit.y + .5) * S;
    if (ex < 0 || ey < 0 || ex > W || ey > H) {
      const ang = Math.atan2(ey - H / 2, ex - W / 2), rx = W / 2 - 34, ry = H / 2 - 34, kk = Math.min(rx / (Math.abs(Math.cos(ang)) || 1e-6), ry / (Math.abs(Math.sin(ang)) || 1e-6));
      ctx.save(); ctx.translate(W / 2 + Math.cos(ang) * kk, H / 2 + Math.sin(ang) * kk); ctx.rotate(ang); ctx.fillStyle = `rgba(255,214,110,${.7 + .3 * Math.sin(G.t * 5)})`;
      ctx.beginPath(); ctx.moveTo(14 * u, 0); ctx.lineTo(-10 * u, -10 * u); ctx.lineTo(-5 * u, 0); ctx.lineTo(-10 * u, 10 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  if (IN.stick) {
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(IN.stick.x, IN.stick.y, 52, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(IN.stick.x + IN.stick.dx * 52, IN.stick.y + IN.stick.dy * 52, 22, 0, 7); ctx.fill();
  }
  if (G.msgT > 0) {
    ctx.globalAlpha = Math.min(1, G.msgT); ctx.font = `${15 * u}px system-ui,sans-serif`; ctx.textAlign = 'center';
    const words = G.msg.split(' '), lines = []; let ln = '';
    words.forEach(wd => { const t = ln ? ln + ' ' + wd : wd; if (ctx.measureText(t).width > Math.min(W - 60, 500 * u)) { lines.push(ln); ln = wd; } else ln = t; });
    lines.push(ln); const mw = Math.max(...lines.map(t => ctx.measureText(t).width)) + 32 * u, mh = lines.length * 21 * u + 18 * u, y0 = H * .72;
    rr(W / 2 - mw / 2, y0 - 22 * u, mw, mh, 14 * u); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.strokeStyle = `rgba(${cs},.35)`; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#fff'; lines.forEach((t, i) => ctx.fillText(t, W / 2, y0 + i * 21 * u)); ctx.globalAlpha = 1;
  }
  if (G.hint > 0 && !IN.touch) {
    ctx.globalAlpha = Math.min(1, G.hint / 3) * .6; ctx.font = `${12 * u}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText('WASD / arrows move   SPACE ping   Q whisper   E flare   SHIFT sneak   F fullscreen', pad, H - pad); ctx.globalAlpha = 1;
  }
}
