/* The pixel face and the 8-bit sounds, shared by the clock and its games. */
/* ---------- The face: a 20 x 20 grid, same patterns as the e-paper board ---------- */
const E = { OPEN: 0, LINE: 1, HAPPY: 2, X: 3, SQ: 4, HEART: 5, DIGITS: 6, HALF: 7, CRY: 8, ANGRY: 9, GLASS: 10 };
const M = { SMILE: 0, MID: 1, OPEN: 2, FLAT: 3, SMALLO: 4, BIGO: 5, TONGUE: 6, ZIG: 7, GRIN: 8, YAWN: 9, FROWN: 10, GRIMACE: 11 };
const EYES = {
  0: ['.###.', '#####', '#####', '#####', '.###.'], 1: ['.....', '.....', '#####', '.....', '.....'], 2: ['.....', '.###.', '#...#', '.....', '.....'],
  3: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], 4: ['#....', '.##..', '..###', '.##..', '#....'], 5: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  7: ['.....', '.....', '#####', '#####', '.....'], 8: ['#####', '.#.#.', '.#.#.', '.#.#.', '.#.#.'], 9: ['##...', '#####', '#####', '.###.', '.....'] };
const DIGIT = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '###|..#|###|#..|###', '###|..#|###|..#|###', '#.#|#.#|###|..#|..#', '###|#..|###|..#|###', '###|#..|###|#.#|###', '###|..#|..#|..#|..#', '###|#.#|###|#.#|###', '###|#.#|###|..#|###'].map(s => s.split('|'));
const MOUTH = [
  [['#......#', '.######.'], 6, 1], [['######', '.####.'], 7, 1], [['.######.', '########', '########', '.######.'], 6, 0], [['######'], 7, 1], [['##', '##'], 9, 1],
  [['.####.', '######', '######', '######', '.####.'], 7, 0], [['#......#', '.######.', '...##...', '...##...'], 6, 0], [['#.#.#.#.#', '.#.#.#.#.'], 6, 1],
  [['########', '.######.', '..####..'], 6, 0], [['.##.', '####', '####', '####', '####', '.##.'], 8, -1], [['.######.', '#......#'], 6, 1], [['########', '#.#.#.#.', '########'], 6, 1]];
const EXTRA = { sweat: [['.#.', '###', '###', '.#.'], 16, 10], heart: [EYES[5], 15, 10], kiss: [EYES[5], 13, 11], zzz: [['####', '..#.', '.#..', '####'], 15, 0], quest: [['###', '..#', '.#.', '...', '.#.'], 9, 0], excl: [['##', '##', '##', '..', '##'], 9, 0] };
const SPRAY = [[[3, 12], [1, 14], [3, 16], [17, 12], [19, 14], [16, 16], [0, 11], [18, 10]], [[2, 11], [2, 14], [4, 17], [16, 11], [18, 14], [15, 17], [1, 17], [19, 17]]];
const WORDS = [[".#...##.#.#.###.###.#", "#.#.#...#.#.#.#.#.#.#", "###.#...###.#.#.#.#.#", "#.#.#...#.#.#.#.#.#..", "#.#..##.#.#.###.###.#"], ["....#.....................#.....................", "....#..................#..#..#..................", "...###########...####..#..#..#........#.........", "...#.............#..#..#######.......###........", "..#..............#..#.....#..........###........", ".#...............#..#.#########......###........", "#..########......#..#................###........", "..........#......#..#.....#...........#.........", ".........#.......#..#..#######........#.........", ".......##........#..#..#..#..#........#.........", ".....##..........####..#..#..#..................", "....#........#...#..#..#######..................", "...#.........#............#...........#.........", "...#.........#............#..#........#.........", "....##########........#########.................", ".......................#......#................."]];
const WORD = WORDS[document.documentElement.lang === 'en' ? 0 : 1], WS = document.documentElement.lang === 'en' ? .5 : .2, WT = WS === .5 ? 1 : .8;

/* one frame: left eye, right eye, mouth, how long, and what else */
const f = (l, r, m, hold = 650, o = {}) => ({ l, r, m, hold, x: 0, y: 0, ...o });
const look = (x, y, hold = 1300) => f(E.OPEN, E.OPEN, M.SMILE, hold, { x, y });
const odd = (x, y, rx, ry, hold = 1400, m = M.SMILE) => f(E.OPEN, E.OPEN, m, hold, { x, y, rx, ry });

let X, G;
function cell(gx, gy, s = 1) { const c = G.c * s, g = Math.max(1, Math.round(G.c * .08)); X.fillRect(Math.round(G.x + gx * G.c), Math.round(G.y + gy * G.c), Math.round(c) - (s === 1 ? g : 0), Math.round(c) - (s === 1 ? g : 0)); }
function pat(rows, gx, gy, flip, s = 1) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[flip ? r.length - 1 - i : i] === '#') cell(gx + i * s, gy + j * s, s); }); }
function eye(k, left, gx, x, y) {
  if (k === E.OPEN) EYES[0].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#' && !(i === 2 + x && j === 2 + y)) cell(gx + i, 5 + j); });
  else pat(EYES[k], gx, 5, !left && (k === E.SQ || k === E.ANGRY));
}
function drawFace(ctx, a, at, ink) {
  X = ctx; G = at; X.fillStyle = ink;
  if (a.l === E.GLASS) { const L = ['#######', '#######', '#######', '.#####.']; pat(L, 1, 6); pat(L, 12, 6); for (const i of [0, 8, 9, 10, 11, 19]) cell(i, 6); }
  else if (a.l === E.DIGITS) { const d = new Date(), h = d.getHours(), m = d.getMinutes(); [[h / 10 | 0, 1], [h % 10, 5], [m / 10 | 0, 12], [m % 10, 16]].forEach(([n, x]) => pat(DIGIT[n], x, 5)); }
  else { eye(a.l, true, 2, a.x, a.y); eye(a.r, false, 13, a.rx ?? a.x, a.ry ?? a.y); }
  const q = MOUTH[a.m]; pat(q[0], q[1], 13 + q[2]);
  if (EXTRA[a.e]) pat(...EXTRA[a.e]);
  if (a.e === 'blush') for (let i = 0; i < 3; i++) { cell(1 + i, 12); cell(16 + i, 12); }
  if (a.spray !== undefined) { SPRAY[a.spray].forEach(p => cell(...p)); if (!a.quiet) pat(WORD, 10 - WORD[0].length * WS / 2, WT, false, WS); }
}

/* ---------- 8-bit sound: [start ms, length ms, wave, from Hz, to Hz, from volume, to volume]; wave 1-4 = 12.5%, 25%, 50% pulse, noise ---------- */
function render(segs, SR) {
  const out = new Float32Array(Math.ceil((Math.max(...segs.map(s => s[0] + s[1])) + 30) * SR / 1000));
  for (const [t0, dur, w, f0, f1, v0, v1] of segs) {
    const a = Math.floor(t0 * SR / 1000), len = Math.floor(dur * SR / 1000); let ph = 0, reg = 1, nv = 1, acc = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len, fr = f0 * (f1 / f0) ** p, v = (v0 + (v1 - v0) * p) * Math.min(1, i / 24) * Math.min(1, (len - i) / 24); let s;
      if (w === 4) { acc += fr / SR; while (acc >= 1) { acc--; const b = (reg ^ (reg >> 1)) & 1; reg = (reg >> 1) | (b << 14); nv = reg & 1 ? 1 : -1; } s = nv; }
      else { ph = (ph + fr / SR) % 1; s = ph < [0, .125, .25, .5][w] ? 1 : -1; }
      out[a + i] += s * v * .32;
    }
  }
  return out;
}
