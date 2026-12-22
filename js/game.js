{
const $ = id => document.getElementById(id), cv = $('game'), c = cv.getContext('2d'), F = 48;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const hero = new Image(), stages = { over: drawOver(), cove: drawCove() };
let W, H, S, hills = [], scene = 'over', T = 0, camX = 0, camY = 0;
const P = { x: MAP.over.start, y: GY, vx: 0, vy: 0, ground: true, face: 1, boost: false, air: 0 };
let anim = 'idle', at = 0, lock = 0, then = null, idle = 0, wipe = 0, wipeDir = 0, safeX = 0, parts = [], open = false;

/* ---------- saved cards ---------- */
let got = [];
try { got = JSON.parse(localStorage.getItem('cards') || '[]').filter(k => CONTENT.cards[k]); } catch {}
const total = Object.keys(CONTENT.cards).length, all = () => got.length === total;
function count() { $('count').textContent = got.length + '/' + total; }
function earn(k) {
  if (got.includes(k)) return;
  got.push(k); try { localStorage.setItem('cards', JSON.stringify(got)); } catch {}
  count(); const d = CONTENT.cards[k];
  say('New card: ' + d.title, d.text + (all() ? ' That was the last card, so you can now double jump!' : ''), 9, true);
  confetti(P.x, P.y - 40, all() ? 90 : 36); tune([523, 659, 784, 1047], .09); return true;
}

/* ---------- sound ---------- */
let ac = null, mute = false;
function tone(f, d = .12, type = 'square', vol = .04, when = 0) {
  if (mute) return;
  try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch {}
}
const tune = (l, gap) => l.forEach((f, i) => tone(f, .18, 'square', .035, i * gap));

/* ---------- text on screen ---------- */
let sayT = 0, bubT = 0, bubText = '';
function say(title, body, secs = 7, card = false) { const s = $('say'); s.children[0].textContent = title; s.children[1].textContent = body; s.className = card ? 'card' : ''; s.hidden = false; sayT = secs; }
function pop(t, secs = 1.4) { bubText = t; bubT = secs; }
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; }
function link(txt, href, main) { const a = el('a', txt, 'btn' + (main ? ' main' : '')); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
function panel(title, nodes) { for (const n in K) K[n] = false; $('ptitle').textContent = title; $('pbody').replaceChildren(...nodes); $('shade').hidden = false; $('say').hidden = true; open = true; $('panel').focus(); $('shade').scrollTop = 0; }
let onClose = null;
function closePanel() { $('shade').hidden = true; open = false; cv.focus(); if (onClose) { const f = onClose; onClose = null; f(); } }
function projectNode(p, heading) { const a = el(heading ? 'article' : 'div'); if (heading) a.append(el('h2', p.title)); const r = el('div', '', 'row'); r.append(link('Open the site', p.link, true), link('See the code', p.code)); a.append(el('p', p.text), r); return a; }
function showProject(k) { panel(CONTENT.projects[k].title, [projectNode(CONTENT.projects[k])]); }
function showCards() { panel('Cards about me', Object.entries(CONTENT.cards).map(([k, d]) => { const h = got.includes(k), a = el('article', '', h ? '' : 'locked'); a.append(el('h2', h ? d.title : '???'), el('p', h ? d.text : d.hint)); return a; })); }
function showAll() { const g = el('div', '', 'row'); g.append(link('My GitHub', CONTENT.github)); panel(CONTENT.name, [el('p', CONTENT.intro), ...Object.values(CONTENT.projects).map(p => projectNode(p, true)), ...Object.values(CONTENT.cards).map(d => { const a = el('article'); a.append(el('h2', d.title), el('p', d.text)); return a; }), g]); }

/* ---------- things you can press E on ---------- */
const M = () => MAP[scene];
const spots = {
  over: [
    { x: 200, t: 'Read', f: () => say("Hey, I'm " + CONTENT.name.split(' ')[0] + '!', 'This map is made of things I like. Each area has a card about me to earn. My projects are in the cave up ahead.') },
    { x: MAP.over.cave, t: 'Go in', r: 24, f: () => door(MAP.over.cave, 'cove') },
    { x: 1120, t: 'Read', f: () => say('Field goal', CONTENT.cards.football.hint + ' Run into the ball.') },
    { x: 1650, t: 'Read', f: () => say('Note bridge', CONTENT.cards.music.hint + " Don't fall in.") },
    { x: 2080, t: 'Read', f: () => say('Drum', CONTENT.cards.anime.hint) },
    { x: 2618, t: 'Say hi', r: 24, f: () => { const r = el('div', '', 'row'); r.append(link('My GitHub', CONTENT.github, true)); panel('Thanks for playing!', [el('p', all() ? 'You found every card.' : 'You have ' + got.length + ' of ' + total + ' cards so far.'), r]); } },
  ],
  cove: [
    { x: MAP.cove.start, t: 'Back outside', r: 24, f: () => door(MAP.cove.start, 'over') },
    { x: MAP.cove.bingo, t: 'Bingo Site', r: 40, f: () => project('bingo') },
    { x: MAP.cove.recruits, t: 'Recruit Tracker', r: 44, f: () => project('recruits') },
    { x: MAP.cove.soon, t: 'Look', r: 30, f: () => say('Still building', 'The next project goes here.') },
  ],
};
const near = () => spots[scene].find(s => Math.abs(s.x - P.x) < (s.r || 20));
function project(k) { act('interact', .5, () => { showProject(k); onClose = () => earn('builder'); }); }
function door(x, to) { P.x = x; tune([392, 330, 262], .1); act('enter', .7, () => { wipeDir = 1; goTo = to; }); }
let goTo = null;
function arrive(to) { P.x = to === 'cove' ? MAP.cove.start : MAP.over.cave; scene = to; P.y = GY; P.vx = P.vy = 0; P.ground = true; P.face = 1; parts = []; camX = clampCam(); camY = baseY(); if (to === 'cove') say('Project Cove', 'Things I made. Walk up to one and press E, or tap Use.', 5); }

/* ---------- controls ---------- */
const K = {}, KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'use', Enter: 'use', KeyQ: 'wave', ShiftLeft: 'walk', ShiftRight: 'walk' };
function set(a) { if (a !== anim) { anim = a; at = 0; } }
function act(a, secs, f) { set(a); at = 0; lock = secs; P.vx = 0; then = f || null; }
function press(n) {
  if (K[n]) return; K[n] = true; idle = 0;
  if (lock > 0 || wipeDir || open) return;
  if (n === 'jump') {
    if (P.ground || P.air < .08) { P.vy = -330; P.ground = false; P.air = 1; P.boost = false; P.twice = false; tone(300, .1); tone(450, .1, 'square', .03, .05); }
    else if (all() && !P.twice) { P.vy = -300; P.twice = true; P.boost = false; tone(520, .12); for (let i = 0; i < 8; i++) puff(P.x, P.y, '#fff'); }
  }
  if (!P.ground) return;
  if (n === 'wave') { pop('Hey!'); act('wave', 1.4); }
  if (n === 'use') { const s = near(); if (s) { if (/Read|Look/.test(s.t)) act('interact', .4); s.f(); } }
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (open) {
    if (e.code === 'Escape') closePanel();
    if (e.code === 'Tab') { const f = [...$('panel').querySelectorAll('a,button')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    return;
  }
  const n = KEYS[e.code]; if (!n || (e.target.closest('button') && /Space|Enter/.test(e.code))) return;
  e.preventDefault(); press(n);
});
addEventListener('keyup', e => { const n = KEYS[e.code]; if (n) K[n] = false; });
addEventListener('blur', () => { for (const n in K) K[n] = false; });
document.querySelectorAll('#pad button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); press(b.dataset.k); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => K[b.dataset.k] = false; b.oncontextmenu = e => e.preventDefault(); });
$('cardsBtn').onclick = showCards; $('allBtn').onclick = showAll; $('closeBtn').onclick = closePanel;
$('shade').onclick = e => { if (e.target === $('shade')) closePanel(); };
$('muteBtn').onclick = e => { mute = !mute; e.target.textContent = mute ? 'Sound off' : 'Sound on'; e.target.setAttribute('aria-pressed', mute); cv.focus(); };

/* ---------- mini-mechanics ---------- */
const blocks = MAP.over.blocks.map(b => ({ x: b[0], y: b[1], hit: false, t: 0 })); let gameN = 0;
const notes = MAP.over.notes.map(() => ({ t: 0, hit: false })), SCALE = [262, 330, 392, 440, 523, 659]; let onNote = -1;
const ball = { x: MAP.over.tee, y: GY - 8, vx: 0, vy: 0, fly: false, t: 0, a: 0, scored: false }; let drumT = 0;
function bonk(b) {
  b.t = .2; b.hit = true; tone(180, .1); tone(700, .15, 'square', .035, .06); pop(CONTENT.games[gameN++ % CONTENT.games.length]);
  for (let i = 0; i < 6; i++) puff(b.x + 8, b.y, '#ffc93c');
  if (blocks.every(q => q.hit)) earn('games');
}
function stepBall(d) {
  const B = MAP.over;
  if (!ball.fly) { if (P.ground && P.face > 0 && P.vx > 20 && ball.x - P.x < 14 && ball.x - P.x > -6) { ball.fly = true; ball.t = 0; ball.scored = false; ball.vx = 120 + P.vx * 1.9; ball.vy = -300; tone(120, .15, 'triangle', .15); for (let i = 0; i < 8; i++) puff(ball.x, GY, '#8ed06a'); } return; }
  const ox = ball.x; ball.t += d; ball.vy += 500 * d; ball.x += ball.vx * d; ball.y += ball.vy * d; ball.a += d * 14;
  if (ox < B.goal && ball.x >= B.goal) { const h = GY - ball.y; if (h > 48 && h < 135) { ball.scored = true; tune([392, 523, 659, 784], .08); pop("It's good!", 2); confetti(B.goal, GY - 80, 30); earn('football'); } }
  if (ball.y > GY - 5) { ball.y = GY - 5; ball.vy *= -.5; ball.vx *= .6; if (!ball.scored && ball.t < 1.6 && ball.x < B.goal && Math.abs(ball.vy) > 60) pop('Too short! Run at it.', 1.8); }
  if (ball.t > 2.6) Object.assign(ball, { x: B.tee, y: GY - 8, vx: 0, vy: 0, fly: false, a: 0 });
}

/* ---------- particles ---------- */
function puff(x, y, q) { parts.push({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 90, l: .5, q, g: 200 }); }
function confetti(x, y, n) { if (calm) return; for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 170, l: 1.6, q: NOTE_COLORS[i % 6], g: 230 }); }

/* ---------- moving the hero ---------- */
function step(d) {
  at += d; bubT -= d; drumT -= d; if (sayT > 0 && (sayT -= d) <= 0) $('say').hidden = true;
  parts = parts.filter(p => { p.l -= d; p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; return p.l > 0; });
  blocks.forEach(b => b.t -= d); notes.forEach(n => n.t -= d); if (scene === 'over') stepBall(d);
  if (wipeDir) { wipe += wipeDir * d * 2.6; if (wipe >= 1 && wipeDir > 0) { wipe = 1; wipeDir = -1; arrive(goTo); set('idle'); } else if (wipe <= 0) { wipe = 0; wipeDir = 0; } return; }
  if (lock > 0) { lock -= d; if (lock <= 0 && then) { const f = then; then = null; f(); } if (lock > 0) return; if (wipeDir) return; }
  if (open) { set('idle'); return; }
  const dir = (K.right ? 1 : 0) - (K.left ? 1 : 0), duck = K.down && P.ground, max = K.walk ? 55 : 135;
  if (dir && !duck) P.vx += Math.sign(dir * max - P.vx) * Math.min(620 * d, Math.abs(dir * max - P.vx)); else P.vx -= Math.sign(P.vx) * Math.min(480 * d, Math.abs(P.vx));
  const skid = P.ground && dir && P.vx * dir < -20; if (dir && !skid) P.face = dir;
  P.x = Math.max(16, Math.min(M().w - 16, P.x + P.vx * d));
  const oy = P.y, was = P.ground, fall = P.vy;
  P.vy = Math.min(420, P.vy + (P.vy < 0 && !K.jump && !P.boost ? 1700 : 900) * d); P.y += P.vy * d; P.ground = false; P.air += d;
  if (scene === 'over') {
    if (P.vy < 0) for (const b of blocks) if (Math.abs(P.x - b.x - 8) < 15 && P.y - 40 <= b.y + 16 && oy - 40 >= b.y + 12) { P.y = b.y + 56; P.vy = 40; bonk(b); break; }
    if (P.vy > 0 && Math.abs(P.x - MAP.over.drum) < 20 && oy <= GY - 21 && P.y >= GY - 22) { P.y = GY - 22; P.vy = -520; P.boost = true; P.twice = false; drumT = .25; tone(90, .35, 'sine', .3); tone(140, .15, 'triangle', .15); set('jump'); at = 0; }
  }
  if (P.vy >= 0) {
    let n = -1;
    const land = y => { P.y = y; P.vy = 0; P.ground = true; P.air = 0; P.boost = false; };
    for (const g of M().ground) if (P.x > g[0] && P.x < g[1] && oy <= GY + 1 && P.y >= GY) { land(GY); safeX = P.x; }
    const tops = [...M().plats.map(p => [p[0], p[1], p[2]]), ...M().blocks.map(b => [b[0], b[1], 16]), ...M().notes];
    if (!P.ground) tops.forEach((p, i) => { if (!P.ground && P.x > p[0] - 5 && P.x < p[0] + p[2] + 5 && oy <= p[1] + .01 && P.y >= p[1]) { land(p[1]); n = i - M().plats.length - M().blocks.length; } });
    if (n >= 0 && n !== onNote) { notes[n].t = .5; notes[n].hit = true; tone(SCALE[n], .5, 'triangle', .14); puff(P.x, P.y - 4, NOTE_COLORS[n]); if (notes.every(q => q.hit)) earn('music'); }
    if (P.ground) onNote = n;
  }
  if (P.y > GY + 26) { for (let i = 0; i < 14; i++) puff(P.x, GY + 10, '#9fd8ff'); tone(160, .3, 'sawtooth', .04); P.x = safeX < 1850 ? 1672 : 2042; P.y = GY; P.vy = 0; P.ground = true; onNote = -1; pop('Splash!'); act('hurt', .6); return; }
  if (scene === 'over' && !got.includes('anime') && Math.abs(P.x - MAP.over.scroll) < 14 && Math.abs(P.y - 40) < 22) { earn('anime'); }
  if (!P.ground) { set(P.vy < 0 ? 'jump' : 'fall'); return; }
  if (!was && fall > 220 && !dir) { act('land', .14); return; }
  if (duck) set('crouch'); else if (skid) set('skid'); else if (Math.abs(P.vx) > 70) set('run'); else if (Math.abs(P.vx) > 6) set('walk');
  else { idle += d; set(idle > 9 ? 'sleep' : 'idle'); return; }
  idle = 0;
}

/* ---------- drawing ---------- */
function resize() {
  const w = innerWidth, h = innerHeight; S = Math.max(1, Math.min(Math.round(h / 225), Math.round(w / 190))); W = Math.ceil(w / S); H = Math.ceil(h / S);
  cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; c.imageSmoothingEnabled = false;
  hills = [['#b0527f', .12, 48, 20, .019], ['#823f7a', .25, 30, 15, .031], ['#5a2f68', .45, 14, 9, .047]].map(([q, p, b, a, f]) => { const v = layer(Math.ceil(W + MAP.over.w * p), 100), x = v.getContext('2d'); for (let i = 0; i < v.width; i += 2) { const h = Math.round((b + Math.sin(i * f) * a + Math.sin(i * f * 2.3 + 1) * a * .5) / 2) * 2; rect(x, q, i, 100 - h, 2, h); } return [v, p]; });
  camX = clampCam(); camY = baseY();
}
const baseY = () => GY - (H - Math.max(40, Math.round(H * .2)));
const clampCam = () => Math.max(0, Math.min(Math.max(0, M().w - W), (ball.fly && ball.t < 1.8 && scene === 'over' ? (P.x + ball.x + 60) / 2 : P.x + P.face * W * .08) - W / 2));
function frame(a, t) { const m = HERO[a], n = Math.floor(t * m.fps); return m.loop ? n % m.frames : Math.min(n, m.frames - 1); }
function draw() {
  const cx = Math.round(camX), cy = Math.round(camY), gy = GY - cy, off = W > M().w ? Math.round((W - M().w) / 2) : 0;
  if (scene === 'over') {
    const Q = ['#4b2f73', '#713a82', '#a4498a', '#d9607f', '#f58470', '#ffa96e', '#ffcb85'], h = Math.ceil(gy / 7); Q.forEach((q, i) => { rect(c, q, 0, i * h, W, h + 1); if (i) for (let x = i % 2 * 2; x < W; x += 4) rect(c, q, x, i * h - 2, 2, 2); });
    const sx = W * .7 - cx * .03; disc(c, '#ffdf9c', sx, gy - 62, 30); disc(c, '#fff0c4', sx, gy - 62, 24);
    for (let i = 0; i < 9; i++) { const x = ((i * 137 + T * (calm ? 0 : 3) - cx * .08) % (W + 120) + W + 120) % (W + 120) - 60, y = gy - 130 - noise(i) * 70; rect(c, '#ffd9c2', x, y, 40, 5); rect(c, '#ffd9c2', x + 8, y - 4, 22, 5); rect(c, '#f7a7a0', x + 4, y + 5, 34, 2); }
    hills.forEach(([v, p]) => c.drawImage(v, -Math.round(cx * p), gy - 100));
  } else rect(c, '#0b1128', 0, 0, W, H);
  c.save(); c.translate(off - cx, -cy);
  c.drawImage(stages[scene], 0, TOP);
  if (scene === 'over') over(); else cove();
  const s = near();
  if (s && P.ground && !lock && !wipeDir && !calm) rect(c, '#ffc93c', P.x - 1, P.y - 50 + Math.round(Math.sin(T * 6)), 3, 3);
  if (anim === 'enter') c.globalAlpha = Math.max(.15, Math.min(1, lock * 2));
  if (!(wipeDir > 0)) { c.save(); c.translate(Math.round(P.x), Math.round(P.y) - 47); c.scale(P.face, 1); c.drawImage(hero, frame(anim, at) * F, HERO[anim].row * F, F, F, -24, 0, F, F); c.restore(); }
  c.globalAlpha = 1; parts.forEach(p => rect(c, p.q, p.x, p.y, 2, 2));
  c.restore();
  if (wipe > 0) { const R = Math.hypot(W, H) * .6 * (1 - wipe); c.fillStyle = '#0b0716'; c.beginPath(); c.rect(0, 0, W, H); c.arc(P.x - cx + off, P.y - 22 - cy, Math.max(0, R), 0, 7, true); c.fill(); }
  // speech bubble
  const b = $('bubble'), t = open || wipeDir ? '' : bubT > 0 ? bubText : s && P.ground && lock <= 0 ? (matchMedia('(pointer:coarse)').matches ? '' : 'E: ') + s.t : '';
  b.hidden = !t; if (t) { if (b.textContent !== t) b.textContent = t; const w = b.offsetWidth; b.style.transform = `translate(${Math.round(Math.max(6, Math.min(innerWidth - w - 6, (P.x - cx + off) * S - w / 2)))}px,${Math.round(Math.max(66, (P.y - cy - 52) * S - 40))}px)`; }
}
function over() {
  const O = MAP.over;
  for (let i = 0; i < 26; i++) rect(c, '#6fb2dc', 1692 + (i * 53 + (calm ? 0 : T * 9)) % 326, GY + 12 + i * 17 % 40, 9, 1);
  blocks.forEach(b => { const y = b.y - (b.t > 0 ? 5 : 0); box(c, b.hit ? '#c98a3a' : '#ffc93c', b.x, y, 16, 16); rect(c, b.hit ? '#e0a95a' : '#fff0a6', b.x, y, 16, 2); text(c, '#7a4212', '?', b.x + 5, y + 4, 2); });
  // goal posts
  const g = O.goal; box(c, '#ffd23c', g - 1, GY - 48, 3, 48); [[-9, 0], [8, -4]].forEach(p => box(c, '#ffd23c', g + p[0], GY - 118 + p[1], 3, 72)); rect(c, OUT, g - 9, GY - 49, 20, 5); rect(c, '#ffd23c', g - 9, GY - 48, 20, 3);
  // ball
  c.save(); c.translate(Math.round(ball.x), Math.round(ball.y)); if (ball.fly) c.rotate(Math.round(ball.a * 1.3) * Math.PI / 4); else c.rotate(Math.PI / 2); rect(c, OUT, -6, -3, 12, 6); rect(c, OUT, -4, -4, 8, 8); rect(c, '#9a5230', -5, -2, 10, 4); rect(c, '#9a5230', -3, -3, 6, 6); rect(c, '#fff', -2, -1, 4, 1); c.restore();
  O.notes.forEach((n, i) => { const on = notes[i].t > 0, y = n[1] + (on ? 2 : 0); box(c, NOTE_COLORS[i], n[0], y, n[2], 9); rect(c, '#ffffff88', n[0], y, n[2], 2); if (!notes[i].hit) c.globalAlpha = .55; rect(c, OUT, n[0] + 18, y - (on ? 18 : 14), 1, 8); rect(c, OUT, n[0] + 15, y - (on ? 12 : 8), 4, 3); rect(c, OUT, n[0] + 18, y - (on ? 18 : 14), 4, 2); c.globalAlpha = 1; });
  // drum
  const k = drumT > 0 ? 4 : 0, x = O.drum; box(c, '#b8323a', x - 17, GY - 18 + k, 34, 18 - k); rect(c, '#d9534f', x - 17, GY - 18 + k, 5, 18 - k); box(c, '#fff3e2', x - 19, GY - 22 + k, 38, 5); for (let i = -15; i < 17; i += 7) rect(c, '#ffc93c', x + i, GY - 14 + k, 2, 2);
  if (!got.includes('anime')) { const y = 22 + (calm ? 0 : Math.round(Math.sin(T * 3) * 2)); box(c, '#ffb35c', O.scroll - 6, y - 5, 12, 16); rect(c, '#fff3e2', O.scroll - 4, y - 3, 8, 7); rect(c, '#e2483d', O.scroll - 2, y - 2, 4, 4); }
  for (let i = 0; i < 14 && !calm; i++) { const y = (i * 41 + T * 16) % 110; rect(c, '#ffc2d6', 2310 + (i * 67 + Math.sin(T + i) * 14) % 210, GY - 108 + y, 2, 2); }
  for (let i = 0; i < 26; i++) { const y = calm ? 0 : Math.round(Math.sin(T * 5 - i * .3) * i * .08); rect(c, OUT, 2621 + i, GY - 83 + y, 1, 18); rect(c, i % 12 < 6 ? '#ff6b9d' : '#ffe066', 2621 + i, GY - 82 + y, 1, 16); }
}
function cove() {
  const C = MAP.cove, tt = calm ? 0 : T;
  // waterfall
  rect(c, '#58c4dc', 350, -10, 26, GY - 10); for (let i = 0; i < 22; i++) rect(c, i % 3 ? '#a9ecf5' : '#fff', 351 + i * 7 % 24, -8 + (i * 31 + tt * 110) % 138, 2, 12);
  for (let i = 0; i < 9; i++) rect(c, '#dffaff', 344 + i * 4.4, GY - 21 - Math.abs(Math.sin(tt * 4 + i)) * 4, 5, 4);
  for (let i = 0; i < 24; i++) rect(c, '#8fe3ee', 145 + (i * 61 + tt * 7) % 500, GY - 17 + i * 5 % 15, 10, 1);
  [[130, 20, '#6be4ff'], [318, 14, '#c48bff'], [402, 18, '#6be4ff'], [580, 22, '#ff8fd0'], [612, 13, '#6be4ff'], [755, 24, '#c48bff']].forEach(([x, h, q], i) => { c.globalAlpha = .13 + Math.sin(tt * 2 + i) * .05; disc(c, q, x, GY - h / 2, h + 6); c.globalAlpha = 1; [[-7, .6], [0, 1], [6, .7]].forEach(([o, k]) => { const g = Math.round(h * k); rect(c, OUT, x + o - 3, GY - g - 1, 7, g + 1); rect(c, q, x + o - 2, GY - g, 5, g); rect(c, '#fff', x + o - 1, GY - g + 2, 1, g / 2); }); });
  // bingo squares
  const b = C.bingo, n = Math.floor(tt * 1.5) % 14; for (let i = 0; i < 25; i++) { const on = i === 12 || (i * 7 + 3) % 25 < n, x = b - 33 + i % 5 * 13.4, y = GY - 77 + Math.floor(i / 5) * 11; rect(c, on ? '#6fd08c' : '#fff', x, y, 11, 9); if (i === 12) rect(c, '#ffc93c', x + 3, y + 2, 5, 5); }
  // recruit stats
  const r = C.recruits; for (let i = 0; i < 3; i++) { const y = GY - 73 + i * 14; rect(c, '#e9b189', r - 36, y, 7, 5); rect(c, ['#ff6b6b', '#6bb8ff', '#ffb35c'][i], r - 37, y + 5, 9, 5); for (let s = 0; s < 5; s++) rect(c, s < 5 - i ? '#ffe066' : '#35594a', r - 24 + s * 5, y, 3, 3); rect(c, '#35594a', r - 24, y + 6, 60, 3); rect(c, '#6fd08c', r - 24, y + 6, 30 + 18 * Math.sin(tt * .8 + i * 2) + 8, 3); }
}

/* ---------- go ---------- */
let last = 0;
function loop(now) { now /= 1000; const d = Math.min(.033, now - last); last = now; T += d; step(d); const g = clampCam(), q = Math.min(baseY(), P.y - 90); camX += (g - camX) * Math.min(1, d * 6); camY += (q - camY) * Math.min(1, d * 6); draw(); requestAnimationFrame(loop); }
addEventListener('resize', resize); count(); if (location.hash === '#cove') { scene = 'cove'; P.x = MAP.cove.start; } resize();
hero.onload = () => { cv.focus(); say(CONTENT.name, matchMedia('(pointer:coarse)').matches ? 'Use the buttons to run and jump. Projects are in the cave.' : 'Arrows or WASD to run, Space to jump, E to use things. Projects are in the cave.', 7); requestAnimationFrame(loop); };
hero.src = 'assets/hero.png';
window.game = { P, get cards() { return got; } }; // handy for testing in the console
}
