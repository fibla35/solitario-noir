{
// ---------- utilidades ----------
const A = n => 'assets/' + n + '.webp';
const app = document.getElementById('app');
const def = () => ({ lang: (navigator.language||'es').startsWith('ca') ? 'ca' : (navigator.language||'es').startsWith('en') ? 'en' : 'es', coins: 150, music: true, sfx: true, back: 0, draw3: false, unlockAll: false, cases: {} });
let S; try { S = Object.assign(def(), JSON.parse(localStorage.getItem('snsol') || '{}')); } catch (e) { S = def(); }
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
let AC = null, musicOn = false, musicT = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, t0, d, v, type = 'triangle', cut = 1600) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = cut; o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.05);
}
function sfx(k) {
  if (!S.sfx) return; const a = ac(); if (!a) return; const n = a.currentTime;
  if (k === 'tap') tone(520, n, .07, .04, 'sine');
  else if (k === 'card') { tone(300, n, .06, .05, 'triangle', 900); }
  else if (k === 'match') { tone(659, n, .25, .05, 'sine'); tone(988, n + .06, .3, .035, 'sine'); }
  else if (k === 'bad') tone(150, n, .18, .06, 'triangle', 500);
  else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, n + i * .12, .6, .05, 'triangle', 2200));
  else if (k === 'stamp') { tone(90, n, .25, .12, 'sine', 300); }
}
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const PROG = [[50, 53, 57, 60, 64], [43, 53, 57, 59, 64], [48, 52, 55, 59, 62], [45, 49, 55, 58, 61]];
let bar_i = 0;
function musicBar() {
  const a = ac(); if (!a || !musicOn) return; const n = a.currentTime + .05, B = 2.6, ch = PROG[bar_i % 4];
  tone(midi(ch[0] - 12), n, 1.1, .07, 'sine', 400); tone(midi(ch[0] - 5), n + B / 2, 1.0, .055, 'sine', 400);
  [[0, .55], [B * .5, .35], [B * .875, .25]].forEach(([o, v]) => ch.slice(1).forEach(m => tone(midi(m), n + o, 1.6, .016 * v * 2, 'triangle', 1100)));
  if (Math.random() < .7) { const sc = [62, 65, 67, 69, 72, 74]; let tt = n + B * .25; for (let i = 0; i < 3; i++) { if (Math.random() < .7) tone(midi(sc[Math.floor(Math.random() * sc.length)]), tt, .9, .018, 'sine', 1400); tt += B * (.2 + Math.random() * .15); } }
  bar_i++; musicT = setTimeout(musicBar, B * 1000);
}
function music(on) { musicOn = on && S.music; clearTimeout(musicT); if (musicOn) musicBar(); }
document.addEventListener('pointerdown', () => { if (S.music && !musicOn) music(true); }, { once: false });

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

// ---------- pantalla de título ----------
function showTitle() {
  music(true);
  const r = go(`<div class="shade"></div><div class="bar"><div style="flex:1"></div>${coinsHtml()}</div>
   <img class="logo" src="${A(LOGO[S.lang])}" alt="Solitario Noir">
   <p class="muted" style="position:relative;text-align:center;margin:6px 20px;text-shadow:0 1px 3px #000">${t('tagline')}</p>
   <div style="flex:1"></div>
   <div class="col" style="position:relative;padding:0 34px max(28px,env(safe-area-inset-bottom))">
    <button class="btn" id="b1">${t('play')}</button><button class="btn red" id="b2">${t('free')}</button><button class="btn black" id="b3">${t('settings')}</button>
   </div>`, '', 'bg_title');
  onClick(r, '#b1', showCases); onClick(r, '#b2', showFree); onClick(r, '#b3', showSettings);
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
    <div class="panel"><div class="muted" style="margin-bottom:6px">${esc(L(c.intro))}</div>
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
  onClick(o, '#rt', () => { o.remove(); ctx ? startLevel(ctx.ci, ctx.lv) : freeAgain(); });
  onClick(o, '#ex', () => ctx ? showCase(ctx.ci) : showFree());
}

// ---------- tablero de pistas ----------
function showBoard(ci) {
  const c = CASES[ci], st = cs(c.id), clues = L(c.clues);
  const sus = c.people.slice(0, 5).map((p, i) => `<button class="sus ${st.crossed.includes(i) ? 'x' : ''}" data-i="${i}"><img src="${A('sus_' + c.id + '_' + i)}" alt=""><span class="xx">✕</span><span class="nm">${esc(p.n)}<i>${esc(L(p.r))}</i></span></button>`).join('');
  const v = c.people[5];
  const notes = clues.map((txt, i) => st.stars[i] ? `<div class="cn"><img class="pin" src="${A(['pin_r', 'pin_g', 'pin_b'][i % 3])}" alt=""><b>${i + 1}</b>${esc(txt)}</div>` : `<div class="cn lk"><b>${i + 1}</b>· · ·</div>`).join('');
  const r = go(`${bar(t('board'))}<div class="scroll">
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px" class="panel"><img src="${A('sus_' + c.id + '_5')}" style="width:74px" alt=""><div><b style="color:var(--gold)">${t('victim')}</b><br>${esc(v.n)}<div class="muted">${esc(L(v.r))}</div></div></div>
    <div class="panel" style="background:#140d09b0"><b style="font:400 20px Limelight;color:var(--gold)">${t('suspects')}</b><div class="muted" style="margin-bottom:8px">${t('tapCross')}</div><div class="sgrid">${sus}</div></div>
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
    ${opt(t('music'), 'music')}${opt(t('sfx'), 'sfx')}
    <div class="opt" style="display:block"><span>${t('cardBack')}</span><div class="backs">${Array.from({ length: 16 }, (_, i) => `<button data-b="${i}" class="${S.back === i ? 'on' : ''}" style="background-image:url(${A('back_' + i)})" aria-label="${i + 1}"></button>`).join('')}</div></div>
    ${opt(t('unlockAll'), 'unlockAll')}
    <div style="height:14px"></div><button class="btn black" id="rs">${t('reset')}</button></div></div>`, '', 'bg_office');
  onClick(r, '#bk', showTitle);
  onClick(r, '[data-l]', b => { S.lang = b.dataset.l; save(); showSettings(); });
  onClick(r, '[data-k]', b => { S[b.dataset.k] = b.dataset.v === '1'; save(); if (b.dataset.k === 'music') music(S.music); showSettings(); });
  onClick(r, '[data-b]', b => { S.back = +b.dataset.b; save(); showSettings(); });
  onClick(r, '#rs', () => { const o = modal(`<h3>${t('reset')}</h3><p>${t('resetQ')}</p><div class="col"><button class="btn red" id="y">${t('reset')}</button><button class="btn black" id="n">${t('cancel')}</button></div>`, { dismiss: true }); onClick(o, '#n', () => o.remove()); onClick(o, '#y', () => { const l = S.lang; S = def(); S.lang = l; save(); showTitle(); }); });
}

// ---------- estructura común de partida ----------
function gameShell(title, tools, bg, ctx) {
  const r = go(`${bar(title)}<div class="hud" id="hud"></div><div id="board" style="--back:url(${A('back_' + S.back)})"></div><div class="tools">${tools.map(x => `<button class="tool" id="${x.id}"><img src="${A(x.ic)}" alt=""><span>${x.l}</span>${x.c ? `<small>${x.c}</small>` : ''}</button>`).join('')}</div>`, '', bg);
  onClick(r, '#bk', () => ctx ? showCase(ctx.ci) : showFree());
  return { r, board: r.querySelector('#board'), hud: r.querySelector('#hud') };
}
function howOnce(key, txt) { if (S['how_' + key]) return; S['how_' + key] = 1; save(); const o = modal(`<p style="font-size:18px">${txt}</p><button class="btn" id="ok">OK</button>`); onClick(o, '#ok', () => o.remove()); }

// ---------- TRIPEAKS ----------
const KIDS = []; (function () { for (let p = 0; p < 3; p++) KIDS[p] = [3 + 2 * p, 4 + 2 * p]; for (let i = 0; i < 6; i++) { const p = i >> 1, k = i & 1; KIDS[3 + i] = [9 + 3 * p + k, 10 + 3 * p + k]; } for (let i = 0; i < 9; i++) KIDS[9 + i] = [18 + i, 19 + i]; for (let i = 18; i < 28; i++) KIDS[i] = []; })();
const UNIT = i => i < 3 ? [3 * i + 1.5, 0] : i < 9 ? [3 * ((i - 3) >> 1) + ((i - 3) & 1) + 1, 1] : i < 18 ? [i - 9 + .5, 2] : [i - 18, 3];
function playTriPeaks(seed, ctx) {
  const lvlTitle = ctx ? `${t('level')} ${ctx.lv + 1}` : t('tripeaks');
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
      render(); check(); return;
    }
    if (G.stock.includes(c) || el.closest('.cnt')) draw();
  });
  function draw() { if (!G.stock.length) return; snap(); G.waste.push(G.stock.pop()); G.streak = 0; G.peek = false; sfx('card'); render(); check(); }
  onClick(r, '#tu', () => { if (!hist.length) return; if (!pay(5)) return; G = JSON.parse(hist.pop()); render(); });
  onClick(r, '#tw', () => { if (top() === 52) return; if (!pay(30)) return; snap(); G.waste.push(52); G.streak = 0; render(); });
  onClick(r, '#tp', () => { if (!G.stock.length || G.peek) return; if (!pay(10)) return; G.peek = true; render(); });
  onClick(r, '#ts', () => { if (G.stock.length < 2) return; if (!pay(20)) return; snap(); shuffleArr(G.stock, rng(Date.now() % 1e9)); render(); });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => ro.disconnect();
  window.__G = () => ({ G, free, fits });
  render(); howOnce('tp', t('howTP'));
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
    if (run.length === 1 && src.t !== 'f' && canFd(c)) { snap(); takeOut(); G.fd[suit(c)].push(c); flipTops(); sfx('match'); render(); win(); return true; }
    const order = G.tab.map((col, i) => i).filter(i => !(src.t === 't' && src.i === i)).sort((a, b) => (G.tab[a].length ? 0 : 1) - (G.tab[b].length ? 0 : 1));
    for (const i of order) if (canTab(c, G.tab[i])) { if (rank(c) === 12 && src.t === 't' && src.j === 0) continue; snap(); takeOut(); run.forEach(x => G.tab[i].push({ c: x, up: true })); flipTops(); sfx('card'); render(); return true; }
    return false;
  }
  board.addEventListener('click', e => {
    const el = e.target.closest('.card'), sl = e.target.closest('.slot');
    if (el && G.stock.includes(+el.dataset.c) || sl && !el && parseFloat(sl.style.top) < 20 && parseFloat(sl.style.left) < X(1)) {
      snap(); if (!G.stock.length) { G.stock = G.waste.reverse(); G.waste = []; } else { for (let n = 0; n < (S.draw3 ? 3 : 1) && G.stock.length; n++) G.waste.push(G.stock.pop()); } sfx('card'); render(); return;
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
  render(); howOnce('kl', t('howKL'));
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
  const { r, board, hud } = gameShell(ctx ? `${t('level')} ${ctx.lv + 1}` : t('mahjong'), [{ id: 'mu', ic: 'ic_undo', l: t('undo'), c: 5 }, { id: 'mh', ic: 'ic_peek', l: t('hint'), c: 10 }, { id: 'ms', ic: 'ic_shuffle', l: t('shuffle'), c: 20 }], 'bg_mahjong', ctx);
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
    if (sel && sel.f === q.f) { hist.push([tiles.indexOf(sel), tiles.indexOf(q)]); sel.gone = q.gone = true; sel = null; sfx('match'); render(); after(); return; }
    sel = q; sfx('card'); render();
  });
  onClick(r, '#mu', () => { if (!hist.length || !pay(5)) return; hist.pop().forEach(i => tiles[i].gone = false); sel = null; render(); });
  onClick(r, '#mh', () => { const p = freePairs(); if (!p || !pay(10)) return; helped = true; p.forEach(q => { q.el.classList.add('hint'); setTimeout(() => q.el.classList.remove('hint'), 2200); }); });
  onClick(r, '#ms', () => { if (!pay(20)) return; helped = true; sel = null; mjAssign(tiles, rng(Date.now() % 1e9)); render(); });
  const ro = new ResizeObserver(render); ro.observe(board); cleanup = () => { ro.disconnect(); clearInterval(timer); };
  window.__G = () => ({ tiles, free: q => mjFree(tiles, q) });
  render(); howOnce('mj', t('howMJ'));
}

window.__SN = { showTitle, showCases, showCase, showBoard, showAccuse, showFree, showSettings, playTriPeaks, playKlondike, playMahjong, S: () => S, startLevel };
showTitle();
}
