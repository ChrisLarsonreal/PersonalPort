// Draws the scenery once onto big canvases, so the game only has to copy them each frame.
const GY = 160, TOP = -120, OUT = '#1d1430';
function rect(c, q, x, y, w, h) { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function box(c, q, x, y, w, h) { rect(c, OUT, x - 1, y - 1, w + 2, h + 2); rect(c, q, x, y, w, h); }
function disc(c, q, x, y, r) { c.fillStyle = q; for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(r * r - i * i)); c.fillRect(Math.round(x) - h, Math.round(y) + i, h * 2, 1); } }
function layer(w, h) { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; }
function noise(n) { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); }

// Tiny 3x5 pixel letters, one digit (0-7) per row.
const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', '!': '22202', '?': '71202', ' ': '00000', '>': '42124' };
function text(c, q, str, x, y, s = 1) {
  c.fillStyle = q;
  [...str.toUpperCase()].forEach((l, i) => [...(FONT[l] || FONT[' '])].forEach((b, r) => { for (let k = 0; k < 3; k++) if (b & (4 >> k)) c.fillRect(x + (i * 4 + k) * s, y + r * s, s, s); }));
}
const textW = (str, s = 1) => (str.length * 4 - 1) * s;

function sign(c, x, label) {
  const w = Math.max(28, textW(label) + 10);
  box(c, '#a8623f', x - 2, GY - 14, 4, 14); box(c, '#a8623f', x - w / 2, GY - 32, w, 17); rect(c, '#d08a55', x - w / 2, GY - 32, w, 2);
  text(c, '#ffe9c4', label, Math.round(x - textW(label) / 2), GY - 26);
}
function tree(c, x, s = 1) {
  box(c, '#7a4636', x - 3, GY - 30 * s, 6, 30 * s); rect(c, '#9c5f45', x - 3, GY - 30 * s, 2, 30 * s);
  const L = [[-11, -34, 12], [11, -34, 12], [0, -47, 15]];
  L.forEach(l => disc(c, OUT, x + l[0] * s, GY + l[1] * s, Math.round(l[2] * s) + 1));
  L.forEach(l => disc(c, '#3f8a5a', x + l[0] * s, GY + l[1] * s, Math.round(l[2] * s)));
  L.forEach(l => disc(c, '#63b765', x + (l[0] - 3) * s, GY + (l[1] - 4) * s, Math.round(l[2] * s * .6)));
}
function bush(c, x) { [[-7, 5], [7, 5], [0, 8]].forEach(b => disc(c, OUT, x + b[0], GY - 3, b[1] + 1)); [[-7, 5], [7, 5], [0, 8]].forEach(b => disc(c, '#4a9a5c', x + b[0], GY - 3, b[1])); disc(c, '#79c96d', x - 2, GY - 7, 3); }
function flower(c, x, q) { rect(c, '#3f8a5a', x, GY - 6, 1, 6); rect(c, q, x - 1, GY - 9, 3, 3); rect(c, '#fff0a6', x, GY - 8, 1, 1); }
function platform(c, x, y, w) { box(c, '#a8623f', x, y, w, 10); rect(c, '#e0935a', x, y, w, 3); for (let i = 15; i < w; i += 16) rect(c, '#6e3a35', x + i, y + 3, 1, 7); }
function ground(c, a, b) {
  rect(c, '#3a2350', a, GY, b - a, 120); rect(c, '#5fae5a', a, GY, b - a, 6); rect(c, '#8ed06a', a, GY, b - a, 2);
  for (let x = a; x < b; x += 8) { if (noise(x) > .4) rect(c, '#3f7d4c', x, GY + 6, 5, 1 + noise(x + 1) * 3); if (noise(x + 2) > .5) rect(c, '#54346b', x, GY + 14 + noise(x + 3) * 80, 5, 2); }
}

// Positions that the game and the drawing share.
const MAP = {
  over: { w: 2720, start: 150, ground: [[-60, 1690], [2022, 2800]], plats: [[2196, 40, 96]],
    blocks: [[372, 78], [432, 62], [492, 78]], cave: 880, tee: 1190, goal: 1490, drum: 2150, scroll: 2244,
    notes: [0, 1, 2, 3, 4, 5].map(i => [1704 + i * 53, GY - [8, 24, 40, 32, 48, 20][i], 37]) },
  cove: { w: 800, start: 60, ground: [[-60, 860]], plats: [], blocks: [], notes: [], bingo: 235, recruits: 480, soon: 690 },
};
const NOTE_COLORS = ['#ff6b6b', '#ffb35c', '#ffe066', '#6fd08c', '#6bb8ff', '#c48bff'];

function drawOver() {
  const M = MAP.over, v = layer(M.w, 400), c = v.getContext('2d'); c.translate(0, -TOP);
  // pond
  rect(c, '#2c5c9e', 1680, GY + 10, 350, 120); rect(c, '#1f3f7c', 1680, GY + 34, 350, 90);
  M.ground.forEach(g => ground(c, Math.max(0, g[0]), Math.min(M.w, g[1])));
  // name in the sky
  text(c, OUT, CONTENT.name, 114, 32, 3); text(c, '#fff3e2', CONTENT.name, 112, 30, 3);
  // house
  tree(c, 22, 1.1); box(c, '#f1d9b8', 44, GY - 42, 60, 42); rect(c, '#d9b48c', 44, GY - 42, 8, 42);
  for (let i = 0; i < 22; i++) { rect(c, OUT, 73 - i * 1.7 - 2, GY - 65 + i, i * 3.4 + 5, 1); rect(c, i % 5 ? '#c8504f' : '#9e3a48', 73 - i * 1.7, GY - 65 + i, i * 3.4 + 1, 1); }
  rect(c, OUT, 33, GY - 43, 82, 1); box(c, '#7a4636', 66, GY - 26, 16, 26); rect(c, '#ffc93c', 78, GY - 13, 2, 2); box(c, '#ffe28a', 50, GY - 32, 10, 10); box(c, '#ffe28a', 88, GY - 32, 10, 10);
  rect(c, OUT, 54, GY - 32, 1, 10); rect(c, OUT, 92, GY - 32, 1, 10);
  sign(c, 200, 'HELLO!'); bush(c, 246);
  // arcade
  [[338, 30], [526, 30]].forEach(([x]) => { box(c, '#4a3a8c', x - 11, GY - 44, 22, 44); rect(c, '#ff6b9d', x - 11, GY - 44, 22, 8); box(c, '#7be0ff', x - 8, GY - 32, 16, 11); rect(c, '#fff', x - 6, GY - 30, 3, 2); rect(c, '#ffc93c', x + 1, GY - 26, 4, 3); rect(c, '#2c2260', x - 11, GY - 18, 22, 3); rect(c, '#ff6b6b', x - 6, GY - 17, 2, 2); rect(c, '#ffe066', x + 3, GY - 17, 2, 2); });
  sign(c, 290, 'ARCADE'); tree(c, 600); bush(c, 640);
  // cave hill
  for (let x = 700; x < 1062; x++) { const u = (x - 881) / 181, h = Math.max(0, Math.round((1 - u * u) * 104 + Math.sin(x * .11) * 5 + Math.sin(x * .31) * 2)); rect(c, OUT, x, GY - h - 1, 1, h + 1); rect(c, '#6a5a86', x, GY - h, 1, h); rect(c, '#8f7dab', x, GY - h, 1, Math.min(h, 7 + noise(x >> 2) * 6)); rect(c, '#5fae5a', x, GY - h, 1, Math.min(h, 3 + noise(x >> 1) * 3)); }
  for (let i = 0; i < 46; i++) { const x = 790 + noise(i) * 172, y = GY - 6 - noise(i + 50) * 55; rect(c, '#54476f', x, y, 8, 3); rect(c, '#8070a0', x, y - 1, 6, 1); }
  disc(c, OUT, 880, GY - 28, 31); rect(c, OUT, 849, GY - 28, 62, 28); disc(c, '#4a3d66', 880, GY - 28, 29); rect(c, '#4a3d66', 851, GY - 28, 58, 28);
  disc(c, '#120c22', 880, GY - 26, 23); rect(c, '#120c22', 857, GY - 26, 46, 26); disc(c, '#1b2a4e', 880, GY - 18, 13); rect(c, '#1b2a4e', 867, GY - 18, 26, 18);
  const w = textW('PROJECT COVE') + 14; box(c, '#a8623f', 880 - w / 2, GY - 92, w, 13); rect(c, '#d08a55', 880 - w / 2, GY - 92, w, 2); text(c, '#ffe9c4', 'PROJECT COVE', Math.round(880 - (w - 14) / 2), GY - 87);
  [[842, '#6be4ff'], [918, '#c48bff']].forEach(([x, q]) => { rect(c, OUT, x - 5, GY - 15, 10, 15); rect(c, q, x - 4, GY - 14, 8, 14); rect(c, '#fff', x - 3, GY - 12, 2, 8); });
  // football field
  rect(c, '#4c9a4e', 1150, GY, 390, 6); for (let x = 1160; x < 1540; x += 30) rect(c, '#fff', x, GY, 2, 6);
  sign(c, 1120, 'KICK IT >'); box(c, '#ff8a3c', M.tee - 4, GY - 3, 8, 3);
  for (let r = 0; r < 4; r++) { box(c, r % 2 ? '#5a6a94' : '#74849f', 1548 + r * 14, GY - 10 - r * 10, 70 - r * 14, 10); }
  for (let r = 0; r < 4; r++) for (let x = 1554 + r * 14; x < 1614; x += 9) { rect(c, ['#e6773a', '#24365e', '#f4f1ea'][Math.floor(noise(x + r) * 3)], x, GY - 16 - r * 10, 5, 6); rect(c, ['#e9b189', '#8a5a3c', '#f8cfa9'][Math.floor(noise(x * 2 + r) * 3)], x + 1, GY - 20 - r * 10, 4, 4); }
  // music
  sign(c, 1650, 'MUSIC'); M.notes.forEach((n, i) => { rect(c, '#24406f', n[0] + 16, n[1] + 9, 4, GY + 60 - n[1]); });
  // anime
  sign(c, 2080, 'BOUNCE!'); platform(c, ...M.plats[0]);
  rect(c, '#8a2f3c', 2204, 50, 4, 110); rect(c, '#8a2f3c', 2280, 50, 4, 110);
  const T = 2400; [[-38, 8], [30, 8]].forEach(p => { box(c, '#e2483d', T + p[0], GY - 92, p[1], 92); rect(c, '#ff7a5c', T + p[0], GY - 92, 2, 92); box(c, '#2b2230', T + p[0] - 2, GY - 7, 12, 7); });
  box(c, '#e2483d', T - 48, GY - 78, 96, 7); box(c, '#e2483d', T - 56, GY - 98, 112, 7); box(c, '#2b2230', T - 62, GY - 105, 124, 6); box(c, '#e2483d', T - 4, GY - 91, 8, 13);
  [[2330, 1], [2480, 1.2]].forEach(([x, s]) => { box(c, '#6b3d3f', x - 3, GY - 34 * s, 6, 34 * s); const L = [[-13, -38, 13], [13, -38, 13], [0, -52, 16]]; L.forEach(l => disc(c, OUT, x + l[0] * s, GY + l[1] * s, Math.round(l[2] * s) + 1)); L.forEach(l => disc(c, '#f08fb4', x + l[0] * s, GY + l[1] * s, Math.round(l[2] * s))); L.forEach(l => disc(c, '#ffc2d6', x + (l[0] - 3) * s, GY + (l[1] - 4) * s, Math.round(l[2] * s * .55))); });
  // the end
  sign(c, 2560, 'THE END'); box(c, '#cfd6e6', 2618, GY - 84, 3, 84); box(c, '#ffc93c', 2617, GY - 88, 5, 4); tree(c, 2680, 1.1);
  for (let x = 120; x < M.w; x += 23) if (noise(x) > .5 && !(x > 830 && x < 930) && !(x > 1145 && x < 1640) && !(x > 1680 && x < 2030)) flower(c, x, ['#ff8fb1', '#ffe066', '#c48bff', '#fff'][Math.floor(noise(x + 9) * 4)]);
  return v;
}

function drawCove() {
  const M = MAP.cove, v = layer(M.w, 400), c = v.getContext('2d'); c.translate(0, -TOP);
  rect(c, '#15203f', 0, TOP, M.w, 400);
  for (let i = 0; i < 260; i++) { const x = noise(i) * M.w, y = TOP + noise(i + 300) * 270; rect(c, noise(i + 9) > .5 ? '#1b2a50' : '#111a35', x, y, 10 + noise(i + 5) * 26, 4 + noise(i + 7) * 8); }
  // lagoon behind the path
  disc(c, '#1f3c6b', 360, 100, 92); rect(c, '#1f3c6b', 268, 100, 184, 60); disc(c, '#2a5688', 360, 104, 72);
  rect(c, '#2f86b5', 140, GY - 20, 520, 20); rect(c, '#58c4dc', 140, GY - 20, 520, 1);
  // ceiling and walls
  for (let x = 0; x < M.w; x++) { const h = 116 + Math.sin(x * .02) * 14 + Math.sin(x * .09) * 7 + (x % 46 < 12 ? (6 - Math.abs(x % 46 - 6)) * (3 + noise(Math.floor(x / 46)) * 5) : 0) + Math.max(0, 40 - x) * 3 + Math.max(0, x - M.w + 40) * 3; rect(c, '#0b1128', x, TOP, 1, h); rect(c, '#34477a', x, TOP + h, 1, 2); }
  // sand
  rect(c, '#6b5a78', 0, GY, M.w, 200); rect(c, '#e8c98f', 0, GY, M.w, 7); rect(c, '#fae3b0', 0, GY, M.w, 2);
  for (let x = 0; x < M.w; x += 9) { if (noise(x) > .5) rect(c, '#c9a36f', x, GY + 4 + noise(x + 1) * 3, 5, 2); if (noise(x + 2) > .5) rect(c, '#57486a', x, GY + 14 + noise(x + 3) * 90, 7, 3); }
  // way out
  disc(c, '#0b1128', M.start, GY - 26, 27); rect(c, '#0b1128', M.start - 27, GY - 26, 54, 26); disc(c, '#ff9a6b', M.start, GY - 25, 21); rect(c, '#ff9a6b', M.start - 21, GY - 25, 42, 25); disc(c, '#ffd79a', M.start, GY - 16, 13); rect(c, '#ffd79a', M.start - 13, GY - 16, 26, 16);
  // bingo stand (squares are drawn live)
  const b = M.bingo; box(c, '#7a4636', b - 34, GY - 20, 5, 20); box(c, '#7a4636', b + 29, GY - 20, 5, 20); box(c, '#d23c3c', b - 38, GY - 96, 76, 78); rect(c, '#f06a5c', b - 38, GY - 96, 76, 2); text(c, '#fff', 'BINGO', b - 19, GY - 91, 2);
  // recruit scoreboard
  const r = M.recruits; box(c, '#59647f', r - 30, GY - 24, 5, 24); box(c, '#59647f', r + 25, GY - 24, 5, 24); box(c, '#1e4d3a', r - 46, GY - 98, 92, 74); rect(c, '#2f7354', r - 46, GY - 98, 92, 2); text(c, '#ffe066', 'RECRUITS', r - 31, GY - 92, 2); box(c, '#10291f', r - 40, GY - 77, 80, 47);
  [-40, 34].forEach(x => { box(c, '#59647f', r + x, GY - 110, 6, 11); rect(c, '#fff6c9', r + x - 3, GY - 113, 12, 5); });
  // coming soon
  const s = M.soon; for (let i = 0; i < 3; i++) box(c, i % 2 ? '#a8623f' : '#94543a', s - 30, GY - 20 - i * 17, 60, 13); box(c, '#7a4636', s - 24, GY - 62, 5, 62); box(c, '#7a4636', s + 19, GY - 62, 5, 62);
  box(c, '#ffc93c', s - 26, GY - 50, 52, 15); for (let i = 0; i < 52; i += 8) { rect(c, OUT, s - 26 + i, GY - 50, 4, 2); rect(c, OUT, s - 26 + i, GY - 37, 4, 2); } text(c, OUT, 'NEXT ONE', s - 15, GY - 45);
  return v;
}
