{
// ---------- utilidades ----------
const A = n => 'assets/' + n + '.webp';
const app = document.getElementById('app');
const def = () => ({ lang: (navigator.language||'es').startsWith('ca') ? 'ca' : (navigator.language||'es').startsWith('en') ? 'en' : 'es', coins: 150, vm: 70, vs: 80, track: 'auto', daily: { last: '', streak: 0, best: 0 }, vib: true, big: false, gfx: 'auto', anim: true, chests: [], backs: [], furn: [], klWins: 0, back: 0, draw3: false, unlockAll: false, cases: {} });
let S; try { S = Object.assign(def(), JSON.parse(localStorage.getItem('snsol') || '{}')); } catch (e) { S = def(); }
if (S.music === false) { S.vm = 0; } if (S.sfx === false) { S.vs = 0; } delete S.music; delete S.sfx;
const save = () => { try { localStorage.setItem('snsol', JSON.stringify(S)); } catch (e) {} };
const t = k => (T[S.lang] || T.es)[k] ?? T.es[k] ?? k;
const L = o => o[S.lang] ?? o.es;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cs = id => S.cases[id] || (S.cases[id] = { stars: [], crossed: [], solved: false, seen: false });
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffleArr(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
function deal(seed) { const d = []; for (let i = 0; i < 52; i++) d.push(i); return shuffleArr(d, rng(seed)); }
let cleanup = null;
function go(html, cls = '', bg = '') {
  if (cleanup) { cleanup(); cleanup = null; }
  app.innerHTML = `<div class="scr ${cls}" ${bg ? `style="background-image:url(${A(bg)})"` : ''}>${html}</div>`;
  return app.firstChild;
}
const coinsHtml = () => `<div class="coins"><img src="${A('ic_coin')}" alt=""><span id="coins">${S.coins}</span></div>`;
const bar = (title, back = true) => `<div class="bar">${back ? `<button class="ib" id="bk" aria-label="${t('back')}">‹</button>` : '<div style="width:44px"></div>'}<h2>${esc(title)}</h2>${coinsHtml()}</div>`;
function setCoins(d) { S.coins = Math.max(0, S.coins + d); save(); const e = document.getElementById('coins'); if (e) e.textContent = S.coins; }
function pay(n) { if (S.coins < n) { toast(t('notEnough'), 22); return false; } setCoins(-n); return true; }
function toast(txt, size) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = txt; if (size) d.style.fontSize = size + 'px'; app.appendChild(d); setTimeout(() => d.remove(), 950); }
function modal(html, opts = {}) {
  const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="mod panel">${html}</div>`;
  app.appendChild(o); if (opts.dismiss) o.addEventListener('click', e => { if (e.target === o) o.remove(); });
  return o;
}
const onClick = (root, sel, fn) => root.querySelectorAll(sel).forEach(el => el.addEventListener('click', e => { sfx('tap'); fn(el, e); }));

// ---------- sonido (sintetizado por código) ----------
let AC = null, BUS = null, musicOn = false, schedT = null, nextBar = 0, barN = 0, curTrack = null, trackStart = 0;
const vol = v => Math.pow(Math.max(0, Math.min(100, v)) / 100, 1.4);
function ac() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return null; }
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(AC.destination);
    const music = AC.createGain(), fx = AC.createGain(), rev = AC.createConvolver(), wet = AC.createGain();
    const len = AC.sampleRate * 2.2, buf = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    rev.buffer = buf; wet.gain.value = .22; music.connect(comp); rev.connect(wet); wet.connect(comp); fx.connect(comp);
    BUS = { music, fx, rev, revOn: false }; applyFx(); applyVol();
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function applyFx() { if (!BUS) return; const on = typeof effQ === 'function' && effQ() !== 'low'; if (on && !BUS.revOn) BUS.music.connect(BUS.rev); if (!on && BUS.revOn) BUS.music.disconnect(BUS.rev); BUS.revOn = on; }
function applyVol() { applyMp3Vol(); if (!BUS) return; BUS.music.gain.value = vol(S.vm) * 1.1; BUS.fx.gain.value = vol(S.vs) * 1.2; }
function voice(f, t0, d, v, type, cut, dest) {
  const a = AC, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = cut; o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(lp); lp.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + d + 0.05);
}
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
function piano(m, t, dur, v) { const d = Math.min(2.6, dur + .7); voice(midi(m), t, d, v, 'triangle', 2100, BUS.music); if (effQ() === 'low') return; voice(midi(m) * 2, t, d * .6, v * .22, 'sine', 2400, BUS.music); }
function bass(m, t, dur, v) { voice(midi(m), t, dur + .25, v, 'sine', 500, BUS.music); voice(midi(m), t, dur * .5, v * .35, 'triangle', 700, BUS.music); }
function sfx(k) {
  if (!S.vs) return; const a = ac(); if (!a) return; const n = a.currentTime, D = BUS.fx;
  if (k === 'tap') voice(520, n, .08, .16, 'sine', 1800, D);
  else if (k === 'card') voice(330, n, .08, .22, 'triangle', 1200, D);
  else if (k === 'match') { voice(659, n, .3, .2, 'sine', 2400, D); voice(988, n + .06, .35, .14, 'sine', 2400, D); }
  else if (k === 'bad') voice(150, n, .2, .25, 'triangle', 500, D);
  else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => voice(f, n + i * .12, .7, .18, 'triangle', 2400, D));
  else if (k === 'stamp') voice(85, n, .3, .45, 'sine', 300, D);
}
// acordes: raíz + intervalos, voicing en la zona media (sin agudos)
const NOTE = { C: 48, Db: 49, D: 50, Eb: 51, E: 52, F: 53, Gb: 54, G: 55, Ab: 56, A: 57, Bb: 58, B: 59 };
const Q = { M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], d7: [0, 4, 7, 10], M6: [0, 4, 7, 9], m: [0, 3, 7], M: [0, 4, 7], m6: [0, 3, 7, 9], d9: [0, 4, 10, 14], m9: [0, 3, 10, 14] };
function chord(s) { const [, r, q] = s.match(/^([A-G]b?)(.*)$/); const root = NOTE[r]; const iv = Q[q] || Q.M; return { root, notes: iv.map(i => { let n = root + i; while (n < 55) n += 12; while (n > 67) n -= 12; return n; }).sort((a, b) => a - b) }; }
const TRACKS = {
  hotel: { bpm: 64, bar: 4, sw: 0, prog: 'Dm9 Gd9 CM7 Ad7 Dm9 BbM7 Em7 Ad7', bass: [[0, 2], [2, 2]], comp: [[0, 1.6, .55], [2.5, 1.2, .35]], rh: [[0, 1.5], [1.5, .5], [2, 1], [3, 1]], seed: 3 },
  rag: { bpm: 92, bar: 4, sw: 0, prog: 'CM6 CM6 Ad7 Ad7 Dd7 Gd7 CM6 Gd7', bass: [[0, .5, 0], [2, .5, 7]], comp: [[1, .4, .5], [3, .4, .5]], rh: [[0, .5], [.5, .5], [1.5, 1], [2.5, .5], [3, 1]], seed: 7 },
  blues: { bpm: 68, bar: 4, sw: .64, prog: 'Bbd7 Ebd7 Bbd7 Bbd7 Ebd7 Ebd7 Bbd7 Gd7 Cm7 Fd7 Bbd7 Fd7', walk: true, comp: [[1, .5, .45], [3, .5, .45]], rh: [[0, 1.5], [2, .5], [2.5, 1.5]], seed: 11 },
  waltz: { bpm: 84, bar: 3, sw: 0, prog: 'Am Ed7 Am Dm Gd7 CM Ed7 Am', bass: [[0, 1]], comp: [[1, .7, .45], [2, .7, .4]], rh: [[0, 2], [2, 1]], seed: 5 },
  swing: { bpm: 100, bar: 4, sw: .64, prog: 'CM6 Ad7 Dm7 Gd7 Em7 Ad7 Dm7 Gd7', walk: true, comp: [[0, .4, .4], [1.5, .9, .45]], rh: [[0, 1], [1.5, .5], [2, .5], [2.5, 1.5]], seed: 9 }
};
const TRACK_IDS = Object.keys(TRACKS);
function trackMel(tr) {
  if (tr.mel) return tr.mel; const r = rng(tr.seed * 977); const pat = () => tr.rh.map(([b, d]) => [b, Math.floor(r() * 4), d, r() < .18]);
  const A = [pat(), pat(), pat(), pat()], B = [pat(), pat(), pat(), pat()]; tr.mel = [A, B]; tr.chords = tr.prog.split(' ').map(chord); return tr.mel;
}
function playBar(tr, t, n) {
  const mel = trackMel(tr), ch = tr.chords[n % tr.chords.length], beat = 60 / tr.bpm, loop = Math.floor(n / tr.chords.length);
  const T = b => t + (tr.sw && b % 1 ? (Math.floor(b) + tr.sw) : b) * beat;
  // bajo
  if (tr.walk) { const steps = [0, 4, 7, 9]; for (let b = 0; b < tr.bar; b++) bass(ch.root - 12 + steps[b % 4] - (b === 3 ? 0 : 0), T(b), beat * .9, .3); }
  else tr.bass.forEach(([b, d, off]) => bass(ch.root - 12 + (off || 0), T(b), d * beat, .32));
  // acompañamiento
  tr.comp.forEach(([b, d, v]) => ch.notes.forEach(m => piano(m, T(b), d * beat, .07 * v * 2)));
  // melodía: A A B A y un compás de cada cuatro respira; cada tres vueltas solo acordes
  if (loop % 3 === 2) return;
  const sec = [0, 1, 0][Math.floor((n % tr.chords.length) / 4)] ^ (loop % 2 && tr.chords.length === 8 ? 1 : 0);
  const bars = mel[sec][n % 4]; const tones = ch.notes.map(x => x + 12).filter(x => x <= 79);
  bars.forEach(([b, i, d, rest]) => { if (!rest) piano(tones[i % tones.length], T(b), d * beat, .16); });
}
// músicas grabadas (MP3) además de las sintetizadas
const MP3 = { mp3a: 'assets/mus_cartas_a.mp3', mp3c: 'assets/mus_pensar_a.mp3', mp3b: 'assets/mus_cartas_b.mp3', mp3d: 'assets/mus_pensar_b.mp3' };
const MP3_IDS = Object.keys(MP3), ALL_TRACKS = [...MP3_IDS, ...TRACK_IDS];
let mEl = null, mGain = null, mIdx = -1;
function mp3El() {
  if (!mEl) {
    mEl = new Audio(); mEl.preload = 'auto';
    try { const src = AC.createMediaElementSource(mEl); mGain = AC.createGain(); src.connect(mGain); mGain.connect(AC.destination); } catch (e) { mGain = null; }
    mEl.addEventListener('ended', () => { if (musicOn && S.track === 'auto') nextTrack(); });
  }
  return mEl;
}
function applyMp3Vol() { if (!mEl) return; const v = vol(S.vm); if (mGain) { mGain.gain.value = v * 1.5; mEl.volume = 1; } else mEl.volume = Math.min(1, v); }
function stopMp3() { if (mEl) mEl.pause(); }
function pickTrack() { if (S.track && S.track !== 'auto') return S.track; mIdx = (mIdx + 1) % MP3_IDS.length; return MP3_IDS[mIdx]; }
function nextTrack() {
  // en «Variadas» suenan las cuatro músicas grabadas, una detrás de otra
  playTrack(pickTrack());
}
function playTrack(id) {
  clearTimeout(schedT); curTrack = id; trackStart = AC.currentTime;
  if (MP3[id]) {
    const el = mp3El(); if (!el.src.endsWith(MP3[id])) el.src = MP3[id];
    el.loop = S.track !== 'auto'; el.currentTime = 0; applyMp3Vol(); el.play().catch(() => {});
  } else { stopMp3(); barN = 0; nextBar = AC.currentTime + .15; sched(); }
}
function sched() {
  if (!musicOn || !AC || MP3[curTrack]) return;
  while (nextBar < AC.currentTime + 1.2) {
    if (S.track === 'auto') { nextTrack(); return; }
    const tr = TRACKS[curTrack]; playBar(tr, nextBar, barN++); nextBar += tr.bar * 60 / tr.bpm;
  }
  schedT = setTimeout(sched, 250);
}
function music(on) {
  const want = on && S.vm > 0; clearTimeout(schedT);
  if (!want) { musicOn = false; stopMp3(); return; }
  const a = ac(); if (!a) return; applyVol();
  if (musicOn && curTrack && (S.track === 'auto' || S.track === curTrack)) { if (MP3[curTrack]) { applyMp3Vol(); mEl.play().catch(() => {}); } else sched(); return; }
  musicOn = true; playTrack(pickTrack());
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearTimeout(schedT); stopMp3(); if (AC) AC.suspend(); }
  else if (AC) { AC.resume(); if (musicOn) { if (MP3[curTrack]) mEl.play().catch(() => {}); else { nextBar = AC.currentTime + .15; sched(); } } }
});
document.addEventListener('pointerdown', () => { ac(); if (S.vm > 0 && !musicOn) music(true); });

// ---------- cartas ----------
const RL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SU = ['s', 'h', 'd', 'c'];
const SCOL = ['#15110e', '#a3121c', '#a0700b', '#1d5530'];
const rank = c => c % 13, suit = c => (c / 13) | 0, warm = c => suit(c) === 1 || suit(c) === 2;
function front(c) {
  if (c === 52) return `<div class="art" style="background-image:url(${A('sp_wild')});inset:0"></div>`;
  const s = suit(c), r = rank(c), su = SU[s];
  const ix = `<div class="ix" style="color:${SCOL[s]}"><span>${RL[r]}</span><img src="${A('suit_' + su)}" alt=""></div>`;
  if (r === 0) return `<div class="art" style="background-image:url(${A('ace_' + su)});inset:0"></div>${ix}`;
  if (r >= 10) return `<div class="art" style="background-image:url(${A('fig_' + su + '_' + RL[r])})"></div>${ix}`;
  return `${ix}<img class="mid" src="${A('suit_' + su)}" alt="">`;
}
function makeCard(board, c) {
  const d = document.createElement('div'); d.className = 'card down'; d.id = 'c' + c + (c === 52 ? '_' + Math.random().toString(36).slice(2, 6) : ''); d.dataset.c = c;
  d.innerHTML = `<div class="fr">${front(c)}</div><div class="bk"></div>`; board.appendChild(d); return d;
}
function place(el, x, y, z, down) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.zIndex = z; el.classList.toggle('down', !!down); }
// carta pulsada: se busca por la posición final de cada carta (no por dónde está a mitad de animación)
function hitCard(e) {
  if (!e.clientX && !e.clientY) return e.target && e.target.closest ? e.target.closest('.card') : null;   // clic sin coordenadas (accesibilidad, teclado)
  const board = e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget : e.target.closest('.board') || document.body, br = board.getBoundingClientRect();
  const x = e.clientX - br.left - board.clientLeft + board.scrollLeft, y = e.clientY - br.top - board.clientTop + board.scrollTop; let best = null, bz = -1;
  board.querySelectorAll('.card').forEach(c => { if (c.style.display === 'none') return; const l = parseFloat(c.style.left), t = parseFloat(c.style.top), z = +c.style.zIndex || 0;
    if (x >= l && x <= l + c.offsetWidth && y >= t && y <= t + c.offsetHeight && z >= bz) { best = c; bz = z; } });
  if (best) return best;
  const v = e.target && e.target.closest ? e.target.closest('.card') : null; if (!v) return null;
  const l = parseFloat(v.style.left), t = parseFloat(v.style.top), m = v.offsetWidth * .6;   // solo si la carta en movimiento ya está casi en su sitio
  return x > l - m && x < l + v.offsetWidth + m && y > t - m && y < t + v.offsetHeight + m ? v : null;
}

const STAMP = { st_pista: { ca: 'Pista nova', en: 'New clue' }, st_inocente: { ca: 'Innocent', en: 'Innocent' }, st_culpable: { ca: 'Culpable', en: 'Guilty' } };
const stamp = k => `<img class="stamp" src="${A(S.lang === 'es' ? k : k + '_' + S.lang)}" alt="${esc(S.lang === 'es' ? '' : STAMP[k][S.lang])}">`;

// ---------- tutorial guiado ----------
let COACH = null;
const cev = n => { if (COACH) COACH.ev(n); };
function coach(steps) {
  if (COACH) COACH.stop();
  const box = document.createElement('div'); box.className = 'coach';
  box.innerHTML = `<div class="ring"></div><div class="bub panel"><p></p><div class="cbt"><button class="btn" id="cn"></button><button class="skip" id="cs">✕</button></div></div>`;
  app.appendChild(box); let i = -1;
  const ring = box.querySelector('.ring'), bub = box.querySelector('.bub'), p = bub.querySelector('p'), bn = box.querySelector('#cn');
  const api = { ev(n) { const st = steps[i]; if (st && st.wait === n) setTimeout(show, 350); }, stop() { box.remove(); if (COACH === api) COACH = null; } };
  function show() {
    i++; while (i < steps.length && steps[i].skip && steps[i].skip()) i++;
    if (i >= steps.length) { api.stop(); return; }
    const st = steps[i], el = st.el && st.el();
    p.textContent = st.text; bn.style.display = st.wait ? 'none' : ''; bn.textContent = i === steps.length - 1 ? t('gotit') : t('next');
    const ar = app.getBoundingClientRect();
    if (el) {
      const r = el.getBoundingClientRect(), pad = 6;
      Object.assign(ring.style, { display: '', left: (r.left - ar.left - pad) + 'px', top: (r.top - ar.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
      box.classList.remove('full');
      const cy = (r.top + r.bottom) / 2 - ar.top, low = cy < ar.height * .62;
      bub.style.top = low ? '' : '70px'; bub.style.bottom = low ? '112px' : '';
    } else { ring.style.display = 'none'; box.classList.add('full'); bub.style.top = '35%'; bub.style.bottom = ''; }
  }
  bn.addEventListener('click', () => { sfx('tap'); show(); });
  box.querySelector('#cs').addEventListener('click', () => { sfx('tap'); api.stop(); });
  COACH = api; setTimeout(show, 450); return api;
}
function tutOnce(key, steps) { if (S['tut_' + key]) return; S['tut_' + key] = 1; save(); coach(steps); }

// ---------- reto del día ----------
const REW = [50, 75, 100, 125, 150, 200, 300];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
const dailyDone = () => S.daily.last === today();
const streakNow = () => { const D = S.daily; if (!D.last) return 0; return dayDiff(D.last, today()) <= 1 ? D.streak : 0; };
const dayNum = () => Math.floor(Date.parse(today() + 'T12:00:00') / 864e5);
const dailyMode = () => dayNum() % 2 ? 'M' : 'T';
function showDaily() {
  const st = streakNow(), done = dailyDone(), m = dailyMode();
  const cyc = done ? (st - 1) % 7 : st % 7;
  const days = REW.map((c, i) => `<div class="dday ${i < cyc || (done && i === cyc) ? 'got' : ''} ${i === cyc ? 'cur' : ''}"><span>${t('day')} ${i + 1}</span><img src="${A(i === 6 ? 'ic_chest' : 'ic_coins')}" alt=""><b>${c}</b></div>`).join('');
  const r = go(`<div class="shade"></div>${bar(t('daily'))}<div class="scroll"><div style="min-height:18vh"></div><div class="panel" style="text-align:center">
    <img src="${A('ic_daily')}" style="width:84px" alt="">
    <h3 style="margin:4px 0;font:400 26px Limelight;color:var(--gold)">${t('daily')}</h3>
    <div class="muted">${t('dailyD')}</div>
    <div class="dmode"><img src="${A(m === 'T' ? 'fig_h_Q' : 'mj_0')}" alt=""><b>${t(m === 'T' ? 'tripeaks' : 'mahjong')}</b></div>
    <div class="streak">${t('streak')}: <b>${st}</b> ${st === 1 ? t('dayS') : t('daysP')}</div>
    <div class="days">${days}</div>
    <button class="btn ${done ? 'black' : ''}" id="go">${done ? t('playAgain') : t('play1')}</button>
    ${done ? `<div class="muted" style="margin-top:8px">${t('comeBack')}</div>` : ''}</div></div>`, '', 'bg_title');
  onClick(r, '#bk', showTitle); onClick(r, '#go', playDaily);
}
function playDaily() {
  const n = dayNum(), ctx = { daily: true };
  if (dailyMode() === 'T') playTriPeaks(SEEDS.normal[n % SEEDS.normal.length], ctx); else playMahjong('medium', 90000 + n, ctx);
}
const exitTo = ctx => ctx && ctx.daily ? showDaily() : ctx ? showCase(ctx.ci) : showFree();

// ---------- app nativa: salir y botón atrás ----------
const CapApp = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function exitGame() {
  save(); music(false); if (AC) try { AC.close(); } catch (e) {}
  const A2 = CapApp(); if (A2 && A2.exitApp) A2.exitApp();
}
function askExit() {
  if (app.querySelector('.ov.exitq')) return;
  const o = modal(`<h3>${t('exitQ')}</h3><div class="col"><button class="btn red" id="y">${t('exit')}</button><button class="btn black" id="n">${t('cancel')}</button></div>`, { dismiss: true });
  o.classList.add('exitq'); onClick(o, '#n', () => o.remove()); onClick(o, '#y', exitGame);
}
function goBack() {
  if (COACH) { COACH.stop(); return; }
  const ovs = app.querySelectorAll('.ov'); if (ovs.length) { const top = ovs[ovs.length - 1]; const c = top.querySelector('#n,#ok,#ex'); if (c) c.click(); else top.remove(); return; }
  const bk = app.querySelector('#bk'); if (bk) { bk.click(); return; }
  askExit();
}
try { const A2 = CapApp(); if (A2 && A2.addListener) { A2.addListener('backButton', goBack); A2.addListener('pause', () => save()); } } catch (e) {}

// ---------- pantalla de título ----------
function showTitle() {
  music(true);
  const r = go(`<div class="shade"></div><div class="bar"><button class="ib" id="b3" aria-label="${t('settings')}"><img src="${A('ic_settings')}" style="width:30px" alt=""></button><button class="ib" id="b5" aria-label="${t('office')}"><img src="${A('ic_office')}" style="width:30px" alt=""></button><div style="flex:1"></div>${coinsHtml()}</div>
   <img class="logo" src="${A(LOGO[S.lang])}" alt="Solitario Noir">
   <p class="tagline">${t('tagline')}</p>
   <div style="flex:1"></div>
   <div class="col" style="position:relative;padding:0 34px max(28px,env(safe-area-inset-bottom))">
    <button class="btn" id="b1">${t('play')}</button><button class="btn red" id="b4">${t('daily')}${dailyDone() ? '' : `<span class="dot">${t('newB')}</span>`}</button><button class="btn black" id="b2">${t('free')}</button>${isNative() ? `<button class="btn dark" id="b6">${t('exit')}</button>` : ''}
   </div>`, '', 'bg_title');
  onClick(r, '#b1', showCases); onClick(r, '#b2', showFree); onClick(r, '#b3', showSettings); onClick(r, '#b4', showDaily); onClick(r, '#b5', showOffice); onClick(r, '#b6', askExit);
}

// ---------- lista de casos ----------
const caseUnlocked = i => S.unlockAll || i === 0 || cs(CASES[i - 1].id).solved;
// ---------- estrellas, cofres y trofeos ----------
const LEVEL_MODES = ['T', 'T', 'T', 'M', 'T', 'T', 'M', 'T', 'T', 'M'];
const MJ_T = [['small', 'medium', 'medium'], ['medium', 'medium', 'large'], ['medium', 'large', 'large']], TIER = [0, 0, 1, 1, 2, 2, 1, 1, 1, 1, 2, 2, 2];
const MJ_SIZE = TIER.map(x => MJ_T[x]);
const MJ_TIME = { small: 300, medium: 450, large: 600 }, MJ_GAIN = { small: 35, medium: 50, large: 70 };
const CHESTS = [{ s: 10, c: 100, k: 'b' }, { s: 25, c: 150, back: 8, k: 'b' }, { s: 40, c: 200, k: 's' }, { s: 60, c: 250, back: 9, k: 's' }, { s: 80, c: 300, k: 's' }, { s: 100, c: 400, back: 10, k: 'g' }, { s: 130, c: 450, k: 'g' }, { s: 155, c: 500, back: 11, k: 'g' }, { s: 180, c: 800, k: 'g' }, { s: 220, c: 500, k: 's' }, { s: 260, c: 600, k: 'g' }, { s: 300, c: 700, back: 25, k: 'g' }, { s: 350, c: 800, k: 'g' }, { s: 390, c: 1000, k: 'g' }];
const TROPHIES = [
  { id: 'tr_key', how: () => cs('hotel').solved, h: 'h_case', c: 0 }, { id: 'tr_mask', how: () => cs('teatro').solved, h: 'h_case', c: 1 },
  { id: 'tr_anchor', how: () => cs('puerto').solved, h: 'h_case', c: 2 }, { id: 'tr_ticket', how: () => cs('expreso').solved, h: 'h_case', c: 3 },
  { id: 'tr_chip', how: () => cs('casino').solved, h: 'h_case', c: 4 }, { id: 'tr_zep', how: () => cs('zepelin').solved, h: 'h_case', c: 5 },
  { id: 'tr_lens', how: () => totalStars() >= 40, h: 'h_stars', n: 40 }, { id: 'tr_badge', how: () => totalStars() >= 100, h: 'h_stars', n: 100 },
  { id: 'tr_cup', how: () => totalStars() >= 180, h: 'h_stars', n: 180 }, { id: 'tr_clock', how: () => (S.daily.best || 0) >= 7, h: 'h_streak' },
  { id: 'tr_photo', how: () => (S.klWins || 0) >= 10, h: 'h_klon' }, { id: 'tr_train', how: () => (S.tpWins || 0) >= 25, h: 'h_tp' },
  { id: 'tr_roulette', how: () => (S.mjWins || 0) >= 25, h: 'h_mj' }, { id: 'tr_medal', how: () => CASES.filter(c => cs(c.id).perfect).length >= 3, h: 'h_perfect' },
  ...['mansion', 'crucero', 'mina', 'pueblo', 'campamento', 'circo', 'abadia'].map((id, k) => ({ id: 'tr_' + id, how: () => cs(id).solved, h: 'h_case', c: 6 + k })),
  { id: 'tr_detective', how: () => CASES.every(c => cs(c.id).solved), h: 'h_all' }, { id: 'tr_huella', how: () => CASES.filter(c => cs(c.id).perfect).length >= 6, h: 'h_perfect6' }];
const totalStars = () => CASES.reduce((a, c) => a + cs(c.id).stars.reduce((x, y) => x + (y || 0), 0), 0);
const backOpen = i => i < 4 || CASES.some(c => c.backReward === i && cs(c.id).solved) || (S.backs || []).includes(i);
function chestBar() {
  const n = totalStars(), got = S.chests || [], nx = CHESTS.find((c, i) => !got.includes(i)), ready = CHESTS.findIndex((c, i) => !got.includes(i) && n >= c.s);
  const tgt = nx ? nx.s : CHESTS[CHESTS.length - 1].s, pct = ready >= 0 ? 100 : Math.min(100, n / tgt * 100);
  return `<div class="cbar panel"><img src="${A('ic_star')}" alt=""><div class="cmid"><div>${ready >= 0 ? `<b>${n}</b> ★ · ${t('chestReady')}` : `<b>${n}</b> / ${tgt} ${t('stars')}`}</div><div class="prog"><i style="width:${pct}%"></i></div></div>
    <button class="chestb ${ready >= 0 ? 'ready' : ''}" id="chest" ${ready >= 0 ? '' : 'disabled'}><img src="${A('chest_' + (nx ? nx.k : 'g'))}" alt=""><span>${ready >= 0 ? t('open') : nx ? nx.s + '★' : '✓'}</span></button></div>`;
}
function openChest(after) {
  const n = totalStars(); S.chests = S.chests || []; const i = CHESTS.findIndex((c, k) => !S.chests.includes(k) && n >= c.s); if (i < 0) return;
  const ch = CHESTS[i]; S.chests.push(i); if (ch.back != null) { S.backs = S.backs || []; S.backs.push(ch.back); } setCoins(ch.c); save();
  const tr = TROPHIES.find(x => x.n && x.n <= n && x.n > (i ? CHESTS[i - 1].s : 0) - 1 && x.n <= ch.s);
  const o = modal(`<img src="${A('chest_' + ch.k + 'o')}" class="chestpop" alt=""><h3>${t('chestTitle')}</h3><p>+<b style="color:var(--gold)">${ch.c}</b> ${t('coins')}</p>
    ${ch.back != null ? `<div class="newback"><img src="${A('back_' + ch.back)}" alt=""><span>${t('newBack')}</span></div>` : ''}
    ${tr ? `<div class="newback"><img src="${A(tr.img || tr.id)}" alt=""><span>${t('newTrophy')}</span></div>` : ''}
    <button class="btn" id="ok">${t('continue')}</button>`);
  sfx('win'); vib(40); onClick(o, '#ok', () => { o.remove(); after && after(); });
}
const starsHtml = n => `<div class="stars">${[1, 2, 3].map(k => `<img src="${A(k <= n ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</div>`;
const critHtml = crit => Array.isArray(crit) ? `<div class="crit">${crit.map(([l, ok]) => `<div class="${ok ? 'ok' : ''}"><img src="${A(ok ? 'ic_star' : 'ic_star0')}" alt="">${esc(l)}</div>`).join('')}</div>` : '';

function showCases() {
  const items = CASES.map((c, i) => {
    const st = cs(c.id), n = st.stars.filter(x => x).length, open = caseUnlocked(i), sum = st.stars.reduce((a, b) => a + (b || 0), 0);
    return `<button class="cit ${open ? '' : 'lock'}" data-i="${i}"><div class="th" style="background-image:url(${A(c.bg)})"></div>
     <div><h4>${esc(L(c.title))}</h4><div class="diff">${'◆'.repeat(TIER[i] + 1)}${'◇'.repeat(2 - TIER[i])} ${t('diff' + TIER[i])}</div>
     <div class="muted">${open ? t('progress').replace('{a}', n).replace('{b}', 10) + ` · ${sum}/30 ★` : t('locked')}</div>
     ${st.solved ? (S.lang === 'es' ? `<img class="cstamp2" src="${A('st_cerrado')}" alt="">` : `<img class="cstamp2" src="${A('st_cerrado_' + S.lang)}" alt="">`) : ''}</div></button>`;
  }).join('') + SOON.map(c => `<div class="cit lock"><div class="th" style="background-image:url(${A(c.bg)})"></div><div><h4>${esc(L(c.title))}</h4><div class="muted">${t('soon')}</div></div></div>`).join('');
  const r = go(`<div class="shade"></div>${bar(t('cases'))}<div class="clist">${chestBar()}${items}</div>`, '', 'bg_map');
  onClick(r, '#bk', showTitle); onClick(r, '#chest', () => openChest(showCases));
  onClick(r, '.cit[data-i]', b => { const i = +b.dataset.i; if (caseUnlocked(i)) showCase(i); else toast(t('locked'), 20); });
}

// ---------- caso ----------
function showCase(ci) {
  const c = CASES[ci], st = cs(c.id), done = st.stars.filter(x => x).length;
  const nodes = LEVEL_MODES.map((m, i) => {
    const s = st.stars[i] || 0, open = i === 0 || st.stars[i - 1];
    return `<button class="lv ${open ? '' : 'lock'} ${open && !s ? 'cur' : ''}" data-l="${i}">${i + 1}<span class="md">${m === 'T' ? '♠' : '▦'}</span>
     ${s ? `<span class="st">${[1, 2, 3].map(k => `<img src="${A(k <= s ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</span>` : ''}</button>`;
  }).join('');
  const r = go(`<div class="shade"></div>${bar(L(c.title))}
   <div class="scroll"><div style="flex:1;min-height:26vh"></div>
    <div class="panel"><div class="muted intro">${esc(L(c.intro))}</div>
     <div class="path">${nodes}</div>
     <div class="col" style="margin-top:18px"><button class="btn black" id="board">${t('board')} · ${done}/10</button>
     <button class="btn red" id="acc" ${done < 10 ? 'disabled' : ''}>${st.solved ? t('solved') : t('accuse')}</button>
     ${done < 10 ? `<div class="muted" style="text-align:center">${t('accuseLocked')}</div>` : ''}</div></div></div>`, '', c.bg);
  r.querySelector('.scroll').style.display = 'flex'; r.querySelector('.scroll').style.flexDirection = 'column';
  onClick(r, '#bk', showCases); onClick(r, '#board', () => showBoard(ci));
  onClick(r, '#acc', () => { if (done >= 10) st.solved ? showFinal(ci, c.culprit, true) : showAccuse(ci); });
  onClick(r, '.lv', b => { const i = +b.dataset.l; if (i === 0 || st.stars[i - 1]) startLevel(ci, i); });
}
function startLevel(ci, lv) {
  const m = LEVEL_MODES[lv], ctx = { ci, lv };
  if (m === 'T') { const L0 = LEVELS[ci][lv]; playTriPeaks(L0.s, ctx, L0); }
  else { const sz = MJ_SIZE[ci][[3, 6, 9].indexOf(lv)]; playMahjong(sz, 7000 + ci * 100 + lv, ctx); }
}
function levelWon(ctx, stars, gained, crit) {
  sfx('win'); vib(30);
  if (ctx && ctx.daily) {
    let bonus = 0, st = streakNow();
    if (!dailyDone()) { st = S.daily.last && dayDiff(S.daily.last, today()) === 1 ? S.daily.streak + 1 : 1; bonus = REW[(st - 1) % 7]; S.daily = { last: today(), streak: st, best: Math.max(st, S.daily.best || 0) }; }
    setCoins(gained + bonus);
    const o = modal(`<h3>${t('dailyWin')}</h3>${starsHtml(stars)}
      ${bonus ? `<img src="${A(bonus >= 300 ? 'ic_chest' : 'ic_coins')}" style="width:90px" alt=""><p>${t('streak')}: <b style="color:var(--gold)">${st}</b> ${st === 1 ? t('dayS') : t('daysP')}<br>${t('streakBonus')}: <b style="color:var(--gold)">+${bonus}</b></p>` : ''}
      <p>${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p><button class="btn" id="ok">${t('continue')}</button>`);
    onClick(o, '#ok', showDaily); return;
  }
  if (!ctx) {
    if (crit === 'py') S.pyWins = S.pyWins || 0; if (crit === 'tp') S.tpWins = (S.tpWins || 0) + 1; if (crit === 'mj') S.mjWins = (S.mjWins || 0) + 1; save();
    const o = modal(`<h3>${t('win')}</h3>${starsHtml(stars)}
      <p>${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p><div class="col"><button class="btn" id="ng">${t('newGame')}</button><button class="btn black" id="ex">${t('exit')}</button></div>`);
    setCoins(gained); onClick(o, '#ng', () => { o.remove(); freeAgain(); }); onClick(o, '#ex', showFree); return;
  }
  const c = CASES[ctx.ci], st = cs(c.id), first = !st.stars[ctx.lv], before = totalStars();
  st.stars[ctx.lv] = Math.max(st.stars[ctx.lv] || 0, stars); setCoins(gained); save();
  const chestNow = CHESTS.some((ch, i) => !(S.chests || []).includes(i) && totalStars() >= ch.s && before < ch.s);
  const clue = L(c.clues)[ctx.lv];
  const o = modal(`${first ? stamp('st_pista') : `<h3>${t('win')}</h3>`}
    ${starsHtml(stars)}${critHtml(crit)}
    <div class="note"><img class="pin" src="${A('pin_r')}" alt=""><b style="font:400 15px Limelight;color:#8e1b20">${t('clue')} ${ctx.lv + 1}</b><br>${esc(clue)}</div>
    <p class="muted">${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p>
    ${chestNow ? `<button class="btn red" id="chest">${t('chestReady')}</button><div style="height:8px"></div>` : ''}
    <button class="btn" id="ok">${t('continue')}</button>`);
  if (first) sfx('stamp');
  onClick(o, '#ok', () => showCase(ctx.ci));
  onClick(o, '#chest', () => { o.remove(); openChest(() => showCase(ctx.ci)); });
}
function levelLost(ctx, extra, why) {
  const o = modal(`<h3>${why || t('lose')}</h3>${extra ? `<button class="btn" id="m5">${extra.label} · ${extra.cost} <img src="${A('ic_coin')}" style="width:22px;vertical-align:middle" alt=""></button><div style="height:10px"></div>` : ''}
   <div class="col"><button class="btn red" id="rt">${t('retry')}</button><button class="btn black" id="ex">${t('exit')}</button></div>`);
  if (extra) onClick(o, '#m5', () => { if (pay(extra.cost)) { o.remove(); extra.fn(); } });
  onClick(o, '#rt', () => { o.remove(); ctx && ctx.daily ? playDaily() : ctx ? startLevel(ctx.ci, ctx.lv) : freeAgain(); });
  onClick(o, '#ex', () => exitTo(ctx));
}

// ---------- tablero de pistas ----------
const susBtn = (c, st, i) => `<button class="sus ${st.crossed.includes(i) ? 'x' : ''}" data-i="${i}"><img src="${A('sus_' + c.id + '_' + i)}" alt=""><span class="xx">✕</span><span class="nm">${esc(c.people[i].n)}<i>${esc(L(c.people[i].r))}</i></span></button>`;
function showBoard(ci) {
  const c = CASES[ci], st = cs(c.id), clues = L(c.clues);
  const sus = [0, 1, 2, 3, 4].map(i => susBtn(c, st, i)).join('');
  const says = [0, 1, 2, 3, 4].map(i => `<div class="say ${st.crossed.includes(i) ? 'x' : ''}"><img src="${A('sus_' + c.id + '_' + i)}" alt=""><div><b>${esc(c.people[i].n)}</b><i>${esc(L(c.people[i].say))}</i></div></div>`).join('');
  const v = c.people[5];
  const notes = clues.map((txt, i) => st.stars[i] ? `<div class="cn"><img class="pin" src="${A(['pin_r', 'pin_g', 'pin_b'][i % 3])}" alt=""><b>${i + 1}</b>${esc(txt)}</div>` : `<div class="cn lk"><b>${i + 1}</b>· · ·</div>`).join('');
  const r = go(`${bar(t('board'))}<div class="scroll">
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px" class="panel vic"><img src="${A('sus_' + c.id + '_5')}" style="width:74px" alt=""><div><b style="color:var(--gold)">${t('victim')}</b><br>${esc(v.n)}<div class="muted">${esc(L(v.r))}</div></div></div>
    <div class="panel" style="background:#140d09b0"><div class="sushead"><b style="font:400 20px Limelight;color:var(--gold)">${t('suspects')}</b><div class="muted" style="margin-bottom:8px">${t('tapCross')}</div></div><div class="sgrid">${sus}</div></div>
    <div class="panel says"><div class="sushead"><b style="font:400 20px Limelight;color:var(--gold)">${t('statements')}</b><div class="muted">${t('statementsD')}</div></div>${says}</div>
    <div class="clues">${notes}</div></div>`, 'cork');
  onClick(r, '#bk', () => showCase(ci));
  onClick(r, '.sus', b => { const i = +b.dataset.i, k = st.crossed.indexOf(i); k < 0 ? st.crossed.push(i) : st.crossed.splice(k, 1); b.classList.toggle('x'); r.querySelectorAll('.say')[i].classList.toggle('x'); save(); });
}
function showAccuse(ci) {
  const c = CASES[ci], st = cs(c.id);
  const sus = [0, 1, 2, 3, 4].map(i => susBtn(c, st, i)).join('');
  const r = go(`<div class="shade"></div>${bar(t('accuse'))}<div class="scroll"><div class="panel"><h3 style="margin:0 0 10px;font:400 26px Limelight;color:var(--gold);text-align:center">${t('whoKiller')}</h3><div class="sgrid">${sus}</div>
    <div style="height:14px"></div><button class="btn black" id="bd">${t('board')}</button></div></div>`, '', c.bg);
  onClick(r, '#bk', () => showCase(ci)); onClick(r, '#bd', () => showBoard(ci));
  onClick(r, '.sus', b => {
    const i = +b.dataset.i, p = c.people[i];
    const ws = c.weapons.map((w, k) => `<button class="wpn" data-w="${k}"><img src="${A(W[w].img)}" alt=""><span>${esc(L(W[w].n))}</span></button>`).join('');
    const o = modal(`<img src="${A('sus_' + c.id + '_' + i)}" style="width:38%" alt=""><h3>${t('confirm')} ${esc(p.n)}</h3><p class="muted">${t('chooseWeapon')}</p><div class="wgrid">${ws}</div><button class="btn black" id="n">${t('cancel')}</button>`, { dismiss: true });
    onClick(o, '#n', () => o.remove());
    onClick(o, '.wpn', wb => {
      o.remove(); const wk = +wb.dataset.w;
      if (i === c.culprit) { const perfect = wk === c.weapon; st.solved = true; st.perfect = st.perfect || perfect; setCoins(200 + (perfect ? 100 : 0)); save(); showFinal(ci, i, false, perfect); }
      else { setCoins(-30); sfx('bad'); vib(80); const w = modal(`${stamp('st_inocente')}<p>${esc(t('wrongTxt').replace('{n}', p.n))}</p><button class="btn" id="ok">${t('board')}</button>`); sfx('stamp'); onClick(w, '#ok', () => showBoard(ci)); }
    });
  });
}
function showFinal(ci, i, again, perfect) {
  const c = CASES[ci], st = cs(c.id);
  const r = go(`<div class="shade"></div>${bar(t('solved'))}<div class="scroll">
    <div class="final"><img class="det" src="${A('det_point')}" alt=""><img class="who" src="${A('sus_' + c.id + '_' + i)}" alt="">${stamp('st_culpable')}</div>
    <div class="panel"><h3 style="margin:0 0 6px;font:400 24px Limelight;color:var(--gold)">${esc(c.people[i].n)}</h3>
    ${again ? '' : `<div class="wres ${perfect ? 'ok' : ''}"><img src="${A(W[c.weapons[c.weapon]].img)}" alt=""><span>${perfect ? t('perfect') : t('wrongWeapon').replace('{w}', L(W[c.weapons[c.weapon]].n))}</span></div>`}
    <p style="margin:0">${esc(L(c.ending))}</p>
    ${again ? '' : `<p class="muted">${t('reward')}: <b style="color:var(--gold)">+${200 + (perfect ? 100 : 0)}</b> ${t('coins')}</p>
      <div class="newback"><img src="${A('back_' + c.backReward)}" alt=""><span>${t('newBack')}</span></div><div class="newback"><img src="${A(c.trophy)}" alt=""><span>${t('newTrophy')}</span></div>`}
    <button class="btn" id="ok">${t('continue')}</button></div></div>`, '', c.bg);
  if (!again) { sfx('stamp'); setTimeout(() => sfx('win'), 400); }
  onClick(r, '#bk', () => showCase(ci)); onClick(r, '#ok', showCases);
}

// ---------- partida libre y ajustes ----------
let freeAgain = () => {};
function showFree() {
  const r = go(`<div class="shade"></div>${bar(t('free'))}<div class="scroll"><div class="modes">
    <h4 class="grp">${t('grpClassic')}</h4>
    <button class="mode" data-m="K"><img src="${A('ace_s')}" alt=""><div><h4>${t('klondike')}</h4><div class="muted">${t('klondikeD')}</div></div></button>
    <button class="mode" data-m="P"><img src="${A('fig_s_K')}" alt=""><div><h4>${t('pyramid')}</h4><div class="muted">${t('pyramidD')}</div></div></button>
    <div class="panel"><div class="opt" style="border:0"><span>${t('klondike')}</span><div class="seg"><button data-d="0" class="${S.draw3 ? '' : 'on'}">${t('draw1')}</button><button data-d="1" class="${S.draw3 ? 'on' : ''}">${t('draw3')}</button></div></div></div>
    <h4 class="grp">${t('grpCase')}</h4>
    <button class="mode" data-m="T"><img src="${A('fig_h_Q')}" alt=""><div><h4>${t('tripeaks')}</h4><div class="muted">${t('tripeaksD')}</div></div></button>
    <button class="mode" data-m="M"><img src="${A('mj_0')}" alt=""><div><h4>${t('mahjong')}</h4><div class="muted">${t('mahjongD')}</div></div></button>
    <div class="panel"><div class="opt" style="border:0"><span>${t('mahjong')}</span><div class="seg">${['small', 'medium', 'large'].map(k => `<button data-z="${k}" class="${(S.mjSize || 'large') === k ? 'on' : ''}">${t('sz_' + k)}</button>`).join('')}</div></div></div>
   </div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '[data-d]', b => { S.draw3 = b.dataset.d === '1'; save(); showFree(); });
  onClick(r, '[data-z]', b => { S.mjSize = b.dataset.z; save(); showFree(); });
  onClick(r, '.mode', b => {
    const m = b.dataset.m;
    if (m === 'K') { freeAgain = () => playKlondike(Date.now() % 1e9); }
    if (m === 'T') { freeAgain = () => playTriPeaks(SEEDS.normal[Math.floor(Math.random() * SEEDS.normal.length)], null); }
    if (m === 'M') { freeAgain = () => playMahjong(S.mjSize || 'large', Date.now() % 1e9, null); }
    if (m === 'P') { freeAgain = () => playPyramid(Date.now() % 1e9); }
    freeAgain();
  });
}
function showSettings() {
  const opt = (lbl, key) => `<div class="opt"><span>${lbl}</span><div class="seg"><button data-k="${key}" data-v="1" class="${S[key] ? 'on' : ''}">${t('on')}</button><button data-k="${key}" data-v="0" class="${S[key] ? '' : 'on'}">${t('off')}</button></div></div>`;
  const q = (k, lbl) => `<button data-q="${k}" class="${S.gfx === k ? 'on' : ''}">${lbl}</button>`;
  const r = go(`<div class="shade"></div>${bar(t('settings'))}<div class="scroll"><div class="panel">
    <div class="opt"><span>${t('lang')}</span><div class="seg">${[['es', 'Español'], ['ca', 'Català'], ['en', 'English']].map(([l, n]) => `<button data-l="${l}" class="${S.lang === l ? 'on' : ''}">${n}</button>`).join('')}</div></div>
  </div><div class="panel sec"><h4>${t('secSound')}</h4>
    <div class="opt"><span>${t('music')}</span><div class="rng"><input type="range" min="0" max="100" step="5" id="vm" value="${S.vm}"><b id="vmv">${S.vm}%</b></div></div>
    <div class="opt"><span>${t('sfx')}</span><div class="rng"><input type="range" min="0" max="100" step="5" id="vs" value="${S.vs}"><b id="vsv">${S.vs}%</b></div></div>
    <div class="opt" style="display:block"><span>${t('melody')}</span><div class="tracks">${['auto', ...ALL_TRACKS].map(k => `<button data-tr="${k}" class="${S.track === k ? 'on' : ''}">${esc(t('tr_' + k))}</button>`).join('')}</div></div>
    ${opt(t('vib'), 'vib')}
  </div><div class="panel sec"><h4>${t('secGfx')}</h4>
    <div class="opt" style="display:block"><span>${t('quality')}</span><div class="tracks q4">${q('auto', t('q_auto'))}${q('high', t('q_high'))}${q('med', t('q_med'))}${q('low', t('q_low'))}</div><div class="muted qd">${t('qd_' + effQ())}</div></div>
    ${opt(t('anim'), 'anim')}${opt(t('big'), 'big')}
    <div class="opt" style="display:block"><span>${t('cardBack')}</span><div class="backs">${Array.from({ length: 26 }, (_, i) => `<button data-b="${i}" class="${S.back === i ? 'on' : ''} ${backOpen(i) ? '' : 'lk'}" style="background-image:url(${A('back_' + i)})" aria-label="${i + 1}">${backOpen(i) ? '' : `<img src="${A('ic_lock')}" alt="">`}</button>`).join('')}</div></div>
  </div><div class="panel sec"><h4>${t('secOther')}</h4>
    ${opt(t('unlockAll'), 'unlockAll')}
    <div style="height:14px"></div><button class="btn" id="rt">${t('replayTut')}</button><div style="height:10px"></div><button class="btn black" id="rs">${t('reset')}</button></div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '[data-l]', b => { S.lang = b.dataset.l; save(); showSettings(); });
  onClick(r, '[data-q]', b => { S.gfx = b.dataset.q; save(); applyGfx(); showSettings(); });
  onClick(r, '[data-k]', b => { S[b.dataset.k] = b.dataset.v === '1'; save(); applyBig(); applyGfx(); if (b.dataset.k === 'vib') vib(40); showSettings(); });
  const vm = r.querySelector('#vm'), vs = r.querySelector('#vs');
  vm.addEventListener('input', () => { S.vm = +vm.value; r.querySelector('#vmv').textContent = S.vm + '%'; save(); ac(); applyVol(); if (S.vm > 0 && !musicOn) music(true); if (!S.vm) music(false); });
  vs.addEventListener('input', () => { S.vs = +vs.value; r.querySelector('#vsv').textContent = S.vs + '%'; save(); ac(); applyVol(); });
  vs.addEventListener('change', () => sfx('match'));
  onClick(r, '[data-tr]', b => { S.track = b.dataset.tr; save(); r.querySelectorAll('[data-tr]').forEach(x => x.classList.toggle('on', x === b)); musicOn = false; music(true); });
  onClick(r, '[data-b]', b => {
    const i = +b.dataset.b; if (backOpen(i)) { S.back = i; save(); showSettings(); return; }
    const chB = CHESTS.find(c => c.back === i), caB = CASES.find(c => c.backReward === i);
    let how = i >= 12 && i < 16 ? t('backBuy').replace('{n}', 400) : chB ? t('backStars').replace('{n}', chB.s) : caB ? t('backCase').replace('{c}', L(caB.title)) : '';
    const o = modal(`<img src="${A('back_' + i)}" style="width:40%;border-radius:10px" alt=""><p>${esc(how)}</p>${i >= 12 && i < 16 ? `<button class="btn" id="buy">${t('buy')} · 400</button><div style="height:8px"></div>` : ''}<button class="btn black" id="n">${t('cancel')}</button>`, { dismiss: true });
    onClick(o, '#n', () => o.remove()); onClick(o, '#buy', () => { if (pay(400)) { S.backs = S.backs || []; S.backs.push(i); S.back = i; save(); o.remove(); showSettings(); } });
  });
  onClick(r, '#rt', () => { ['tp', 'kl', 'mj', 'py', 'lock', 'bomb', 'gift', 'goal'].forEach(k => delete S['tut_' + k]); save(); toast('✓'); });
  onClick(r, '#rs', () => { const o = modal(`<h3>${t('reset')}</h3><p>${t('resetQ')}</p><div class="col"><button class="btn red" id="y">${t('reset')}</button><button class="btn black" id="n">${t('cancel')}</button></div>`, { dismiss: true }); onClick(o, '#n', () => o.remove()); onClick(o, '#y', () => { const l = S.lang; S = def(); S.lang = l; save(); showTitle(); }); });
}

// ---------- despacho ----------
const FURN = [
  { id: 'fu_fan', p: 250, x: 17, y: 9, w: 26 }, { id: 'fu_radio', p: 300, x: 27, y: 49.2, w: 9 }, { id: 'fu_coat', p: 150, x: 70.5, y: 61, w: 10 },
  { id: 'fu_file', p: 300, x: 54, y: 62, w: 12 }, { id: 'fu_palm', p: 150, x: 82, y: 98, w: 17 }, { id: 'fu_globe', p: 250, x: 60, y: 80, w: 14 },
  { id: 'fu_safe', p: 500, x: 79, y: 76, w: 18 }, { id: 'fu_gramo', p: 350, x: 38, y: 92, w: 18 }, { id: 'fu_chair', p: 600, x: 0, y: 98, w: 32 }];
const TPOS = { tr_lens: [52, 25.4, 7], tr_badge: [60, 25.4, 6.5], tr_cup: [52.5, 29.8, 6.5], tr_clock: [60.5, 29.8, 6.5], tr_photo: [52, 34.5, 8], tr_train: [59.5, 34.5, 8.5],
  tr_roulette: [52.5, 38.8, 7], tr_medal: [60.5, 38.8, 7], tr_ticket: [52, 43, 8], tr_zep: [60, 43, 8], tr_key: [85.5, 33.5, 12], tr_mask: [87.5, 37.7, 8.5], tr_anchor: [87.5, 41.5, 8.5], tr_chip: [87.5, 45.1, 8.5] };
function showOffice() {
  const items = [];
  TROPHIES.filter(x => TPOS[x.id]).forEach(x => { const [l, tp, w] = TPOS[x.id]; items.push({ html: `<button class="oi tro ${x.how() ? '' : 'sil'}" data-t="${x.id}" style="left:${l}%;top:${tp}%;width:${w}%"><img src="${A(x.id)}" alt=""></button>`, y: tp }); });
  FURN.forEach(f => { if ((S.furn || []).includes(f.id)) items.push({ html: `<div class="oi" style="left:${f.x}%;top:${f.y}%;width:${f.w}%"><img src="${A(f.id)}" alt=""></div>`, y: f.y }); });
  const shop = FURN.map(f => { const own = (S.furn || []).includes(f.id); return `<button class="fs ${own ? 'own' : ''}" data-f="${f.id}"><img src="${A(f.id)}" alt=""><span>${own ? '✓' : `<img src="${A('ic_coin')}" alt="">${f.p}`}</span></button>`; }).join('');
  const got = TROPHIES.filter(x => x.how()).length;
  const r = go(`${bar(t('office'))}<div class="ofw"><div class="room" style="background-image:url(${A('bg_office')})">${items.sort((a, b) => a.y - b.y).map(x => x.html).join('')}</div></div>
    <div class="oshop"><div class="tgrid">${TROPHIES.filter(x => !TPOS[x.id]).map(x => `<button class="tro ${x.how() ? '' : 'sil'}" data-t="${x.id}"><img src="${A(x.id)}" alt=""></button>`).join('')}</div><div class="muted" style="text-align:center">${t('trophies')}: <b style="color:var(--gold)">${got}/${TROPHIES.length}</b> · ${t('shopF')}</div><div class="fsl">${shop}</div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '.tro', b => { const x = TROPHIES.find(q => q.id === b.dataset.t); const ok = x.how();
    const how = x.h === 'h_case' ? t('h_case').replace('{c}', L(CASES[x.c].title)) : x.h === 'h_stars' ? t('h_stars').replace('{n}', x.n) : t(x.h);
    const o = modal(`<img src="${A(x.id)}" style="width:40%;${ok ? '' : 'filter:brightness(0) opacity(.5)'}" alt=""><h3>${esc(t(x.id))}</h3><p>${ok ? t('trophyGot') : esc(how)}</p><button class="btn" id="ok">OK</button>`, { dismiss: true }); onClick(o, '#ok', () => o.remove()); });
  onClick(r, '.fs', b => { const f = FURN.find(q => q.id === b.dataset.f); if ((S.furn || []).includes(f.id)) return;
    const o = modal(`<img src="${A(f.id)}" style="width:40%" alt=""><h3>${esc(t(f.id))}</h3><button class="btn" id="y">${t('buy')} · ${f.p}</button><div style="height:8px"></div><button class="btn black" id="n">${t('cancel')}</button>`, { dismiss: true });
    onClick(o, '#n', () => o.remove()); onClick(o, '#y', () => { if (pay(f.p)) { S.furn.push(f.id); save(); o.remove(); sfx('match'); showOffice(); } }); });
}
function applyBig() { document.documentElement.classList.toggle('big', !!S.big); }
function effQ() { if (S.gfx !== 'auto') return S.gfx; const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4; return c <= 4 || m <= 2 ? 'med' : 'high'; }
function applyGfx() { const h = document.documentElement, q = effQ(); ['high', 'med', 'low'].forEach(k => h.classList.toggle('q-' + k, k === q)); h.classList.toggle('noanim', !S.anim || q === 'low'); applyFx(); }
applyBig(); applyGfx();

// ---------- estructura común de partida ----------
function gameShell(title, tools, bg, ctx) {
  const r = go(`${bar(title)}<div class="hud" id="hud"></div><div id="board" style="--back:url(${A('back_' + S.back)})"></div><div class="tools">${tools.map(x => `<button class="tool" id="${x.id}"><img src="${A(x.ic)}" alt=""><span>${x.l}</span>${x.c ? `<small>${x.c}</small>` : ''}</button>`).join('')}</div>`, '', bg);
  onClick(r, '#bk', () => { if (COACH) COACH.stop(); exitTo(ctx); });
  return { r, board: r.querySelector('#board'), hud: r.querySelector('#hud') };
}
function howOnce(key, txt) { if (S['how_' + key]) return; S['how_' + key] = 1; save(); const o = modal(`<p style="font-size:18px">${txt}</p><button class="btn" id="ok">OK</button>`); onClick(o, '#ok', () => o.remove()); }

// ---------- TRIPEAKS ----------
const KIDS = []; (function () { for (let p = 0; p < 3; p++) KIDS[p] = [3 + 2 * p, 4 + 2 * p]; for (let i = 0; i < 6; i++) { const p = i >> 1, k = i & 1; KIDS[3 + i] = [9 + 3 * p + k, 10 + 3 * p + k]; } for (let i = 0; i < 9; i++) KIDS[9 + i] = [18 + i, 19 + i]; for (let i = 18; i < 28; i++) KIDS[i] = []; })();
const UNIT = i => i < 3 ? [3 * i + 1.5, 0] : i < 9 ? [3 * ((i - 3) >> 1) + ((i - 3) & 1) + 1, 1] : i < 18 ? [i - 9 + .5, 2] : [i - 18, 3];
function playTriPeaks(seed, ctx, spec) {
  spec = spec || { sp: [] };
  const lvlTitle = ctx && ctx.daily ? t('daily') : ctx ? `${t('level')} ${ctx.lv + 1}` : t('tripeaks');
  const { r, board, hud } = gameShell(lvlTitle, [{ id: 'tu', ic: 'ic_undo', l: t('undo'), c: 5 }, { id: 'tw', ic: 'ic_wild', l: t('wild'), c: 30 }, { id: 'tp', ic: 'ic_peek', l: t('peek'), c: 10 }, { id: 'ts', ic: 'ic_shuffle', l: t('shuffle'), c: 20 }], 'bg_table', ctx);
  const d = deal(seed), SP = spec.sp;
  const LOCKS = SP.filter(x => x.t === 'lock').map(x => x.i), BOMBS = SP.filter(x => x.t === 'bomb'), GIFTS = SP.filter(x => x.t === 'gift').map(x => x.i);
  let G = { T: d.slice(0, 28), rem: Array(28).fill(false), stock: d.slice(29).reverse(), waste: [d[28]], streak: 0, best: 0, gain: 0, peek: false, lo: LOCKS.map(() => false), mv: 0, help: false, bonus: 0 };
  let over = false;
  const hist = [], els = {};
  [...d].forEach(c => els[c] = makeCard(board, c));
  // marcas de cartas especiales
  SP.forEach(x => {
    const el = els[G.T[x.i]], m = document.createElement('div'); m.className = 'spc spc-' + x.t;
    if (x.t === 'lock') m.innerHTML = `<img src="${A('ic_lock')}" alt=""><img class="ss" src="${A('suit_' + SU[suit(G.T[x.i])])}" alt="">`;
    if (x.t === 'bomb') m.innerHTML = `<img src="${A('sp_time')}" alt=""><b></b>`;
    if (x.t === 'gift') m.innerHTML = `<img src="${A('ic_chest')}" alt="">`;
    el.appendChild(m); el.dataset.sp = x.t;
  });
  const unlock = w => { if (w === 52) return; LOCKS.forEach((i, b) => { if (!G.lo[b] && suit(G.T[i]) === suit(w)) { G.lo[b] = true; if (!G.rem[i]) { const e = els[G.T[i]]; e.classList.add('opened'); } } }); };
  unlock(G.waste[0]);
  const wildEls = [];
  let cw, ch, step, x0, y0, sx, sy, wx;
  function geo() {
    const W = board.clientWidth, H = board.clientHeight;
    cw = Math.min(Math.max((W - 10) / 10.15, W * .15), (H * .55) / (2.56 * 1.4), 86); ch = cw * 1.4; step = Math.min((W - 10 - cw) / 9, cw * 1.06);
    x0 = (W - (step * 9 + cw)) / 2; y0 = Math.max(8, (H - (ch * 2.56 + ch * 1.5)) / 3);
    sy = y0 + ch * 2.56 + ch * .55; sx = W / 2 - cw * 1.7; wx = W / 2 + cw * .55;
    board.style.setProperty('--cw', cw + 'px'); board.style.setProperty('--ch', ch + 'px');
  }
  const locked = i => { const b = LOCKS.indexOf(i); return b >= 0 && !G.lo[b]; };
  const free = i => !G.rem[i] && KIDS[i].every(k => G.rem[k]);
  const top = () => G.waste[G.waste.length - 1];
  const fits = c => { const w = top(); if (w === 52) return true; const dd = Math.abs(rank(c) - rank(w)); return dd === 1 || dd === 12; };
  const can = i => free(i) && !locked(i) && fits(G.T[i]);
  const goal = () => !spec.obj ? '' : spec.obj.startsWith('stock') ? t('obj_stock').replace('{n}', spec.obj.slice(5)) : t('obj_combo').replace('{n}', spec.obj.slice(5));
  const goalMet = () => !spec.obj ? false : spec.obj.startsWith('stock') ? G.stock.length >= +spec.obj.slice(5) : G.best >= +spec.obj.slice(5);
  function render() {
    geo();
    G.T.forEach((c, i) => { if (G.rem[i]) return; const [u, row] = UNIT(i); place(els[c], x0 + u * step, y0 + row * ch * .52, 10 + row * 30 + Math.round(u * 2), !free(i)); els[c].classList.toggle('lk', locked(i)); });
    BOMBS.forEach(b => { if (!G.rem[b.i]) { const left = b.n - G.mv; const e = els[G.T[b.i]].querySelector('.spc b'); e.textContent = left; e.parentNode.classList.toggle('hot', left <= 3); } });
    G.stock.forEach((c, k) => place(els[c], sx - Math.min(k, 12) * .6, sy - Math.min(k, 12) * .6, 100 + k, !(G.peek && k === G.stock.length - 1)));
    let wi = 0; G.waste.forEach((c, k) => { const el = c === 52 ? (wildEls[wi++] || (wildEls[wi - 1] = makeCard(board, 52))) : els[c]; place(el, wx + Math.min(G.waste.length - 1 - k, 3) * -2, sy, 200 + k, false); el.style.display = ''; el.classList.remove('lk'); });
    wildEls.slice(wi).forEach(el => el.style.display = 'none');
    hud.innerHTML = `<span>${t('stock')}: <b>${G.stock.length}</b> · ${t('combo')}: <b>${G.streak}</b> · +<b>${G.gain + G.bonus}</b></span>${spec.obj ? `<span class="goal ${goalMet() ? 'ok' : ''}"><img src="${A('ic_star')}" alt="">${esc(goal())}</span>` : ''}`;
  }
  function snap() { hist.push(JSON.stringify(G)); if (hist.length > 60) hist.shift(); }
  function check() {
    if (over) return;
    if (G.rem.every(x => x)) {
      over = true; const gain = 20 + G.gain + G.bonus + G.stock.length * 2;
      let stars, crit = null;
      if (spec.obj) { crit = [[t('crit_win'), true], [t('crit_noHelp'), !G.help], [goal(), goalMet()]]; stars = crit.filter(x => x[1]).length; }
      else stars = 1 + (G.stock.length >= 5) + (G.best >= 7);
      cascade(board); if (ctx && ctx.daily) S.tpWins = (S.tpWins || 0) + 1; setTimeout(() => levelWon(ctx, stars, gain, ctx ? crit : 'tp'), 1100); return;
    }
    const boom = BOMBS.find(b => !G.rem[b.i] && G.mv >= b.n);
    if (boom) { over = true; const e = els[G.T[boom.i]]; e.classList.add('boom'); sfx('bad'); vib(120); setTimeout(() => levelLost(ctx, null, t('timeUp')), 700); return; }
    if (!G.stock.length && !G.T.some((c, i) => can(i))) { over = true; setTimeout(() => levelLost(ctx, { label: t('more5'), cost: 40, fn: () => { over = false; addFive(); } }), 400); }
  }
  function addFive() {
    // se recuperan 5 cartas del descarte (menos la de arriba); la primera que se roba siempre encaja con alguna carta libre
    const topC = top(), pool = G.waste.filter((c, k) => c !== 52 && k < G.waste.length - 1);
    const freeR = G.T.map((c, i) => free(i) && !locked(i) ? rank(c) : -1).filter(x => x >= 0);
    const helps = c => freeR.some(r => { const dd = Math.abs(r - rank(c)); return dd === 1 || dd === 12; });
    const r2 = rng(seed * 7 + G.waste.length); shuffleArr(pool, r2);
    const good = pool.filter(helps), pick = [];
    if (good.length) pick.push(good[0]);
    for (const c of pool) { if (pick.length >= 5) break; if (!pick.includes(c)) pick.push(c); }
    G.waste = G.waste.filter(c => !pick.includes(c));
    if (G.waste[G.waste.length - 1] !== topC) G.waste.push(topC);
    G.stock = pick.slice(1).reverse().concat(pick[0] !== undefined ? [pick[0]] : []);
    G.help = true; render(); toast('+' + pick.length, 30);
  }
  board.addEventListener('click', e => {
    if (over) return;
    const el = hitCard(e); if (!el) return; const c = +el.dataset.c;
    const i = G.T.indexOf(c);
    if (i >= 0 && !G.rem[i]) {
      if (!free(i)) return;
      if (locked(i) || !fits(c)) { el.classList.add('shake'); sfx('bad'); if (locked(i)) toast(t('lockedCard'), 20); setTimeout(() => el.classList.remove('shake'), 300); return; }
      snap(); G.rem[i] = true; G.waste.push(c); G.streak++; G.best = Math.max(G.best, G.streak); G.gain += Math.min(G.streak, 5); G.peek = false; G.mv++; unlock(c);
      if (GIFTS.includes(i)) { G.bonus += 25; toast('+25', 30); sfx('match'); }
      sfx('card'); if (G.streak >= 3 && G.streak % 3 === 0) { toast(`${t('combo')} ×${G.streak}`); vib(25); }
      render(); check(); cev('play'); return;
    }
    if (G.stock.includes(c)) draw();
  });
  function draw() { if (!G.stock.length) return; snap(); const c = G.stock.pop(); G.waste.push(c); G.streak = 0; G.peek = false; G.mv++; unlock(c); sfx('card'); render(); check(); cev('draw'); }
  const help = (n, fn) => { if (over || !pay(n)) return; G.help = true; fn(); };
  onClick(r, '#tu', () => { if (!hist.length || over) return; if (!pay(5)) return; const h = G.help; G = JSON.parse(hist.pop()); G.help = true; render(); });
  onClick(r, '#tw', () => { if (top() === 52) return; help(30, () => { snap(); G.waste.push(52); G.streak = 0; render(); }); });
  onClick(r, '#tp', () => { if (!G.stock.length || G.peek) return; help(10, () => { G.peek = true; render(); }); });
  onClick(r, '#ts', () => { if (G.stock.length < 2) return; help(20, () => { snap(); shuffleArr(G.stock, rng(Date.now() % 1e9)); render(); }); });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => ro.disconnect();
  window.__G = () => ({ G, free, fits, can, LOCKS, BOMBS });
  render();
  const elOf = c => [...board.querySelectorAll('.card')].find(e => +e.dataset.c === c);
  const playable = () => { for (let i = 27; i >= 0; i--) if (can(i)) return G.T[i]; return null; };
  if (!S.tut_tp) tutOnce('tp', [
    { el: () => elOf(top()), text: t('tp1') },
    { el: () => elOf(playable()), text: t('tp2'), wait: 'play', skip: () => playable() === null },
    { el: () => elOf(G.stock[G.stock.length - 1]), text: t('tp3'), wait: 'draw', skip: () => !G.stock.length },
    { el: () => r.querySelector('.tools'), text: t('tp4') },
    ...(spec.obj ? [{ el: () => hud.querySelector('.goal'), text: t('tpGoal') }] : [])]);
  else {
    const steps = [];
    if (spec.obj && !S.tut_goal) { S.tut_goal = 1; steps.push({ el: () => hud.querySelector('.goal'), text: t('tpGoal') }); }
    ['lock', 'bomb', 'gift'].forEach(k => { const x = SP.find(s => s.t === k); if (x && !S['tut_' + k]) { S['tut_' + k] = 1; steps.push({ el: () => els[G.T[x.i]], text: t('sp_' + k) }); } });
    if (steps.length) { save(); coach(steps); }
  }
}
function cascade(board) {
  if (document.documentElement.classList.contains('noanim')) return;
  const cards = [...board.querySelectorAll('.card')]; const H = board.clientHeight;
  cards.forEach((el, k) => setTimeout(() => { el.style.transition = 'transform 1s cubic-bezier(.4,0,.9,.6), opacity 1s'; el.style.transform = `translate(${(Math.random() - .5) * 300}px, ${H}px) rotate(${(Math.random() - .5) * 540}deg)`; el.style.opacity = '.2'; }, k * 18));
  const fx = document.createElement('img'); fx.src = A('fx_confetti'); fx.className = 'fxc'; board.appendChild(fx);
}
const vib = ms => { if (S.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

// ---------- KLONDIKE ----------
function playKlondike(seed) {
  const { r, board, hud } = gameShell(t('klondike'), [{ id: 'ku', ic: 'ic_undo', l: t('undo') }, { id: 'kn', ic: 'ic_shuffle', l: t('newGame') }, { id: 'ka', ic: 'ic_wild', l: t('auto') }], 'bg_table', null);
  const d = deal(seed), els = {}; d.forEach(c => els[c] = makeCard(board, c));
  let G = { tab: [], stock: [], waste: [], fd: [[], [], [], []], moves: 0 }; let k = 0;
  for (let i = 0; i < 7; i++) { G.tab[i] = []; for (let j = 0; j <= i; j++) G.tab[i].push({ c: d[k++], up: j === i }); }
  G.stock = d.slice(k); const hist = [];
  const slots = document.createElement('div'); board.appendChild(slots);
  let cw, ch, gap, W, H;
  function geo() { W = board.clientWidth; H = board.clientHeight; cw = Math.min((W - 8) / 7.25, 84); ch = cw * 1.4; gap = (W - 7 * cw) / 8; board.style.setProperty('--cw', cw + 'px'); board.style.setProperty('--ch', ch + 'px'); }
  const X = i => gap + i * (cw + gap);
  function render() {
    geo(); const ty = 8 + ch + 14;
    slots.innerHTML = `<div class="slot" style="left:${X(0)}px;top:8px">↻</div>` + [0, 1, 2, 3].map(s => `<div class="slot" style="left:${X(3 + s)}px;top:8px"><img src="${A('suit_' + SU[s])}" alt=""></div>`).join('') + G.tab.map((_, i) => `<div class="slot" style="left:${X(i)}px;top:${ty}px">K</div>`).join('');
    G.stock.forEach((c, j) => place(els[c], X(0), 8, 10 + j, true));
    const n3 = S.draw3 ? 3 : 1; G.waste.forEach((c, j) => { const off = Math.max(0, j - (G.waste.length - n3)); place(els[c], X(1) + off * cw * .3, 8, 100 + j, false); });
    G.fd.forEach((f, s) => f.forEach((c, j) => place(els[c], X(3 + s), 8, 100 + j, false)));
    G.tab.forEach((col, i) => {
      let need = 0; col.forEach((x, j) => { if (j < col.length - 1) need += x.up ? .3 : .15; });
      const avail = H - ty - ch - 6, f = need * ch > avail ? avail / (need * ch) : 1; let y = ty;
      col.forEach((x, j) => { place(els[x.c], X(i), y, 200 + j, !x.up); y += (x.up ? .3 : .15) * ch * f; });
    });
    hud.innerHTML = `${t('stock')}: <b>${G.stock.length}</b>`;
    const all = !G.stock.length && !G.waste.length && G.tab.every(col => col.every(x => x.up));
    r.querySelector('#ka').disabled = !all;
  }
  const snap = () => { hist.push(JSON.stringify(G)); if (hist.length > 100) hist.shift(); };
  const canFd = c => { const f = G.fd[suit(c)]; return f.length ? rank(f[f.length - 1]) === rank(c) - 1 : rank(c) === 0; };
  const canTab = (c, col) => { if (!col.length) return rank(c) === 12; const tp = col[col.length - 1]; return tp.up && warm(tp.c) !== warm(c) && rank(tp.c) === rank(c) + 1; };
  function flipTops() { G.tab.forEach(col => { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; }); }
  function win() { if (G.fd.every(f => f.length === 13)) { S.klWins = (S.klWins || 0) + 1; save(); cascade(board); setTimeout(() => levelWon(null, 3, 60), 1100); } }
  function tryMove(c) {
    // origen
    let src = null, run = [c];
    if (G.waste[G.waste.length - 1] === c) src = { t: 'w' };
    else if (G.fd.some(f => f[f.length - 1] === c)) src = { t: 'f' };
    else G.tab.forEach((col, i) => { const j = col.findIndex(x => x.c === c); if (j >= 0 && col[j].up) { src = { t: 't', i, j }; run = col.slice(j).map(x => x.c); } });
    if (!src) return false;
    const takeOut = () => { if (src.t === 'w') G.waste.pop(); else if (src.t === 'f') G.fd[suit(c)].pop(); else G.tab[src.i].splice(src.j); };
    if (run.length === 1 && src.t !== 'f' && canFd(c)) { snap(); takeOut(); G.fd[suit(c)].push(c); flipTops(); sfx('match'); render(); win(); cev('move'); return true; }
    const order = G.tab.map((col, i) => i).filter(i => !(src.t === 't' && src.i === i)).sort((a, b) => (G.tab[a].length ? 0 : 1) - (G.tab[b].length ? 0 : 1));
    for (const i of order) if (canTab(c, G.tab[i])) { if (rank(c) === 12 && src.t === 't' && src.j === 0) continue; snap(); takeOut(); run.forEach(x => G.tab[i].push({ c: x, up: true })); flipTops(); sfx('card'); render(); cev('move'); return true; }
    return false;
  }
  board.addEventListener('click', e => {
    const el = hitCard(e), sl = e.target.closest('.slot');
    if (el && G.stock.includes(+el.dataset.c) || sl && !el && parseFloat(sl.style.top) < 20 && parseFloat(sl.style.left) < X(1)) {
      snap(); if (!G.stock.length) { G.stock = G.waste.reverse(); G.waste = []; } else { for (let n = 0; n < (S.draw3 ? 3 : 1) && G.stock.length; n++) G.waste.push(G.stock.pop()); } sfx('card'); render(); cev('draw'); return;
    }
    if (!el) return; const c = +el.dataset.c;
    if (!tryMove(c)) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 300); }
  });
  onClick(r, '#ku', () => { if (hist.length) { G = JSON.parse(hist.pop()); render(); } });
  onClick(r, '#kn', () => playKlondike(Date.now() % 1e9));
  onClick(r, '#ka', () => {
    const step = () => { for (let s = 0; s < 4; s++) { const f = G.fd[s]; const want = f.length; let found = null; G.tab.forEach(col => { const tp = col[col.length - 1]; if (tp && suit(tp.c) === s && rank(tp.c) === want) found = tp.c; }); if (found !== null) { tryMove(found); setTimeout(step, 110); return; } } };
    step();
  });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => ro.disconnect();
  window.__G = () => ({ G, set: g => { G = g; render(); } });
  render();
  const elOf = c => [...board.querySelectorAll('.card')].find(e => +e.dataset.c === c);
  function findMove() {
    const cands = [];
    if (G.waste.length) cands.push([G.waste[G.waste.length - 1], -1, 1]);
    G.tab.forEach((col, i) => { const j = col.findIndex(x => x.up); if (j >= 0) { cands.push([col[col.length - 1].c, i, 1]); cands.push([col[j].c, i, col.length - j, j]); } });
    for (const [c, src, len, j] of cands) { if (len === 1 && canFd(c)) return c; for (let i = 0; i < 7; i++) if (i !== src && canTab(c, G.tab[i]) && !(rank(c) === 12 && j === 0)) return c; }
    return null;
  }
  tutOnce('kl', [
    { el: () => elOf(findMove()), text: t('kl1'), wait: 'move', skip: () => findMove() === null },
    { el: () => G.stock.length ? elOf(G.stock[G.stock.length - 1]) : null, text: t('kl2'), wait: 'draw' },
    { el: () => slots.children[1], text: t('kl3') },
    { el: () => r.querySelector('.tools'), text: t('kl4') }]);
}

// ---------- PIRÁMIDE ----------
// 28 cartas en 7 filas; se quitan parejas que sumen 13 (A=1, J=11, Q=12) y la K sola. 3 vueltas al mazo.
function playPyramid(seed) {
  const { r, board, hud } = gameShell(t('pyramid'), [{ id: 'pu', ic: 'ic_undo', l: t('undo') }, { id: 'ph', ic: 'ic_peek', l: t('hint') }, { id: 'pn', ic: 'ic_shuffle', l: t('newGame') }], 'bg_table', null);
  const d = deal(seed), els = {}; d.forEach(c => els[c] = makeCard(board, c));
  const val = c => rank(c) + 1, ROWS = 7, idx = (row, i) => row * (row + 1) / 2 + i;
  let G = { P: d.slice(0, 28), rem: Array(28).fill(false), stock: d.slice(28), waste: [], pass: 1, sel: null }, over = false, helped = false;
  const hist = [];
  const kids = k => { let row = 0; while (idx(row + 1, 0) <= k) row++; const i = k - idx(row, 0); return row === ROWS - 1 ? [] : [idx(row + 1, i), idx(row + 1, i + 1)]; };
  const free = k => !G.rem[k] && kids(k).every(j => G.rem[j]);
  const wTop = () => G.waste[G.waste.length - 1];
  const sTop = () => G.stock[G.stock.length - 1];
  let cw, ch, W, H, BY = 0;
  function render() {
    W = board.clientWidth; H = board.clientHeight;
    cw = Math.min((W - 16) / 7.4, (H - 20) / (1.4 * (1 + 6 * .5) + 1.4 * 1.25), 84); ch = cw * 1.4;
    board.style.setProperty('--cw', cw + 'px'); board.style.setProperty('--ch', ch + 'px');
    const gap = cw * 1.04, y0 = Math.max(10, (H - ch * 5.4) / 2.6);
    for (let row = 0; row < ROWS; row++) for (let i = 0; i <= row; i++) {
      const k = idx(row, i), el = els[G.P[k]]; if (G.rem[k]) { el.style.display = 'none'; continue; }
      el.style.display = ''; place(el, W / 2 - (row + 1) * gap / 2 + i * gap, y0 + row * ch * .5, 10 + row, false);
      el.classList.toggle('lk', !free(k)); el.classList.toggle('hl', G.sel === 'p' + k);
    }
    const by = BY = y0 + 6 * ch * .5 + ch + ch * .3, sx = W / 2 - cw * 1.35, wx = W / 2 + cw * .35;
    G.stock.forEach((c, j) => { const el = els[c]; el.style.display = ''; place(el, sx - Math.min(j, 10) * .5, by - Math.min(j, 10) * .5, 100 + j, true); el.classList.remove('hl', 'lk'); });
    const live = new Set([...G.stock, ...G.waste, ...G.P.filter((_, k) => !G.rem[k])]);
    d.forEach(c => { if (!live.has(c)) { els[c].style.display = 'none'; els[c].classList.remove('hl'); } });
    const vis = new Set(G.waste.slice(-3));
    G.waste.forEach((c, j) => { const el = els[c]; el.style.display = vis.has(c) ? '' : 'none'; place(el, wx + (j - G.waste.length + 1) * -2, by, 200 + j, false); el.classList.remove('lk'); el.classList.toggle('hl', G.sel === 'w' && c === wTop()); });
    hud.innerHTML = `${t('stock')}: <b>${G.stock.length}</b> · ${t('passes')}: <b>${G.pass}/3</b> · ${t('left')}: <b>${G.rem.filter(x => !x).length}</b>`;
  }
  const snap = () => { hist.push(JSON.stringify(G)); if (hist.length > 80) hist.shift(); };
  const cardOf = s => s === 'w' ? wTop() : G.P[+s.slice(1)];
  const take = s => { if (s === 'w') G.waste.pop(); else G.rem[+s.slice(1)] = true; };
  function anyMove() {
    const av = []; for (let k = 0; k < 28; k++) if (free(k)) av.push('p' + k); if (G.waste.length) av.push('w');
    for (const a of av) { if (val(cardOf(a)) === 13) return [a]; for (const b of av) if (a !== b && val(cardOf(a)) + val(cardOf(b)) === 13) return [a, b]; }
    return null;
  }
  function check() {
    if (over) return;
    if (G.rem.every(x => x)) { over = true; S.pyWins = (S.pyWins || 0) + 1; save(); cascade(board); const stars = 1 + (G.pass === 1) + !helped; setTimeout(() => levelWon(null, stars, 40 + (3 - G.pass) * 20, 'py'), 1100); return; }
    if (!anyMove() && !G.stock.length && G.pass >= 3) { over = true; setTimeout(() => levelLost(null), 400); }
  }
  function pick(s) {
    const c = cardOf(s);
    if (val(c) === 13) { snap(); take(s); G.sel = null; sfx('match'); render(); check(); cev('pair'); return; }
    if (!G.sel) { G.sel = s; sfx('card'); render(); cev('sel'); return; }
    if (G.sel === s) { G.sel = null; render(); return; }
    if (val(cardOf(G.sel)) + val(c) === 13) { snap(); const a = G.sel; G.sel = null; take(a); take(s); sfx('match'); render(); check(); cev('pair'); return; }
    G.sel = s; sfx('card'); render();
  }
  board.addEventListener('click', e => {
    if (over) return; const el = hitCard(e); if (!el) return; e.__h = 1; const c = +el.dataset.c;
    if (c === sTop()) { snap(); G.waste.push(G.stock.pop()); G.sel = null; sfx('card'); render(); check(); cev('draw'); return; }
    if (c === wTop()) { pick('w'); return; }
    const k = G.P.indexOf(c); if (k >= 0 && free(k)) pick('p' + k); else if (k >= 0) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 300); }
  });
  board.addEventListener('click', e => {
    if (over || e.__h || hitCard(e) || G.stock.length || G.pass >= 3 || !G.waste.length) return;
    const by = BY, sx = W / 2 - cw * 1.35, rr = board.getBoundingClientRect(), x = e.clientX - rr.left, y = e.clientY - rr.top;
    if (x > sx - 6 && x < sx + cw + 6 && y > by - 6 && y < by + ch + 6) { snap(); G.stock = G.waste.reverse(); G.waste = []; G.pass++; G.sel = null; sfx('card'); render(); check(); }
  });
  const slot = document.createElement('div'); slot.className = 'slot'; slot.textContent = '↻'; board.appendChild(slot);
  const slotPos = () => { const by = BY; slot.style.left = (W / 2 - cw * 1.35) + 'px'; slot.style.top = by + 'px'; slot.style.opacity = G.pass >= 3 ? .25 : 1; };
  onClick(r, '#pu', () => { if (!hist.length || over) return; G = JSON.parse(hist.pop()); render(); slotPos(); });
  onClick(r, '#ph', () => { const m = anyMove(); helped = true; if (!m) { const el = G.stock.length ? els[sTop()] : slot; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); toast(G.stock.length ? t('pyDraw') : t('pyRecycle'), 20); return; }
    m.forEach(s => { const el = els[cardOf(s)]; el.classList.add('hl'); setTimeout(() => el.classList.remove('hl'), 1500); }); });
  onClick(r, '#pn', () => playPyramid(Date.now() % 1e9));
  const ro = new ResizeObserver(() => { render(); slotPos(); }); ro.observe(board); cleanup = () => ro.disconnect();
  window.__G = () => ({ G, free, anyMove, val, cardOf });
  render(); slotPos();
  tutOnce('py', [
    { el: () => board.querySelector('.card:not(.lk):not(.down)'), text: t('py1') },
    { el: () => els[sTop()], text: t('py2') },
    { el: () => r.querySelector('.tools'), text: t('py3') }]);
}

// ---------- MAHJONG ----------
function layout(kind) {
  // pirámides centradas, cada capa una casilla más pequeña por cada lado
  const P = [], rect = (x0, y0, w, h, z) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.push([x0 + x, y0 + y, z]); };
  const pyr = (w, h) => { let z = 0; while (w > 0 && h > 0) { rect(z, z, w, h, z); w -= 2; h -= 2; z++; } };
  if (kind === 'small') { rect(0, 0, 8, 6, 0); rect(1, 1, 6, 4, 1); rect(2, 2, 4, 2, 2); return { P, cols: 8, rows: 6 }; }   // 80 fichas
  if (kind === 'medium') { pyr(8, 8); return { P, cols: 8, rows: 8 }; }                                              // 120 fichas
  pyr(9, 8); P.push([4, 3, 4]); P.push([4, 4, 4]); return { P, cols: 9, rows: 8 };                                    // 144 fichas
}
function mjFree(tiles, t0) {
  if (t0.gone) return false; const [x, y, z] = t0.p;
  let occ = tiles.__occ; if (!occ || tiles.__n !== tiles.reduce((a, q) => a + (q.gone ? 0 : 1), 0)) { occ = new Set(); tiles.forEach(q => { if (!q.gone) occ.add(q.p.join(',')); }); tiles.__occ = occ; tiles.__n = occ.size; }
  const at = (a, b, c) => occ.has(a + ',' + b + ',' + c);
  if (at(x, y, z + 1)) return false; return !at(x - 1, y, z) || !at(x + 1, y, z);
}
function mjAssign(tiles, r) {
  const alive = tiles.filter(q => !q.gone);
  for (let tries = 0; tries < 200; tries++) {
    const tmp = alive.map(q => ({ p: q.p, gone: false, ref: q })), pairs = [];
    let ok = true;
    while (tmp.some(q => !q.gone)) { const fr = tmp.filter(q => mjFree(tmp, q)); if (fr.length < 2) { ok = false; break; } shuffleArr(fr, r); fr[0].gone = fr[1].gone = true; pairs.push([fr[0].ref, fr[1].ref]); }
    if (!ok) continue;
    const faces = shuffleArr(Array.from({ length: 72 }, (_, i) => i), r).slice(0, Math.ceil(pairs.length / 2));
    pairs.forEach((pr, i) => pr.forEach(q => q.f = faces[i >> 1])); tiles.__occ = null;
    return true;
  }
  tiles.__occ = null;
  // sin solución posible (fichas apiladas): se reparten en una mesa plana
  const W2 = Math.ceil(Math.sqrt(alive.length * 1.4)); alive.forEach((q, k) => { q.p = [k % W2 + 1, Math.floor(k / W2) + 1, 0]; });
  return mjAssign(tiles, r);
}
function playMahjong(kind, seed, ctx) {
  const { r, board, hud } = gameShell(ctx && ctx.daily ? t('daily') : ctx ? `${t('level')} ${ctx.lv + 1}` : t('mahjong'), [{ id: 'mu', ic: 'ic_undo', l: t('undo'), c: 5 }, { id: 'mh', ic: 'ic_peek', l: t('hint'), c: 10 }, { id: 'ms', ic: 'ic_shuffle', l: t('shuffle'), c: 20 }], 'bg_mahjong', ctx);
  const LY = layout(kind), rr = rng(seed);
  const tiles = LY.P.map(p => ({ p, gone: false, f: 0 })); mjAssign(tiles, rr);
  tiles.forEach((q, i) => { const d = document.createElement('div'); d.className = 'tile'; d.dataset.i = i; d.innerHTML = `<img alt="">`; board.appendChild(d); q.el = d; });
  let sel = null, helped = false; const hist = [], t0 = Date.now();
  function render() {
    const W = board.clientWidth, H = board.clientHeight;
    const tw = Math.min((W - 24) / (LY.cols + .5), (H - 30) / ((LY.rows + .5) * 1.3), 76), th = tw * 1.3, dz = tw * .12;
    board.style.setProperty('--tw', tw + 'px'); board.style.setProperty('--th', th + 'px');
    const x0 = (W - LY.cols * tw) / 2 + dz, y0 = Math.max(10, (H - LY.rows * th) / 2) + dz;
    tiles.forEach(q => {
      const [x, y, z] = q.p, e = q.el, im = e.firstChild, src = A('mj_' + q.f); if (im.dataset.s !== src) { im.src = src; im.dataset.s = src; }
      e.style.left = (x0 + x * tw - z * dz) + 'px'; e.style.top = (y0 + y * th - z * dz) + 'px'; e.style.zIndex = z * 1000 + y * 20 + x;
      e.classList.toggle('gone', q.gone); e.classList.toggle('blk', !q.gone && !mjFree(tiles, q)); e.classList.toggle('sel', q === sel);
    });
    hud.innerHTML = `${tiles.filter(q => !q.gone).length} · ${t('time')}: <b>${Math.floor((Date.now() - t0) / 60000)}:${String(Math.floor((Date.now() - t0) / 1000) % 60).padStart(2, '0')}</b>`;
  }
  const hudT = () => { if (document.hidden) return; const sec = Math.floor((Date.now() - t0) / 1000); hud.innerHTML = `${tiles.filter(q => !q.gone).length} · ${t('time')}: <b>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</b>`; };
  const timer = setInterval(hudT, 1000);
  const freePairs = () => { const fr = tiles.filter(q => mjFree(tiles, q)); for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) if (fr[i].f === fr[j].f) return [fr[i], fr[j]]; return null; };
  function after() {
    if (tiles.every(q => q.gone)) { clearInterval(timer); const secs = (Date.now() - t0) / 1000, lim = MJ_TIME[kind]; const crit = [[t('crit_win'), true], [t('crit_noHelp'), !helped], [t('obj_time').replace('{n}', Math.round(lim / 60 * 10) / 10), secs < lim]]; const stars = crit.filter(x => x[1]).length; if (ctx && ctx.daily) S.mjWins = (S.mjWins || 0) + 1; setTimeout(() => levelWon(ctx, stars, MJ_GAIN[kind], ctx && !ctx.daily ? crit : ctx ? null : 'mj'), 400); return; }
    if (!freePairs()) { const o = modal(`<p style="font-size:18px">${t('noMoves')}</p><button class="btn" id="ok">${t('shuffle')}</button>`); onClick(o, '#ok', () => { o.remove(); mjAssign(tiles, rng(Date.now() % 1e9)); render(); }); }
  }
  board.addEventListener('click', e => {
    const el = e.target.closest('.tile'); if (!el) return; const q = tiles[+el.dataset.i];
    if (q.gone || !mjFree(tiles, q)) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); setTimeout(() => el.classList.remove('no'), 450); sfx('bad'); return; }
    if (sel === q) { sel = null; render(); return; }
    if (sel && sel.f === q.f) { hist.push([tiles.indexOf(sel), tiles.indexOf(q)]); sel.gone = q.gone = true; sel = null; sfx('match'); render(); after(); cev('match'); return; }
    sel = q; sfx('card'); render(); cev('sel');
  });
  onClick(r, '#mu', () => { if (!hist.length || !pay(5)) return; hist.pop().forEach(i => tiles[i].gone = false); sel = null; render(); });
  onClick(r, '#mh', () => { const p = freePairs(); if (!p || !pay(10)) return; helped = true; p.forEach(q => { q.el.classList.add('hint'); setTimeout(() => q.el.classList.remove('hint'), 2200); }); });
  onClick(r, '#ms', () => { if (!pay(20)) return; helped = true; sel = null; mjAssign(tiles, rng(Date.now() % 1e9)); render(); });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => { ro.disconnect(); clearInterval(timer); };
  window.__G = () => ({ tiles, free: q => mjFree(tiles, q) });
  render();
  tutOnce('mj', [
    { el: () => (freePairs() || [])[0]?.el, text: t('mj1'), wait: 'sel', skip: () => !freePairs() },
    { el: () => tiles.find(q => q !== sel && !q.gone && sel && q.f === sel.f && mjFree(tiles, q))?.el, text: t('mj2'), wait: 'match', skip: () => !sel },
    { el: () => tiles.find(q => !q.gone && !mjFree(tiles, q))?.el, text: t('mj3') },
    { el: () => r.querySelector('.tools'), text: t('mj4') }]);
}

// precarga de las cartas para que no parpadeen al aparecer
setTimeout(() => { ['card_blank', ...SU.map(x => 'suit_' + x), ...SU.map(x => 'ace_' + x), ...SU.flatMap(x => ['J', 'Q', 'K'].map(r => 'fig_' + x + '_' + r)), 'back_' + S.back].forEach(n => { const i = new Image(); i.decoding = 'async'; i.src = A(n); }); }, 300);
window.__SN = { playPyramid,  seekEnd: () => { if (mEl) mEl.currentTime = mEl.duration - 1; }, mus: () => ({ cur: curTrack, on: musicOn, el: mEl ? { src: mEl.src.split('/').pop(), paused: mEl.paused, t: Math.round(mEl.currentTime * 10) / 10, loop: mEl.loop, gain: mGain ? mGain.gain.value : null } : null }), goBack,  showOffice, showTitle, showCases, showCase, showBoard, showAccuse, showFree, showSettings, playTriPeaks, playKlondike, playMahjong, S: () => S, startLevel, TROPHIES, t, hitCard };
function boot() {
  const pre = ['bg_title', LOGO[S.lang], 'btn_gold', 'btn_red', 'btn_black', 'ic_coin', 'ic_settings', 'ic_office', 'card_blank', 'back_' + S.back,
    ...SU.map(x => 'suit_' + x), ...SU.map(x => 'ace_' + x), ...SU.flatMap(x => ['J', 'Q', 'K'].map(r => 'fig_' + x + '_' + r)), 'bg_table', 'bg_map', 'ic_undo', 'ic_wild', 'ic_peek', 'ic_shuffle'];
  const ld = document.getElementById('loading'), bar = ld && ld.querySelector('i');
  let n = 0; const total = pre.length + 1, t0 = Date.now();
  const step = () => { n++; if (bar) bar.style.width = Math.round(n / total * 100) + '%'; if (n === total) finish(); };
  function finish() { setTimeout(() => { showTitle(); if (ld) { ld.classList.add('out'); setTimeout(() => ld.remove(), 500); } }, Math.max(0, 900 - (Date.now() - t0))); }
  pre.forEach(k => { const i = new Image(); i.onload = i.onerror = step; i.src = A(k); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(step, step);
  setTimeout(() => { if (n < total) { n = total - 1; step(); } }, 6000);
}
boot();
}
