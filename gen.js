'use strict';
/* 15 worlds x 6 levels = 90 levels. Every level is built from a fixed seed. */
const PER = 6, TOTAL = 90, FINAL = 89;
const Zn = o => Object.assign({ lis: 2, haz: 0, flow: 0, ice: 0, ping: 1, giant: 0, moth: 0, stat: 0, portals: 0, tide: 0, mud: 0, wind: 0, dark: 0, need: 0, cr: 5 }, o);
const ZONES = [
  Zn({ name: 'Whispering Caves', col: [96, 235, 205], bg: [3, 12, 15], deco: 'shroom', fx: 'spore', intro: 'Soft stone and cold water. The Stillness is thin here, but something is already listening.' }),
  Zn({ name: 'Glass Grotto', col: [130, 195, 255], bg: [3, 8, 20], deco: 'crystal', fx: 'glint', ice: 1, haz: 1, ping: 1.2, lis: 3, intro: 'The floor is ice and the walls are glass. Sound travels far here, and so do you. Slide carefully.' }),
  Zn({ name: 'Drowned Ruins', col: [255, 214, 120], bg: [14, 9, 3], deco: 'rune', fx: 'bubble', flow: 6, haz: 1, lis: 3, intro: 'A sunken city. Old rivers still run through the streets and they will carry you where they want.' }),
  Zn({ name: 'Moth Gardens', col: [255, 125, 205], bg: [16, 4, 14], deco: 'flower', fx: 'petal', moth: 2, lis: 1, intro: 'Flowers that glow like lanterns. The moths here cannot hear you. They follow light, even yours.' }),
  Zn({ name: 'Static Reef', col: [150, 235, 255], bg: [2, 10, 18], deco: 'coral', fx: 'static', stat: [24, 5], lis: 3, haz: 1, intro: 'A reef full of crackling coral. Every few moments a storm of static jams your echo. Learn its rhythm.' }),
  Zn({ name: 'Portal Warrens', col: [130, 240, 120], bg: [4, 14, 5], deco: 'egg', fx: 'mote', portals: 1, lis: 3, intro: 'A warren folded over itself. Glowing doors come in pairs: step into one and you come out of the other.' }),
  Zn({ name: 'Ember Veins', col: [255, 130, 80], bg: [16, 5, 2], deco: 'crack', fx: 'ember', haz: 2, lis: 4, intro: 'Rivers of fire hide in the dark. You will only see them when your echo touches them.' }),
  Zn({ name: 'Mire of Murmurs', col: [200, 215, 90], bg: [10, 11, 3], deco: 'reed', fx: 'fog', mud: 1, ping: .75, lis: 3, cr: 6, intro: 'Thick mud slows your steps and swallows your echo. Crystals are more common here. Use them.' }),
  Zn({ name: 'Cathedral of Echoes', col: [255, 245, 225], bg: [12, 10, 8], deco: 'candle', fx: 'rise', ping: 1.5, lis: 4, intro: 'Vaulted halls where every ping becomes a choir. You see far, but your sound travels far too.' }),
  Zn({ name: 'Tidal Vaults', col: [140, 150, 255], bg: [4, 4, 18], deco: 'pearl', fx: 'bubble', tide: { speed: .4, kind: 'water' }, lis: 3, intro: 'The sea is coming back. A wall of water follows you through the vaults. Keep ahead of it.' }),
  Zn({ name: 'Windfall Peaks', col: [215, 240, 255], bg: [6, 12, 18], deco: 'icicle', fx: 'snow', wind: 1, ice: .5, lis: 3, intro: 'A wind that never stops pushes you across slick stone. Its direction slowly turns.' }),
  Zn({ name: 'Pitch Depths', col: [255, 85, 120], bg: [14, 2, 6], deco: 'lamp', fx: 'wisp', dark: 1, cr: 7, lis: 4, haz: 1, intro: 'Here even your own glow fails. Only your echo and the crystals show the way.' }),
  Zn({ name: 'Clockwork Deep', col: [235, 150, 90], bg: [14, 8, 3], deco: 'gear', fx: 'rise', need: 3, lis: 3, cr: 6, stat: [28, 4], intro: 'Brass gates turn only when enough crystals have sung. Wake them before you try the door.' }),
  Zn({ name: 'Forge of Echoes', col: [255, 236, 140], bg: [16, 10, 2], deco: 'spark', fx: 'ember', tide: { speed: .48, kind: 'lava' }, haz: 2, lis: 3, intro: 'Molten rock rises behind you and does not stop. Forge ahead. Never behind.' }),
  Zn({ name: 'The Hollow', col: [200, 130, 255], bg: [9, 3, 16], deco: 'eye', fx: 'wisp', giant: 2, lis: 4, haz: 1, intro: 'The heart of the Stillness. The Bell is close. So is the thing that swallowed the sound.' })
];
const MODS = [
  { k: 'none', name: '' },
  { k: 'swift', name: 'Twist: swift Hearkers' },
  { k: 'deaf', name: 'Twist: footsteps are silent here' },
  { k: 'rich', name: 'Twist: a rich cave, more crystals' },
  { k: 'dim', name: 'Twist: your light is dim' },
  { k: 'wary', name: 'Twist: wary Hearkers hear farther' }
];
const STORY = {
  intro: 'Long ago the Deep rang with bells. Then the Stillness came and swallowed every sound, and with the sound went the light. You are Oli, the last spark of an echo. Your voice can show the world, but every call is heard by what hunts in the dark. Find the Heart Bell. Ring it. Bring the sound home.',
  ending: 'The Bell rang, and the sound rolled through every cave. The Stillness broke like glass. Far above, for the first time in a hundred years, someone heard a bird sing. Oli faded into the echo, and the echo stayed.'
};
const LORE = [
  'A bell chime, trapped in stone: "Do not shout. It listens for shouting."',
  'Scratched on a wall: "Whisper when you can. Walk softly when you cannot."',
  'Frozen in glass: "Ice carries a voice twice as far. Mind the edges."',
  'A diary page: "The Hearkers are blind. They only follow sound. Be quiet and they wander."',
  'A sailor\'s note: "The rivers push. Use them, or fight them, but do not ignore them."',
  'Carved in gold: "Our city rang so loud that the Stillness came to see what we were."',
  'Pressed between petals: "The moths do not hear. They follow light. Even a kind light."',
  'A gardener\'s tag: "Do not rest in the glow. Something will come to warm itself."',
  'A crackling note: "The reef sings static at night. No echo can live in it."',
  'Written in salt: "Count the storm. It always comes back on time."',
  'Scratched in a burrow: "The warren is one tunnel folded over itself."',
  'A child\'s map: "Glowing doors take you far. Glowing doors take you back."',
  'A burnt page: "Fire does not make sound. Fire does not forgive."',
  'Heat-cracked stone: "The lava sleeps. Your echo wakes its colour, not the lava."',
  'Mud-stained paper: "The mire swallows sound. Shout twice as hard, hear half as far."',
  'A lullaby, written down: "Slow is a kind of quiet."',
  'Etched above a door: "Here every whisper becomes a choir."',
  'A choirmaster\'s note: "Sing once. The walls do the rest, and so do the hunters."',
  'A tide chart: "The sea comes back every hour. Do not be where it lands."',
  'Pearl-white scrawl: "Run ahead of the water, not away from it."',
  'A climber\'s note: "The wind speaks in one direction at a time. Learn to lean."',
  'Frost on a stone: "High places hear more. High places are heard."',
  'Written in no light at all: "Here your own glow is gone. Trust your echo."',
  'Scratched by feel: "Crystals here are the only stars."',
  'A brass plate: "The gate turns only when enough bells have sung."',
  'Gear-oil note: "Wake the crystals first. The clock listens to them."',
  'Ash on an anvil: "The lava rises to meet anyone who waits."',
  'A smith\'s last words: "Forge ahead. Never behind."',
  'Black glass: "The Giant does not hunt you. It hunts the sound you make."',
  'The last shard: "You were never the silence, Oli. You were always the echo."'
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function bfsSteps(g, w, h, start, blocked) {
  const d = new Int32Array(w * h).fill(-1), q = [start]; d[start] = 0;
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx; if (g[ni] === 1 || d[ni] >= 0 || (blocked && blocked[ni])) continue;
      d[ni] = d[i] + 1; q.push(ni);
    }
  }
  return d;
}

function genLevel(L, diff) {
  const zi = Math.floor(L / PER), sub = L % PER, Z = ZONES[zi], mod = MODS[(L * 5 + 3) % MODS.length];
  for (let attempt = 0; attempt < 90; attempt++) {
    const style = attempt >= 45 ? 0 : (L * 7 + zi) % 4;   // 0 normal, 1 open caverns, 2 tight tunnels, 3 chambers
    const fillP = [.46, .41, .50, .44][style], iters = [5, 5, 4, 6][style], minOpen = [.30, .34, .24, .28][style];
    const r = rng(L * 7919 + 101 + attempt * 31), w = 40 + zi * 2 + sub * 3, h = 28 + Math.floor(zi * 1.1) + sub * 2, N = w * h;
    let g = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (x === 0 || y === 0 || x === w - 1 || y === h - 1 || r() < fillP) ? 1 : 0;
    for (let it = 0; it < iters; it++) {
      const n = new Uint8Array(N);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { n[y * w + x] = 1; continue; }
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && g[(y + dy) * w + x + dx] === 1) c++;
        n[y * w + x] = c >= 5 ? 1 : 0;
      }
      g = n;
    }
    const comp = new Int32Array(N).fill(-1), sizes = [];
    for (let s = 0; s < N; s++) {
      if (g[s] === 1 || comp[s] >= 0) continue;
      const id = sizes.length, st = [s]; comp[s] = id; let cnt = 0;
      while (st.length) {
        const i = st.pop(); cnt++; const x = i % w, y = (i / w) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = (y + dy) * w + x + dx; if (g[ni] === 0 && comp[ni] < 0) { comp[ni] = id; st.push(ni); } }
      }
      sizes.push(cnt);
    }
    if (!sizes.length) continue;
    const best = sizes.indexOf(Math.max(...sizes));
    for (let i = 0; i < N; i++) if (g[i] === 0 && comp[i] !== best) g[i] = 1;
    const opens = []; for (let i = 0; i < N; i++) if (g[i] === 0) opens.push(i);
    if (opens.length < N * minOpen) continue;
    const pickRand = () => opens[Math.floor(r() * opens.length)];
    const start = pickRand(), ds = bfsSteps(g, w, h, start);
    let exit = start; for (const i of opens) if (ds[i] > ds[exit]) exit = i;
    if (ds[exit] < 24) continue;
    const xy = i => ({ x: i % w, y: (i / w) | 0 }), eu = (a, b) => Math.hypot(a % w - b % w, ((a / w) | 0) - ((b / w) | 0));
    // a rising tide sweeps from the start towards the exit, so everything must lie ahead of it
    let tide = null, proj = () => 0;
    if (Z.tide) {
      const dir = exit % w >= start % w ? 1 : -1; if (Math.abs(exit % w - start % w) < 16) continue;
      proj = i => dir > 0 ? i % w : w - 1 - (i % w);
      tide = { dir, f0: proj(start) - 9, speed: Z.tide.speed + sub * .04, kind: Z.tide.kind };
    }
    const K = Math.min(5, [2, 2, 3, 3, 3, 4][sub] + (zi >= 9 ? 1 : 0)), relics = [];
    for (let tries = 0; tries < 1200 && relics.length < K; tries++) {
      const i = pickRand();
      if (ds[i] < 10 || eu(i, exit) < 8 || relics.some(q => eu(q, i) < 11) || (tide && proj(i) < proj(start) + 5)) continue;
      relics.push(i);
    }
    if (relics.length < K) continue;
    const taken = [start, exit, ...relics];
    const free = (i, d) => ds[i] >= d && !taken.some(q => eu(q, i) < 2.5);
    let shard = -1;
    for (let tries = 0; tries < 600 && shard < 0; tries++) {
      const i = pickRand(); if (!free(i, 8) || (tide && proj(i) < proj(start) + 3)) continue;
      const x = i % w, y = (i / w) | 0; let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g[(y + dy) * w + x + dx] === 1) c++;
      if (c >= 5) shard = i;
    }
    if (shard >= 0) taken.push(shard);
    const orbs = [], hearts = [], nOrb = 3 + (mod.k === 'rich' ? 1 : 0);
    for (let tries = 0; tries < 400 && orbs.length < nOrb; tries++) { const i = pickRand(); if (free(i, 6) && !orbs.includes(i) && !(tide && proj(i) < proj(start) + 2)) { orbs.push(i); taken.push(i); } }
    if (sub % 2 === 1) for (let tries = 0; tries < 400 && !hearts.length; tries++) { const i = pickRand(); if (free(i, 10) && !(tide && proj(i) < proj(start) + 3)) { hearts.push(i); taken.push(i); } }
    // creatures
    const enemies = [], nL = Math.max(1, Math.round((Z.lis + Math.floor(sub / 2) + Math.floor(zi / 5)) * diff.en));
    for (let tries = 0; tries < 1500 && enemies.length < nL; tries++) {
      const i = pickRand(); if (ds[i] < 16 || enemies.some(e => eu(e.i, i) < 8)) continue;
      enemies.push({ t: 'L', i, ...xy(i) });
    }
    if (Z.moth) {
      const nM = Math.max(1, Math.round((Z.moth + Math.floor(sub / 2)) * diff.en));
      for (let tries = 0, k = 0; tries < 1500 && k < nM; tries++) { const i = pickRand(); if (ds[i] < 14 || enemies.some(e => eu(e.i, i) < 7)) continue; enemies.push({ t: 'M', i, ...xy(i) }); k++; }
    }
    if (Z.giant && sub >= 2) {
      const nG = sub >= 4 && Z.giant >= 2 ? 2 : 1;
      for (let tries = 0, k = 0; tries < 2500 && k < nG; tries++) { const i = pickRand(); if (ds[i] >= 22 && enemies.every(e => eu(e.i, i) > 8)) { enemies.push({ t: 'G', i, ...xy(i), final: L === FINAL && k === 0 }); k++; } }
    }
    // hazards (1 spikes, 2 lava) with a safety check that every goal stays reachable
    const hz = new Uint8Array(N), clusters = [];
    if (Z.haz) {
      const kind = Z.haz, count = kind === 2 ? 12 + sub * 3 : 7 + sub * 2;
      for (let c = 0; c < count; c++) {
        const i = pickRand(); if (ds[i] < 7 || taken.some(q => eu(q, i) < 3)) continue;
        const cl = [i]; if (r() < .6) { const j = i + (r() < .5 ? 1 : w); if (g[j] === 0) cl.push(j); }
        cl.forEach(j => { hz[j] = kind; }); clusters.push(cl);
      }
      const reach = () => { const d2 = bfsSteps(g, w, h, start, hz); return d2[exit] >= 0 && relics.every(q => d2[q] >= 0) && (shard < 0 || d2[shard] >= 0); };
      while (!reach() && clusters.length) clusters.pop().forEach(j => { hz[j] = 0; });
    }
    // river currents: 1 right, 2 down, 3 left, 4 up
    const fl = new Uint8Array(N);
    for (let p = 0; p < (Z.flow ? Z.flow + sub : 0); p++) {
      const i = pickRand(); if (ds[i] < 5 || taken.some(q => eu(q, i) < 3)) continue;
      const dir = Math.floor(r() * 4), dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir], len = 4 + Math.floor(r() * 4);
      for (let k = 0; k < len; k++) {
        const x = i % w + dx * k, y = ((i / w) | 0) + dy * k, j = y * w + x;
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || g[j] === 1 || hz[j]) break;
        fl[j] = dir + 1;
      }
    }
    // mud patches slow you down
    const mud = new Uint8Array(N);
    for (let p = 0; p < (Z.mud ? 6 + sub * 2 : 0); p++) {
      const i = pickRand(); if (ds[i] < 4 || taken.some(q => eu(q, i) < 3)) continue;
      const cx = i % w, cy = (i / w) | 0, rad = 1.5 + r() * 1.2;
      for (let y = Math.max(1, Math.floor(cy - rad)); y <= Math.min(h - 2, Math.ceil(cy + rad)); y++) for (let x = Math.max(1, Math.floor(cx - rad)); x <= Math.min(w - 2, Math.ceil(cx + rad)); x++) if (g[y * w + x] === 0 && !hz[y * w + x] && Math.hypot(x - cx, y - cy) <= rad) mud[y * w + x] = 1;
    }
    // portal pairs
    const portals = [];
    if (Z.portals) {
      const want = Z.portals + Math.floor(sub / 2);
      for (let tries = 0; tries < 2500 && portals.length < want; tries++) {
        const a = pickRand(), b = pickRand();
        if (ds[a] < 5 || ds[b] < 5 || eu(a, b) < 14 || hz[a] || hz[b] || taken.some(q => eu(q, a) < 3 || eu(q, b) < 3)) continue;
        portals.push({ a, b }); taken.push(a, b);
      }
      if (!portals.length) continue;
    }
    const cr = Math.max(3, Math.min(7, Z.cr + (mod.k === 'rich' ? 2 : 0) - (mod.k === 'deaf' ? 1 : 0)));
    return { w, h, g, hz, fl, mud, zone: zi, sub, style, mod, cr, need: Z.need ? Math.min(cr - 1, Z.need + (sub >= 3 ? 1 : 0)) : 0, tide,
      stat: Z.stat ? { period: Z.stat[0] - sub, dur: Z.stat[1] + (sub > 2 ? 1 : 0) } : null,
      portals: portals.map(p => ({ a: xy(p.a), b: xy(p.b) })), start: xy(start), exit: xy(exit), relics: relics.map(xy), shard: shard >= 0 ? xy(shard) : null,
      orbs: orbs.map(xy), hearts: hearts.map(xy), enemies, par: ds[exit] };
  }
  throw new Error('Could not build level ' + L);
}
