{
// ---------- utilidades ----------
const A = n => 'assets/' + n + '.webp';
const app = document.getElementById('app');
const def = () => ({ lang: (navigator.language||'es').startsWith('ca') ? 'ca' : (navigator.language||'es').startsWith('en') ? 'en' : 'es', coins: 150, vm: 70, vs: 80, track: 'auto', daily: { last: '', streak: 0 }, back: 0, draw3: false, unlockAll: false, cases: {} });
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
    rev.buffer = buf; wet.gain.value = .22; music.connect(comp); music.connect(rev); rev.connect(wet); wet.connect(comp); fx.connect(comp);
    BUS = { music, fx }; applyVol();
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function applyVol() { if (!BUS) return; BUS.music.gain.value = vol(S.vm) * 1.1; BUS.fx.gain.value = vol(S.vs) * 1.2; }
function voice(f, t0, d, v, type, cut, dest) {
  const a = AC, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = cut; o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(lp); lp.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + d + 0.05);
}
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
function piano(m, t, dur, v) { const d = Math.min(2.6, dur + .7); voice(midi(m), t, d, v, 'triangle', 2100, BUS.music); voice(midi(m) * 2, t, d * .6, v * .22, 'sine', 2400, BUS.music); }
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
function pickTrack() { return S.track && S.track !== 'auto' ? S.track : TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]; }
function sched() {
  if (!musicOn || !AC) return;
  while (nextBar < AC.currentTime + 1.2) {
    if (S.track === 'auto' && AC.currentTime - trackStart > 150) { let nt; do nt = pickTrack(); while (nt === curTrack && TRACK_IDS.length > 1); curTrack = nt; barN = 0; trackStart = AC.currentTime; nextBar += 1.5; }
    const tr = TRACKS[curTrack]; playBar(tr, nextBar, barN++); nextBar += tr.bar * 60 / tr.bpm;
  }
  schedT = setTimeout(sched, 250);
}
function music(on) {
  const want = on && S.vm > 0; clearTimeout(schedT);
  if (!want) { musicOn = false; return; }
  const a = ac(); if (!a) return; applyVol();
  if (musicOn && curTrack && (S.track === 'auto' || S.track === curTrack)) { sched(); return; }
  musicOn = true; curTrack = pickTrack(); barN = 0; nextBar = a.currentTime + .15; trackStart = a.currentTime; sched();
}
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

// ---------- pantalla de título ----------
function showTitle() {
  music(true);
  const r = go(`<div class="shade"></div><div class="bar"><button class="ib" id="b3" aria-label="${t('settings')}"><img src="${A('ic_settings')}" style="width:30px" alt=""></button><div style="flex:1"></div>${coinsHtml()}</div>
   <img class="logo" src="${A(LOGO[S.lang])}" alt="Solitario Noir">
   <p class="muted" style="position:relative;text-align:center;margin:6px 20px;text-shadow:0 1px 3px #000">${t('tagline')}</p>
   <div style="flex:1"></div>
   <div class="col" style="position:relative;padding:0 34px max(28px,env(safe-area-inset-bottom))">
    <button class="btn" id="b1">${t('play')}</button><button class="btn red" id="b4">${t('daily')}${dailyDone() ? '' : `<span class="dot">${t('newB')}</span>`}</button><button class="btn black" id="b2">${t('free')}</button>
   </div>`, '', 'bg_title');
  onClick(r, '#b1', showCases); onClick(r, '#b2', showFree); onClick(r, '#b3', showSettings); onClick(r, '#b4', showDaily);
}

// ---------- lista de casos ----------
const caseUnlocked = i => S.unlockAll || i === 0 || cs(CASES[i - 1].id).solved;
function showCases() {
  const items = CASES.map((c, i) => {
    const st = cs(c.id), n = st.stars.filter(x => x).length, open = caseUnlocked(i);
    return `<button class="cit ${open ? '' : 'lock'}" data-i="${i}"><div class="th" style="background-image:url(${A(c.bg)})"></div>
     <div><h4>${esc(L(c.title))}</h4><div class="muted">${open ? t('progress').replace('{a}', n).replace('{b}', 10) : t('locked')}</div>
     ${st.solved ? `<span class="badge">${t('solvedBadge')}</span>` : ''}</div></button>`;
  }).join('') + SOON.map(c => `<div class="cit lock"><div class="th" style="background-image:url(${A(c.bg)})"></div><div><h4>${esc(L(c.title))}</h4><div class="muted">${t('soon')}</div></div></div>`).join('');
  const r = go(`<div class="shade"></div>${bar(t('cases'))}<div class="clist">${items}</div>`, '', 'bg_map');
  onClick(r, '#bk', showTitle);
  onClick(r, '.cit[data-i]', b => { const i = +b.dataset.i; if (caseUnlocked(i)) showCase(i); else toast(t('locked'), 20); });
}

// ---------- caso ----------
function showCase(ci, fresh) {
  const c = CASES[ci], st = cs(c.id), done = st.stars.filter(x => x).length;
  const nodes = LEVEL_MODES.map((m, i) => {
    const s = st.stars[i] || 0, open = i === 0 || st.stars[i - 1];
    return `<button class="lv ${open ? '' : 'lock'} ${open && !s ? 'cur' : ''}" data-l="${i}">${i + 1}<span class="md">${m === 'T' ? '♠' : '▦'}</span>
     ${s ? `<span class="st">${[1, 2, 3].map(k => `<img src="${A(k <= s ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</span>` : ''}</button>`;
  }).join('');
  const r = go(`<div class="shade"></div>${bar(L(c.title))}
   <div class="scroll"><div style="flex:1;min-height:30vh"></div>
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
  if (m === 'T') playTriPeaks(SEEDS.easy[(ci * 10 + lv) % SEEDS.easy.length], ctx);
  else playMahjong(lv === 3 && ci < 2 ? 'small' : 'medium', 7000 + ci * 100 + lv, ctx);
}
function levelWon(ctx, stars, gained) {
  sfx('win');
  if (ctx && ctx.daily) {
    let bonus = 0, st = streakNow();
    if (!dailyDone()) { st = S.daily.last && dayDiff(S.daily.last, today()) === 1 ? S.daily.streak + 1 : 1; bonus = REW[(st - 1) % 7]; S.daily = { last: today(), streak: st }; }
    setCoins(gained + bonus);
    const o = modal(`<h3>${t('dailyWin')}</h3><div class="stars">${[1, 2, 3].map(k => `<img src="${A(k <= stars ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</div>
      ${bonus ? `<img src="${A(bonus >= 300 ? 'ic_chest' : 'ic_coins')}" style="width:90px" alt=""><p>${t('streak')}: <b style="color:var(--gold)">${st}</b> ${st === 1 ? t('dayS') : t('daysP')}<br>${t('streakBonus')}: <b style="color:var(--gold)">+${bonus}</b></p>` : ''}
      <p>${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p><button class="btn" id="ok">${t('continue')}</button>`);
    onClick(o, '#ok', showDaily); return;
  }
  if (!ctx) {
    const o = modal(`<h3>${t('win')}</h3><div class="stars">${[1, 2, 3].map(k => `<img src="${A(k <= stars ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</div>
      <p>${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p><div class="col"><button class="btn" id="ng">${t('newGame')}</button><button class="btn black" id="ex">${t('exit')}</button></div>`);
    setCoins(gained); onClick(o, '#ng', () => { o.remove(); freeAgain(); }); onClick(o, '#ex', showFree); return;
  }
  const c = CASES[ctx.ci], st = cs(c.id), first = !st.stars[ctx.lv];
  st.stars[ctx.lv] = Math.max(st.stars[ctx.lv] || 0, stars); setCoins(gained); save();
  const clue = L(c.clues)[ctx.lv];
  const o = modal(`${first ? stamp('st_pista') : `<h3>${t('win')}</h3>`}
    <div class="stars">${[1, 2, 3].map(k => `<img src="${A(k <= stars ? 'ic_star' : 'ic_star0')}" alt="">`).join('')}</div>
    <div class="note"><img class="pin" src="${A('pin_r')}" alt=""><b style="font:400 15px Limelight;color:#8e1b20">${t('clue')} ${ctx.lv + 1}</b><br>${esc(clue)}</div>
    <p class="muted">${t('reward')}: <b style="color:var(--gold)">+${gained}</b> ${t('coins')}</p>
    <button class="btn" id="ok">${t('continue')}</button>`);
  if (first) sfx('stamp');
  onClick(o, '#ok', () => showCase(ctx.ci));
}
function levelLost(ctx, extra) {
  const o = modal(`<h3>${t('lose')}</h3>${extra ? `<button class="btn" id="m5">${extra.label} · ${extra.cost} <img src="${A('ic_coin')}" style="width:22px;vertical-align:middle" alt=""></button><div style="height:10px"></div>` : ''}
   <div class="col"><button class="btn red" id="rt">${t('retry')}</button><button class="btn black" id="ex">${t('exit')}</button></div>`);
  if (extra) onClick(o, '#m5', () => { if (pay(extra.cost)) { o.remove(); extra.fn(); } });
  onClick(o, '#rt', () => { o.remove(); ctx && ctx.daily ? playDaily() : ctx ? startLevel(ctx.ci, ctx.lv) : freeAgain(); });
  onClick(o, '#ex', () => exitTo(ctx));
}

// ---------- tablero de pistas ----------
function showBoard(ci) {
  const c = CASES[ci], st = cs(c.id), clues = L(c.clues);
  const sus = c.people.slice(0, 5).map((p, i) => `<button class="sus ${st.crossed.includes(i) ? 'x' : ''}" data-i="${i}"><img src="${A('sus_' + c.id + '_' + i)}" alt=""><span class="xx">✕</span><span class="nm">${esc(p.n)}<i>${esc(L(p.r))}</i></span></button>`).join('');
  const v = c.people[5];
  const notes = clues.map((txt, i) => st.stars[i] ? `<div class="cn"><img class="pin" src="${A(['pin_r', 'pin_g', 'pin_b'][i % 3])}" alt=""><b>${i + 1}</b>${esc(txt)}</div>` : `<div class="cn lk"><b>${i + 1}</b>· · ·</div>`).join('');
  const r = go(`${bar(t('board'))}<div class="scroll">
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px" class="panel vic"><img src="${A('sus_' + c.id + '_5')}" style="width:74px" alt=""><div><b style="color:var(--gold)">${t('victim')}</b><br>${esc(v.n)}<div class="muted">${esc(L(v.r))}</div></div></div>
    <div class="panel" style="background:#140d09b0"><div class="sushead"><b style="font:400 20px Limelight;color:var(--gold)">${t('suspects')}</b><div class="muted" style="margin-bottom:8px">${t('tapCross')}</div></div><div class="sgrid">${sus}</div></div>
    <div class="clues">${notes}</div></div>`, 'cork');
  onClick(r, '#bk', () => showCase(ci));
  onClick(r, '.sus', b => { const i = +b.dataset.i, k = st.crossed.indexOf(i); k < 0 ? st.crossed.push(i) : st.crossed.splice(k, 1); b.classList.toggle('x'); save(); });
}
function showAccuse(ci) {
  const c = CASES[ci], st = cs(c.id);
  const sus = c.people.slice(0, 5).map((p, i) => `<button class="sus ${st.crossed.includes(i) ? 'x' : ''}" data-i="${i}"><img src="${A('sus_' + c.id + '_' + i)}" alt=""><span class="xx">✕</span><span class="nm">${esc(p.n)}<i>${esc(L(p.r))}</i></span></button>`).join('');
  const r = go(`<div class="shade"></div>${bar(t('accuse'))}<div class="scroll"><div class="panel"><h3 style="margin:0 0 10px;font:400 26px Limelight;color:var(--gold);text-align:center">${t('whoKiller')}</h3><div class="sgrid">${sus}</div>
    <div style="height:14px"></div><button class="btn black" id="bd">${t('board')}</button></div></div>`, '', c.bg);
  onClick(r, '#bk', () => showCase(ci)); onClick(r, '#bd', () => showBoard(ci));
  onClick(r, '.sus', b => {
    const i = +b.dataset.i, p = c.people[i];
    const o = modal(`<img src="${A('sus_' + c.id + '_' + i)}" style="width:46%" alt=""><h3>${t('confirm')} ${esc(p.n)}?</h3><div class="col"><button class="btn red" id="y">${t('accuse')}</button><button class="btn black" id="n">${t('cancel')}</button></div>`, { dismiss: true });
    onClick(o, '#n', () => o.remove());
    onClick(o, '#y', () => { o.remove(); if (i === c.culprit) { st.solved = true; setCoins(200); save(); showFinal(ci, i); } else { setCoins(-30); sfx('bad'); const w = modal(`${stamp('st_inocente')}<p>${esc(t('wrongTxt').replace('{n}', p.n))}</p><button class="btn" id="ok">${t('board')}</button>`); sfx('stamp'); onClick(w, '#ok', () => showBoard(ci)); } });
  });
}
function showFinal(ci, i, again) {
  const c = CASES[ci];
  const r = go(`<div class="shade"></div>${bar(t('solved'))}<div class="scroll">
    <div class="final"><img class="det" src="${A('det_point')}" alt=""><img class="who" src="${A('sus_' + c.id + '_' + i)}" alt="">${stamp('st_culpable')}</div>
    <div class="panel"><h3 style="margin:0 0 6px;font:400 24px Limelight;color:var(--gold)">${esc(c.people[i].n)}</h3><p style="margin:0">${esc(L(c.ending))}</p>
    ${again ? '' : `<p class="muted">${t('reward')}: <b style="color:var(--gold)">+200</b> ${t('coins')}</p>`}
    <button class="btn" id="ok">${t('continue')}</button></div></div>`, '', c.bg);
  if (!again) { sfx('stamp'); setTimeout(() => sfx('win'), 400); }
  onClick(r, '#bk', () => showCase(ci)); onClick(r, '#ok', showCases);
}

// ---------- partida libre y ajustes ----------
let freeAgain = () => {};
function showFree() {
  const r = go(`<div class="shade"></div>${bar(t('free'))}<div class="scroll"><div class="modes">
    <button class="mode" data-m="K"><img src="${A('ace_s')}" alt=""><div><h4>${t('klondike')}</h4><div class="muted">${t('klondikeD')}</div></div></button>
    <button class="mode" data-m="T"><img src="${A('fig_h_Q')}" alt=""><div><h4>${t('tripeaks')}</h4><div class="muted">${t('tripeaksD')}</div></div></button>
    <button class="mode" data-m="M"><img src="${A('mj_0')}" alt=""><div><h4>${t('mahjong')}</h4><div class="muted">${t('mahjongD')}</div></div></button>
    <div class="panel"><div class="opt" style="border:0"><span>${t('klondike')}</span><div class="seg"><button data-d="0" class="${S.draw3 ? '' : 'on'}">${t('draw1')}</button><button data-d="1" class="${S.draw3 ? 'on' : ''}">${t('draw3')}</button></div></div></div>
   </div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '[data-d]', b => { S.draw3 = b.dataset.d === '1'; save(); showFree(); });
  onClick(r, '.mode', b => {
    const m = b.dataset.m;
    if (m === 'K') { freeAgain = () => playKlondike(Date.now() % 1e9); }
    if (m === 'T') { freeAgain = () => playTriPeaks(SEEDS.normal[Math.floor(Math.random() * SEEDS.normal.length)], null); }
    if (m === 'M') { freeAgain = () => playMahjong('large', Date.now() % 1e9, null); }
    freeAgain();
  });
}
function showSettings() {
  const opt = (lbl, key) => `<div class="opt"><span>${lbl}</span><div class="seg"><button data-k="${key}" data-v="1" class="${S[key] ? 'on' : ''}">${t('on')}</button><button data-k="${key}" data-v="0" class="${S[key] ? '' : 'on'}">${t('off')}</button></div></div>`;
  const r = go(`<div class="shade"></div>${bar(t('settings'))}<div class="scroll"><div class="panel">
    <div class="opt"><span>${t('lang')}</span><div class="seg">${[['es', 'Español'], ['ca', 'Català'], ['en', 'English']].map(([l, n]) => `<button data-l="${l}" class="${S.lang === l ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="opt"><span>${t('music')}</span><div class="rng"><input type="range" min="0" max="100" step="5" id="vm" value="${S.vm}"><b id="vmv">${S.vm}%</b></div></div>
    <div class="opt"><span>${t('sfx')}</span><div class="rng"><input type="range" min="0" max="100" step="5" id="vs" value="${S.vs}"><b id="vsv">${S.vs}%</b></div></div>
    <div class="opt" style="display:block"><span>${t('melody')}</span><div class="tracks">${['auto', ...TRACK_IDS].map(k => `<button data-tr="${k}" class="${S.track === k ? 'on' : ''}">${esc(t('tr_' + k))}</button>`).join('')}</div></div>
    <div class="opt" style="display:block"><span>${t('cardBack')}</span><div class="backs">${Array.from({ length: 16 }, (_, i) => `<button data-b="${i}" class="${S.back === i ? 'on' : ''}" style="background-image:url(${A('back_' + i)})" aria-label="${i + 1}"></button>`).join('')}</div></div>
    ${opt(t('unlockAll'), 'unlockAll')}
    <div style="height:14px"></div><button class="btn" id="rt">${t('replayTut')}</button><div style="height:10px"></div><button class="btn black" id="rs">${t('reset')}</button></div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '[data-l]', b => { S.lang = b.dataset.l; save(); showSettings(); });
  onClick(r, '[data-k]', b => { S[b.dataset.k] = b.dataset.v === '1'; save(); showSettings(); });
  const vm = r.querySelector('#vm'), vs = r.querySelector('#vs');
  vm.addEventListener('input', () => { S.vm = +vm.value; r.querySelector('#vmv').textContent = S.vm + '%'; save(); ac(); applyVol(); if (S.vm > 0 && !musicOn) music(true); if (!S.vm) music(false); });
  vs.addEventListener('input', () => { S.vs = +vs.value; r.querySelector('#vsv').textContent = S.vs + '%'; save(); ac(); applyVol(); });
  vs.addEventListener('change', () => sfx('match'));
  onClick(r, '[data-tr]', b => { S.track = b.dataset.tr; save(); r.querySelectorAll('[data-tr]').forEach(x => x.classList.toggle('on', x === b)); musicOn = false; music(true); });
  onClick(r, '[data-b]', b => { S.back = +b.dataset.b; save(); showSettings(); });
  onClick(r, '#rt', () => { ['tp', 'kl', 'mj'].forEach(k => delete S['tut_' + k]); save(); toast('✓'); });
  onClick(r, '#rs', () => { const o = modal(`<h3>${t('reset')}</h3><p>${t('resetQ')}</p><div class="col"><button class="btn red" id="y">${t('reset')}</button><button class="btn black" id="n">${t('cancel')}</button></div>`, { dismiss: true }); onClick(o, '#n', () => o.remove()); onClick(o, '#y', () => { const l = S.lang; S = def(); S.lang = l; save(); showTitle(); }); });
}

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
function playTriPeaks(seed, ctx) {
  const lvlTitle = ctx && ctx.daily ? t('daily') : ctx ? `${t('level')} ${ctx.lv + 1}` : t('tripeaks');
  const { r, board, hud } = gameShell(lvlTitle, [{ id: 'tu', ic: 'ic_undo', l: t('undo'), c: 5 }, { id: 'tw', ic: 'ic_wild', l: t('wild'), c: 30 }, { id: 'tp', ic: 'ic_peek', l: t('peek'), c: 10 }, { id: 'ts', ic: 'ic_shuffle', l: t('shuffle'), c: 20 }], 'bg_table', ctx);
  const d = deal(seed);
  let G = { T: d.slice(0, 28), rem: Array(28).fill(false), stock: d.slice(29).reverse(), waste: [d[28]], streak: 0, best: 0, gain: 0, peek: false };
  const hist = [], els = {};
  [...d].forEach(c => els[c] = makeCard(board, c));
  const wildEls = [];
  let cw, ch, step, x0, y0, sx, sy, wx;
  function geo() {
    const W = board.clientWidth, H = board.clientHeight;
    cw = Math.min(Math.max((W - 10) / 10.15, W * .15), (H * .55) / (2.56 * 1.4), 86); ch = cw * 1.4; step = Math.min((W - 10 - cw) / 9, cw * 1.06);
    x0 = (W - (step * 9 + cw)) / 2; y0 = Math.max(8, (H - (ch * 2.56 + ch * 1.5)) / 3);
    sy = y0 + ch * 2.56 + ch * .55; sx = W / 2 - cw * 1.7; wx = W / 2 + cw * .55;
    board.style.setProperty('--cw', cw + 'px'); board.style.setProperty('--ch', ch + 'px');
  }
  const free = i => !G.rem[i] && KIDS[i].every(k => G.rem[k]);
  const top = () => G.waste[G.waste.length - 1];
  const fits = c => { const w = top(); if (w === 52) return true; const dd = Math.abs(rank(c) - rank(w)); return dd === 1 || dd === 12; };
  function render() {
    geo();
    G.T.forEach((c, i) => { if (G.rem[i]) return; const [u, row] = UNIT(i); place(els[c], x0 + u * step, y0 + row * ch * .52, 10 + row * 30 + Math.round(u * 2), !free(i)); els[c].classList.remove('hl'); });
    G.stock.forEach((c, k) => place(els[c], sx - Math.min(k, 12) * .6, sy - Math.min(k, 12) * .6, 100 + k, !(G.peek && k === G.stock.length - 1)));
    let wi = 0; G.waste.forEach((c, k) => { const el = c === 52 ? (wildEls[wi++] || (wildEls[wi - 1] = makeCard(board, 52))) : els[c]; place(el, wx + Math.min(G.waste.length - 1 - k, 3) * -2, sy, 200 + k, false); el.style.display = ''; });
    wildEls.slice(wi).forEach(el => el.style.display = 'none');
    hud.innerHTML = `${t('stock')}: <b>${G.stock.length}</b> · ${t('combo')}: <b>${G.streak}</b> · +<b>${G.gain}</b>`;
  }
  function snap() { hist.push(JSON.stringify(G)); if (hist.length > 60) hist.shift(); }
  function check() {
    if (G.rem.every(x => x)) { const stars = 1 + (G.stock.length >= 5) + (G.best >= 7); setTimeout(() => levelWon(ctx, stars, 20 + G.gain + G.stock.length * 2), 450); return; }
    if (!G.stock.length && !G.T.some((c, i) => free(i) && fits(c))) setTimeout(() => levelLost(ctx, { label: t('more5'), cost: 40, fn: addFive }), 400);
  }
  function addFive() { const used = new Set([...G.waste, ...G.T.filter((c, i) => !G.rem[i])]); const pool = d.filter(c => !used.has(c)); const r2 = rng(seed + G.waste.length); G.stock = shuffleArr(pool, r2).slice(0, 5); render(); }
  board.addEventListener('click', e => {
    const el = e.target.closest('.card'); if (!el) return; const c = +el.dataset.c;
    const i = G.T.indexOf(c);
    if (i >= 0 && !G.rem[i]) {
      if (!free(i)) return;
      if (!fits(c)) { el.classList.add('shake'); sfx('bad'); setTimeout(() => el.classList.remove('shake'), 300); return; }
      snap(); G.rem[i] = true; G.waste.push(c); G.streak++; G.best = Math.max(G.best, G.streak); G.gain += Math.min(G.streak, 5); G.peek = false;
      sfx('card'); if (G.streak >= 3 && G.streak % 3 === 0) toast(`${t('combo')} ×${G.streak}`);
      render(); check(); cev('play'); return;
    }
    if (G.stock.includes(c) || el.closest('.cnt')) draw();
  });
  function draw() { if (!G.stock.length) return; snap(); G.waste.push(G.stock.pop()); G.streak = 0; G.peek = false; sfx('card'); render(); check(); cev('draw'); }
  onClick(r, '#tu', () => { if (!hist.length) return; if (!pay(5)) return; G = JSON.parse(hist.pop()); render(); });
  onClick(r, '#tw', () => { if (top() === 52) return; if (!pay(30)) return; snap(); G.waste.push(52); G.streak = 0; render(); });
  onClick(r, '#tp', () => { if (!G.stock.length || G.peek) return; if (!pay(10)) return; G.peek = true; render(); });
  onClick(r, '#ts', () => { if (G.stock.length < 2) return; if (!pay(20)) return; snap(); shuffleArr(G.stock, rng(Date.now() % 1e9)); render(); });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => ro.disconnect();
  window.__G = () => ({ G, free, fits });
  render();
  const elOf = c => [...board.querySelectorAll('.card')].find(e => +e.dataset.c === c);
  const playable = () => { for (let i = 27; i >= 0; i--) if (free(i) && fits(G.T[i])) return G.T[i]; return null; };
  tutOnce('tp', [
    { el: () => elOf(top()), text: t('tp1') },
    { el: () => elOf(playable()), text: t('tp2'), wait: 'play', skip: () => playable() === null },
    { el: () => elOf(G.stock[G.stock.length - 1]), text: t('tp3'), wait: 'draw', skip: () => !G.stock.length },
    { el: () => r.querySelector('.tools'), text: t('tp4') }]);
}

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
  function win() { if (G.fd.every(f => f.length === 13)) setTimeout(() => levelWon(null, 3, 60), 500); }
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
    const el = e.target.closest('.card'), sl = e.target.closest('.slot');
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

// ---------- MAHJONG ----------
function layout(kind) {
  const P = [], rect = (x0, y0, w, h, z) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.push([x0 + x, y0 + y, z]); };
  if (kind === 'small') { rect(0, 0, 6, 4, 0); rect(1, 1, 4, 2, 1); rect(2, 1, 2, 1, 2); return { P, cols: 6, rows: 4 }; }
  if (kind === 'medium') { rect(0, 0, 6, 6, 0); rect(1, 1, 4, 4, 1); rect(2, 2, 2, 2, 2); return { P, cols: 6, rows: 6 }; }
  rect(0, 0, 8, 6, 0); rect(1, 1, 6, 4, 1); rect(2, 2, 4, 2, 2); rect(3, 2, 2, 1, 3); return { P, cols: 8, rows: 6 };
}
function mjFree(tiles, t0) {
  if (t0.gone) return false; const [x, y, z] = t0.p;
  const at = (a, b, c) => tiles.some(q => !q.gone && q.p[0] === a && q.p[1] === b && q.p[2] === c);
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
    pairs.forEach((pr, i) => pr.forEach(q => q.f = faces[i >> 1]));
    return true;
  }
  return false;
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
      const [x, y, z] = q.p, e = q.el; e.querySelector('img').src = A('mj_' + q.f);
      e.style.left = (x0 + x * tw - z * dz) + 'px'; e.style.top = (y0 + y * th - z * dz) + 'px'; e.style.zIndex = z * 1000 + y * 20 + x;
      e.classList.toggle('gone', q.gone); e.classList.toggle('blk', !q.gone && !mjFree(tiles, q)); e.classList.toggle('sel', q === sel);
    });
    hud.innerHTML = `${tiles.filter(q => !q.gone).length} · ${t('time')}: <b>${Math.floor((Date.now() - t0) / 60000)}:${String(Math.floor((Date.now() - t0) / 1000) % 60).padStart(2, '0')}</b>`;
  }
  const timer = setInterval(render, 1000);
  const freePairs = () => { const fr = tiles.filter(q => mjFree(tiles, q)); for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) if (fr[i].f === fr[j].f) return [fr[i], fr[j]]; return null; };
  function after() {
    if (tiles.every(q => q.gone)) { clearInterval(timer); const secs = (Date.now() - t0) / 1000; const stars = 1 + (secs < 240) + !helped; setTimeout(() => levelWon(ctx, stars, kind === 'large' ? 50 : 30), 400); return; }
    if (!freePairs()) { const o = modal(`<p style="font-size:18px">${t('noMoves')}</p><button class="btn" id="ok">${t('shuffle')}</button>`); onClick(o, '#ok', () => { o.remove(); mjAssign(tiles, rng(Date.now() % 1e9)); render(); }); }
  }
  board.addEventListener('click', e => {
    const el = e.target.closest('.tile'); if (!el) return; const q = tiles[+el.dataset.i];
    if (q.gone || !mjFree(tiles, q)) { el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 400); sfx('bad'); return; }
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

window.__SN = { showTitle, showCases, showCase, showBoard, showAccuse, showFree, showSettings, playTriPeaks, playKlondike, playMahjong, S: () => S, startLevel };
showTitle();
}
