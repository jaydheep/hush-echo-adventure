'use strict';
/* Save data, settings, menus and the story flow. */
const $ = id => document.getElementById(id);
const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const SET = Object.assign({ sound: true, amb: true, vib: true, diff: 'normal', memory: false, reduce: false, touch: 'auto' }, rd('hush-set', {}));
const SAVE = Object.assign({ unlocked: 0, best: {}, shards: {}, seen: false }, rd('hush-save', {}));
SAVE.up = Object.assign({ battery: 0, steps: 0, echo: 0, heart: 0, fins: 0, flares: 0, reson: 0 }, SAVE.up || {});
SAVE.unlocked = Math.min(SAVE.unlocked || 0, FINAL);
const saveAll = () => { wr('hush-set', SET); wr('hush-save', SAVE); };
const DIFFS = { calm: { en: .6, es: .85, regen: 1.4 }, normal: { en: 1, es: 1, regen: 1 }, dread: { en: 1.4, es: 1.15, regen: .8 } };
const UPS = {
  battery: ['Deep Lungs', '+25 echo energy'], steps: ['Soft Steps', 'Quieter footsteps'], echo: ['Far Echo', '+15% ping range'], heart: ['Brave Heart', '+1 heart'],
  fins: ['Swift Spark', '+8% speed'], flares: ['Spare Flares', '+1 flare at the start of every level'], reson: ['Deep Resonance', 'Crystals give +15 more echo energy']
};
const PANELS = ['title', 'story', 'select', 'settings', 'pause', 'dead', 'win', 'gift', 'help'];
let settingsBack = 'title', selW = 0;

function panel(id) {
  PANELS.forEach(p => { $(p).hidden = p !== id; });
  $('ui').classList.toggle('on', !!id);
  syncHud();
}
function syncHud() {
  const playing = G.state === 'play' && $('ui').classList.contains('on') === false;
  $('hudbtns').hidden = !playing;
  const t = SET.touch === 'on' || (SET.touch === 'auto' && IN.touch);
  $('touch').hidden = !(playing && t);
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* on a phone the game wants to be wide: go full screen and lock landscape where the browser allows it */
function lockLand() { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) {} }
function enterGameMode() {
  if (!IN.touch) return;
  try {
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (rq && !(document.fullscreenElement || document.webkitFullscreenElement)) { const r = rq.call(el); if (r && r.then) r.then(lockLand, lockLand); else lockLand(); }
    else lockLand();
  } catch (e) {}
}

function story(text, label, next) {
  $('storyText').textContent = text; $('storyGo').textContent = label || 'Continue';
  $('storyGo').onclick = next; panel('story');
}
function toTitle() { G.state = 'title'; demoStart(); panel('title'); $('btnContinue').textContent = SAVE.seen ? 'Continue' : 'Begin'; }
function begin() {
  audioInit();
  if (!SAVE.seen) story(STORY.intro, 'Wake the echo', () => { SAVE.seen = true; saveAll(); panel('help'); $('helpGo').onclick = () => beginLevel(0); });
  else beginLevel(Math.min(FINAL, SAVE.unlocked));
}
function beginLevel(L) {
  audioInit(); enterGameMode(); panel(null); startLevel(L);
  syncHud();
}

function levelSelect() { selW = Math.floor(Math.min(FINAL, SAVE.unlocked) / PER); renderSelect(); panel('select'); }
function renderSelect() {
  const box = $('levels'), Z = ZONES[selW]; box.innerHTML = ''; themeUI(selW);
  let sum = 0; for (let s = 0; s < PER; s++) sum += SAVE.best[selW * PER + s] || 0;
  const nav = document.createElement('div'); nav.className = 'wnav';
  const mk = (txt, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.disabled = selW + d < 0 || selW + d >= ZONES.length; b.onclick = () => { selW += d; renderSelect(); }; return b; };
  const mid = document.createElement('div'); mid.className = 'wmid';
  mid.innerHTML = `<b style="color:rgb(${Z.col})">${selW + 1}. ${Z.name}</b><small>World ${selW + 1} of ${ZONES.length} \u00B7 ${sum}/${PER * 3} \u2605</small>`;
  nav.appendChild(mk('\u25C0', -1)); nav.appendChild(mid); nav.appendChild(mk('\u25B6', 1)); box.appendChild(nav);
  const d = document.createElement('p'); d.className = 'wdesc'; d.textContent = Z.intro; box.appendChild(d);
  for (let row = 0; row < 2; row++) {
    const r = document.createElement('div'); r.className = 'lrow';
    for (let c = 0; c < 3; c++) {
      const L = selW * PER + row * 3 + c, b = document.createElement('button'), st = SAVE.best[L] || 0; b.type = 'button';
      b.innerHTML = `<b>${L + 1}</b><small>${L > SAVE.unlocked ? 'locked' : '\u2605'.repeat(st) + '\u2606'.repeat(3 - st)}</small>`;
      b.disabled = L > SAVE.unlocked; b.onclick = () => beginLevel(L); r.appendChild(b);
    }
    box.appendChild(r);
  }
}
function openPause() { if (G.state !== 'play') return; G.state = 'pause'; panel('pause'); }
function resume() { if (G.state !== 'pause') return; G.state = 'play'; panel(null); syncHud(); }

function onDead() { $('deadMsg').textContent = pick(['The Stillness swallowed your echo.', 'Something heard you.', 'Too loud. Too slow.', 'The dark closed in.']); panel('dead'); }
function onWin(st) {
  const L = G.L, final = L === FINAL, endW = (L + 1) % PER === 0;
  SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(FINAL, L + 1));
  SAVE.best[L] = Math.max(SAVE.best[L] || 0, st.stars); saveAll();
  $('winTitle').textContent = final ? 'The Bell is ringing' : `Level ${L + 1} complete`;
  $('winStats').innerHTML = `<div><dt>Time</dt><dd>${mmss(st.time)}</dd></div><div><dt>Hits</dt><dd>${st.hits}</dd></div><div><dt>Crystals</dt><dd>${st.crystals}</dd></div><div><dt>Stars</dt><dd>${'\u2605'.repeat(st.stars)}</dd></div>`;
  $('winNext').textContent = final ? 'Hear the ending' : (endW ? 'Choose a gift' : 'Next level');
  $('winNext').onclick = () => {
    if (final) story(STORY.ending, 'Back to the surface', () => { SAVE.unlocked = FINAL; saveAll(); toTitle(); });
    else if (endW) gift(L);
    else beginLevel(L + 1);
  };
  $('winAgain').onclick = () => beginLevel(L);
  panel('win');
}
function gift(L) {
  const next = ZONES[Math.floor((L + 1) / PER)], go = () => story(next.intro, 'Descend', () => beginLevel(L + 1));
  const pool = Object.keys(UPS).filter(k => SAVE.up[k] < 3).sort(() => Math.random() - .5).slice(0, 3), box = $('gifts'); box.innerHTML = '';
  pool.forEach(k => {
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `<b>${UPS[k][0]}</b><span>${UPS[k][1]}</span><small>level ${SAVE.up[k] + 1} of 3</small>`;
    b.onclick = () => { SAVE.up[k]++; saveAll(); go(); };
    box.appendChild(b);
  });
  if (!pool.length) { go(); return; }
  panel('gift');
}

const SCH = [
  { k: 'sound', l: 'Sound', t: 'tog' }, { k: 'amb', l: 'Ambient drone', t: 'tog' }, { k: 'vib', l: 'Vibration', t: 'tog' },
  { k: 'diff', l: 'Difficulty', t: 'seg', o: [['calm', 'Calm'], ['normal', 'Normal'], ['dread', 'Dread']], d: 'Calm: fewer, slower hunters. Dread: more, faster hunters. Applies when a level starts.' },
  { k: 'memory', l: 'Faint map memory', t: 'tog', d: 'Keeps a very faint trace of everywhere your echo has been.' },
  { k: 'reduce', l: 'Reduce flashes', t: 'tog' },
  { k: 'touch', l: 'Touch controls', t: 'seg', o: [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']] }
];
function renderSettings() {
  const box = $('setList'), sc = $('settings').scrollTop; box.innerHTML = '';
  SCH.forEach(r => {
    const row = document.createElement('div'); row.className = 'sr';
    const lab = document.createElement('span'); lab.textContent = r.l; row.appendChild(lab);
    if (r.t === 'tog') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (SET[r.k] ? ' on' : ''); b.setAttribute('aria-pressed', SET[r.k]);
      b.onclick = () => { SET[r.k] = !SET[r.k]; applySettings(); renderSettings(); }; row.appendChild(b);
    } else {
      const g = document.createElement('div'); g.className = 'seg';
      r.o.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (SET[r.k] === v) b.className = 'on'; b.onclick = () => { SET[r.k] = v; applySettings(); renderSettings(); }; g.appendChild(b); });
      row.appendChild(g);
    }
    box.appendChild(row);
    if (r.d) { const d = document.createElement('small'); d.textContent = r.d; box.appendChild(d); }
  });
  $('settings').scrollTop = sc;
}
function applySettings() { AU.on = SET.sound; AU.amb = SET.amb; audioApply(); saveAll(); syncHud(); }
function openSettings(from) { settingsBack = from; renderSettings(); panel('settings'); }

function toggleFs() {
  const d = document, el = d.documentElement;
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (IN.touch && r && r.then) r.then(lockLand, () => {}); }
  } catch (e) {}
}

function bootUI() {
  const on = (id, fn) => { $(id).onclick = fn; };
  on('btnContinue', begin); on('btnLevels', levelSelect); on('btnHelp', () => { panel('help'); $('helpGo').onclick = () => toTitle(); });
  on('btnSettings', () => openSettings('title')); on('btnFs', toggleFs); on('btnFs2', toggleFs);
  on('selBack', toTitle); on('setBack', () => { if (settingsBack === 'pause') panel('pause'); else toTitle(); });
  on('btnPause', openPause); on('pResume', resume);
  on('pRestart', () => beginLevel(G.L)); on('pLevels', levelSelect); on('pSettings', () => openSettings('pause')); on('pHome', toTitle);
  on('dRetry', () => beginLevel(G.L)); on('dHome', toTitle); on('winLevels', levelSelect);
  const el = document.documentElement;
  if (!(el.requestFullscreen || el.webkitRequestFullscreen)) { $('btnFs').hidden = true; $('btnFs2').hidden = true; }
  applySettings(); toTitle();
}
