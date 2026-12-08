'use strict';
/* Zones, story text and the cave generator. Every level is built from a fixed seed. */
const ZONES = [
  { name: 'Whispering Caves', col: [96, 235, 205], bg: [3, 12, 15], size: [44, 30], lis: 2, haz: 0, flow: 0, ice: 0, ping: 1, giant: 0,
    intro: 'Soft stone and cold water. The Stillness is thin here, but something is already listening.' },
  { name: 'Glass Grotto', col: [130, 195, 255], bg: [3, 8, 20], size: [50, 34], lis: 3, haz: 1, flow: 0, ice: 1, ping: 1.2, giant: 0,
    intro: 'The floor is ice and the walls are glass. Sound travels far here, and so do you. Slide carefully.' },
  { name: 'Drowned Ruins', col: [255, 214, 120], bg: [14, 9, 3], size: [54, 36], lis: 3, haz: 1, flow: 6, ice: 0, ping: 1, giant: 0,
    intro: 'A sunken city. Old rivers still run through the streets and they will carry you where they want.' },
  { name: 'Ember Veins', col: [255, 130, 80], bg: [16, 5, 2], size: [58, 38], lis: 4, haz: 2, flow: 0, ice: 0, ping: 1, giant: 0,
    intro: 'Rivers of fire hide in the dark. You will only see them when your echo touches them.' },
  { name: 'The Hollow', col: [200, 130, 255], bg: [9, 3, 16], size: [62, 42], lis: 4, haz: 1, flow: 0, ice: 0, ping: 1, giant: 1,
    intro: 'The heart of the Stillness. The Bell is close. So is the thing that swallowed the sound.' }
];
const STORY = {
  intro: 'Long ago the Deep rang with bells. Then the Stillness came and swallowed every sound, and with the sound went the light. You are Oli, the last spark of an echo. Your voice can show the world, but every call is heard by what hunts in the dark. Find the Heart Bell. Ring it. Bring the sound home.',
  ending: 'The Bell rang, and the sound rolled through every cave. The Stillness broke like glass. Far above, for the first time in a hundred years, someone heard a bird sing. Oli faded into the echo, and the echo stayed.'
};
const LORE = [
  'A bell chime, trapped in stone: "Do not shout. It listens for shouting."',
  'Scratched on a wall: "Whisper when you can. Walk softly when you cannot."',
  'A diary page: "The Hearkers are blind. They only follow sound. Be quiet and they wander."',
  'Frozen in glass: "Ice carries a voice twice as far. Mind the edges."',
  'A sailor\'s note: "The rivers push. Use them, or fight them, but do not ignore them."',
  'A map scrap: "Three relics wake the gate. The gate does not wake for the greedy."',
  'Carved in gold: "Our city rang so loud that the Stillness came to see what we were."',
  'Whispered by the water: "The flares are loud when they are lit. Choose where you light them."',
  'A burnt page: "Fire does not make sound. Fire does not forgive."',
  'Heat-cracked stone: "The lava sleeps. Your echo wakes its colour, not the lava."',
  'Etched in ember: "The deeper you go, the louder you must be careful."',
  'Black glass: "The Giant does not hunt you. It hunts the sound you make."',
  'A child\'s drawing of a bell. Under it: "Ring it for us."',
  'Cold script: "Even the Giant sleeps if the cave stays quiet."',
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
  const zi = Math.floor(L / 3), sub = L % 3, Z = ZONES[zi];
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = rng(L * 7919 + 101 + attempt * 31), w = Z.size[0] + sub * 8, h = Z.size[1] + sub * 6, N = w * h;
    let g = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (x === 0 || y === 0 || x === w - 1 || y === h - 1 || r() < .46) ? 1 : 0;
    for (let it = 0; it < 5; it++) {
      const n = new Uint8Array(N);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { n[y * w + x] = 1; continue; }
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && g[(y + dy) * w + x + dx] === 1) c++;
        n[y * w + x] = c >= 5 ? 1 : 0;
      }
      g = n;
    }
    // keep only the largest open region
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
    if (opens.length < N * .3) continue;
    const pickRand = () => opens[Math.floor(r() * opens.length)];
    const start = pickRand(), ds = bfsSteps(g, w, h, start);
    let exit = start; for (const i of opens) if (ds[i] > ds[exit]) exit = i;
    if (ds[exit] < 24) continue;
    const xy = i => ({ x: i % w, y: (i / w) | 0 }), eu = (a, b) => Math.hypot(a % w - b % w, ((a / w) | 0) - ((b / w) | 0));
    // relics
    const K = L < 2 ? 2 : 3, relics = [];
    for (let tries = 0; tries < 900 && relics.length < K; tries++) {
      const i = pickRand();
      if (ds[i] < 10 || eu(i, exit) < 8 || relics.some(q => eu(q, i) < 11)) continue;
      relics.push(i);
    }
    if (relics.length < K) continue;
    const taken = [start, exit, ...relics];
    const free = (i, d) => ds[i] >= d && !taken.some(q => eu(q, i) < 2.5);
    // lore shard in a nook
    let shard = -1;
    for (let tries = 0; tries < 600 && shard < 0; tries++) {
      const i = pickRand(); if (!free(i, 8)) continue;
      const x = i % w, y = (i / w) | 0; let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g[(y + dy) * w + x + dx] === 1) c++;
      if (c >= 5) shard = i;
    }
    if (shard >= 0) taken.push(shard);
    const orbs = [], hearts = [];
    for (let tries = 0; tries < 400 && orbs.length < 3; tries++) { const i = pickRand(); if (free(i, 6) && !orbs.includes(i)) { orbs.push(i); taken.push(i); } }
    if (sub === 1) for (let tries = 0; tries < 400 && !hearts.length; tries++) { const i = pickRand(); if (free(i, 10)) { hearts.push(i); taken.push(i); } }
    // enemies
    const enemies = [], nL = Math.max(1, Math.round((Z.lis + sub) * diff.en));
    for (let tries = 0; tries < 1500 && enemies.length < nL; tries++) {
      const i = pickRand(); if (ds[i] < 16 || enemies.some(e => eu(e.i, i) < 8)) continue;
      enemies.push({ t: 'L', i, ...xy(i) });
    }
    if (Z.giant && sub >= 1) for (let tries = 0; tries < 1500; tries++) { const i = pickRand(); if (ds[i] >= 24 && enemies.every(e => eu(e.i, i) > 8)) { enemies.push({ t: 'G', i, ...xy(i), final: L === 14 }); break; } }
    // hazards (1 spikes, 2 lava) with a safety check that every goal stays reachable
    const hz = new Uint8Array(N), clusters = [];
    if (Z.haz) {
      const kind = Z.haz, count = kind === 2 ? 12 + sub * 5 : 7 + sub * 3;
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
    for (let p = 0; p < Z.flow + (Z.flow ? sub * 2 : 0); p++) {
      const i = pickRand(); if (ds[i] < 5 || taken.some(q => eu(q, i) < 3)) continue;
      const dir = Math.floor(r() * 4), dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir], len = 4 + Math.floor(r() * 4);
      for (let k = 0; k < len; k++) {
        const x = i % w + dx * k, y = ((i / w) | 0) + dy * k, j = y * w + x;
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || g[j] === 1 || hz[j]) break;
        fl[j] = dir + 1;
      }
    }
    return { w, h, g, hz, fl, zone: zi, sub, start: xy(start), exit: xy(exit), relics: relics.map(xy), shard: shard >= 0 ? xy(shard) : null,
      orbs: orbs.map(xy), hearts: hearts.map(xy), enemies, par: ds[exit] };
  }
  throw new Error('Could not build level ' + L);
}
