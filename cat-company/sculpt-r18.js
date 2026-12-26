// 貓身體：用一堆圓滑融合嘅形狀（SDF）雕出嚟，再變成網格，同時計好骨骼權重、毛流方向、毛長
// 單位：1 = 10cm。+Z 係貓面向嘅方向，+Y 向上，+X 係貓嘅左邊
(() => {
const N = window.Neko = window.Neko || {};

// ---------- 小工具 ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let fx = x - X, fy = y - Y, fz = z - Z;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const c = (i, j, k) => hash3(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(c(0,0,0), c(1,0,0), fx), lerp(c(0,1,0), c(1,1,0), fx), fy),
              lerp(lerp(c(0,0,1), c(1,0,1), fx), lerp(c(0,1,1), c(1,1,1), fx), fy), fz);
}
const fbm3 = (x, y, z) => noise3(x, y, z) * .55 + noise3(x * 2.1 + 7, y * 2.1, z * 2.1) * .3 + noise3(x * 4.3, y * 4.3 + 3, z * 4.3) * .15;
Object.assign(N, { clamp, lerp, sstep, noise3, fbm3 });

// ---------- 骨 ----------
const BONES = ['pelvis','spine1','spine2','chest','neck','head','jaw','earL','earR',
  'scapL','humL','radL','pawL','scapR','humR','radR','pawR',
  'femL','tibL','metL','toeL','femR','tibR','metR','toeR',
  't0','t1','t2','t3','t4','t5','t6','t7','ftoeL','ftoeR',
  'spine3','spine4','neck2','belly'];
const BI = {}; BONES.forEach((b, i) => BI[b] = i);
N.BONES = BONES; N.BI = BI;

// ---------- 品種體型 ----------
const base = {
  leg: 1, body: 1, girth: 1, bone: 1, size: 1, headS: 1, headW: 1, headH: 1, cheek: 1, muzzle: 1, muzzleW: 1, brow: 0,
  ear: 1, earW: 1, earSpread: 0, earFold: 0, earTuft: .3, eye: 1, eyeRound: 0, eyeTilt: .16, eyeGap: 1,
  tail: 1, tailR: 1, fur: .15, ruff: .2, belly: .19, tailFur: .15, cheekFur: .13, breech: .17, legFur: .085, headFur: .055, lift: .5
};
const breed = o => Object.assign({}, base, o);
N.BREEDS = {
  dsh:      breed({ name: '唐貓', note: '香港街坊貓，身形勻稱' }),
  bsh:      breed({ name: '英國短毛', note: '圓面、厚身、毛絨絨', leg: .88, girth: 1.17, bone: 1.18, headS: 1.07, headW: 1.13, cheek: 1.2, muzzle: .76, muzzleW: 1.12, ear: .8, earW: 1.02, earSpread: .1, eye: 1.1, eyeRound: .6, tail: .85, tailR: 1.25, fur: .21, ruff: .25, cheekFur: .17, belly: .22, tailFur: .19, headFur: .075, lift: .85 }),
  ash:      breed({ name: '美國短毛', note: '結實、下巴有力', girth: 1.08, bone: 1.1, headW: 1.05, cheek: 1.1, muzzleW: 1.1, ear: .92, fur: .15 }),
  persian:  breed({ name: '波斯', note: '扁面長毛，貴氣', leg: .76, girth: 1.15, bone: 1.2, headS: 1.08, headW: 1.15, headH: 1.03, cheek: 1.25, muzzle: .3, muzzleW: 1.15, brow: .5, ear: .62, earW: 1.0, earSpread: .2, earTuft: .8, eye: 1.18, eyeRound: .85, eyeTilt: .06, eyeGap: 1.08, tail: .75, tailR: 1.1, fur: .5, ruff: .85, belly: .75, tailFur: .85, cheekFur: .42, breech: .75, legFur: .24, headFur: .09, lift: .62 }),
  exotic:   breed({ name: '加菲貓', note: '異國短毛貓：波斯面配短毛', leg: .78, girth: 1.18, bone: 1.2, headS: 1.1, headW: 1.16, headH: 1.02, cheek: 1.25, muzzle: .32, muzzleW: 1.15, brow: .5, ear: .62, earSpread: .2, eye: 1.18, eyeRound: .85, eyeTilt: .06, eyeGap: 1.08, tail: .72, tailR: 1.25, fur: .24, ruff: .28, belly: .25, tailFur: .22, cheekFur: .19, headFur: .085, lift: .85 }),
  ragdoll:  breed({ name: '布偶', note: '大隻溫柔，藍眼長毛', size: 1.1, girth: 1.08, bone: 1.12, headW: 1.06, cheek: 1.1, ear: .95, earTuft: .7, eye: 1.05, tail: 1.1, fur: .36, ruff: .66, belly: .5, tailFur: .7, cheekFur: .27, breech: .55, legFur: .15, headFur: .07, lift: .5 }),
  siamese:  breed({ name: '暹羅', note: '修長、大耳、多說話', leg: 1.1, body: 1.08, girth: .82, bone: .84, headW: .87, headS: .96, cheek: .72, muzzle: 1.28, muzzleW: .86, ear: 1.32, earW: 1.22, earSpread: .22, eye: .98, eyeTilt: .3, tail: 1.15, tailR: .78, fur: .085, ruff: .1, belly: .1, tailFur: .075, cheekFur: .075, breech: .09, legFur: .055, headFur: .035, lift: .3 }),
  fold:     breed({ name: '摺耳', note: '摺耳仔，貓頭鷹面', leg: .88, girth: 1.12, bone: 1.1, headS: 1.07, headW: 1.12, cheek: 1.18, muzzle: .74, muzzleW: 1.1, ear: .74, earFold: 1, earSpread: .1, eye: 1.17, eyeRound: .85, eyeTilt: .08, tailR: 1.15, tail: .9, fur: .2, ruff: .25, cheekFur: .17, headFur: .075, lift: .8 }),
  maine:    breed({ name: '緬因', note: '巨型、方嘴、大尾', size: 1.22, leg: 1.05, body: 1.1, girth: 1.05, bone: 1.22, headS: .97, headH: 1.0, muzzle: 1.22, muzzleW: 1.22, ear: 1.22, earW: 1.05, earTuft: 1, eyeTilt: .22, eye: .95, tail: 1.2, tailR: 1.15, fur: .32, ruff: .72, belly: .55, tailFur: .82, cheekFur: .3, breech: .6, legFur: .14, headFur: .065, lift: .5 }),
  munchkin: breed({ name: '曼赤肯', note: '短腳仔，好多嘢做', leg: .52, headS: 1.03, headW: 1.05, cheek: 1.08, eye: 1.08, eyeRound: .4, fur: .17 }),
  russian:  breed({ name: '俄羅斯藍', note: '銀藍絲絨、綠眼', leg: 1.08, girth: .9, bone: .9, headW: .96, muzzle: 1.06, ear: 1.12, earW: 1.05, eyeTilt: .24, tail: 1.08, fur: .15, headFur: .055, lift: .75 }),
  bengal:   breed({ name: '豹貓', note: '野性身形、精力旺盛', leg: 1.08, body: 1.08, girth: .95, bone: 1.08, headS: .94, headW: .98, muzzle: 1.1, muzzleW: 1.12, ear: .88, eyeTilt: .18, tail: 1, tailR: 1.15, fur: .085, ruff: .11, belly: .12, tailFur: .1, cheekFur: .085, breech: .1, legFur: .06, headFur: .035, lift: .3 }),
  sphynx:   breed({ name: '無毛貓', note: '暖笠笠、皺皮、大耳', leg: 1.04, girth: .97, bone: .84, headW: .92, headS: .98, cheek: .95, muzzle: 1.0, muzzleW: 1.05, ear: 1.5, earW: 1.28, earSpread: .16, earTuft: 0, eye: 1.12, eyeTilt: .24, eyeRound: .3, tail: 1.05, tailR: .62, fur: .014, ruff: .014, belly: .014, tailFur: .014, cheekFur: .014, breech: .014, legFur: .014, headFur: .012, lift: 1, bald: 1 }),
};

// 細貓：頭大、眼大、腳短、毛鬆
N.kitten = B => Object.assign({}, B, { kit: true, size: B.size * .58, headS: B.headS * 1.24, leg: B.leg * .86, body: B.body * .9, girth: B.girth * .96, eye: B.eye * 1.1, eyeRound: Math.min(1, B.eyeRound + .35), muzzle: B.muzzle * .8, cheek: B.cheek * .95, ear: B.ear * .95, tail: B.tail * .72, tailR: B.tailR * .95, fur: B.bald ? B.fur : B.fur * 1.2, belly: B.bald ? B.belly : B.belly * 1.15, headFur: B.bald ? B.headFur : B.headFur * 1.35, cheekFur: B.bald ? B.cheekFur : B.cheekFur * 1.1, tailFur: B.bald ? B.tailFur : B.tailFur * 1.15, legFur: B.bald ? B.legFur : B.legFur * 1.2, lift: Math.min(1, B.lift + .22), kit: 1 });

// ---------- 靜止姿勢關節位置 ----------
N.joints = B => {
  const l = B.leg, b = B.body, J = {};
  const drop = 1.62 * (1 - l);            // 腳短咗，成個身跌低
  const y = v => v - drop;
  J.y = y;
  J.pelvis = [0, y(2.06), -1.38 * b]; J.chest = [0, y(1.96), .60 * b];
  const mix = t => [0, lerp(J.pelvis[1], J.chest[1], t), lerp(J.pelvis[2], J.chest[2], t)];
  for (let i = 1; i < 5; i++) J['spine' + i] = mix(i / 5);
  const cz = J.chest[2];
  J.neck = [0, y(2.16), cz + .34];
  J.head = [0, y(2.70), cz + .80];
  const hs = B.headS * 1.1; J.hs = hs; J.neck2 = [0, (J.neck[1] + J.head[1]) / 2, (J.neck[2] + J.head[2]) / 2]; J.belly = [0, y(1.5), lerp(J.pelvis[2], cz, .36)];
  J.HC = [0, J.head[1] + .14 * hs, J.head[2] + .26 * hs];  // 頭中心
  const hp = (x, yy, z) => [x * hs, J.HC[1] + yy * hs, J.HC[2] + z * hs];
  J.hp = hp;
  J.jaw = hp(0, -.13, .12);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    J['ear' + s] = hp(k * (.282 + .05 * B.earSpread) * B.headW, .20 * B.headH, -.03);
    J['scap' + s] = [k * .24, y(2.36), cz + .02];
    J['hum' + s] = [k * .33, y(1.86), cz + .26];
    J['rad' + s] = [k * .35, y(1.86) - .60 * l * .98 - .02, cz - .12];
    J['paw' + s] = [k * .32, .42, cz + .08];
    J['ball' + s] = [k * .32, .13, cz + .25];
    const pz = J.pelvis[2];
    J['fem' + s] = [k * .29, y(2.0), pz - .04];
    J['tib' + s] = [k * .40, lerp(.55, 1.34, sstep(.4, 1, l) * .0 + (l - .4) / .6), pz + .42 * lerp(.8, 1, l)];
    J['met' + s] = [k * .36, .28 + .44 * l, pz - .36 * lerp(.8, 1, l)];
    J['toe' + s] = [k * .36, .13, pz - .1];
    J['tip' + s] = [k * .36, .1, pz + .12];
  }
  J.tailLen = .355 * B.tail;
  for (let i = 0; i <= 8; i++) J['t' + i] = [0, y(2.24) - i * .012, J.pelvis[2] - .5 - i * J.tailLen];
  J.mz = .295 + .215 * B.muzzle;
  J.eyeR = .158 * hs * B.eye;
  const ez = .268 - .012 * (1 - Math.min(1, B.muzzle)) - .15 * (B.eye - 1);
  J.eyeL = hp(.168 * B.eyeGap * lerp(1, B.headW, .6), .03, ez);
  J.eyeRt = [-J.eyeL[0], J.eyeL[1], J.eyeL[2]];
  J.eyeYaw = .27;
  J.nose = hp(0, -.11 + .06 * (1 - B.muzzle), J.mz + .10);
  return J;
};

// ---------- 形狀 ----------
// 每個 prim：{t:0 圓錐膠囊|1 橢球, a,b,ra,rb | c,r,(rx) , k 融合度, bone, g 群組}
N.prims = (B, J) => {
  const P = [], g = B.girth, bo = B.bone, y = J.y, hs = J.hs, hp = J.hp;
  const cone = (a, b, ra, rb, k, bone, grp) => P.push({ t: 0, a, b, ra, rb, k, bone: BI[bone], g: grp });
  const ell = (c, r, k, bone, grp, rx = 0) => P.push({ t: 1, c, r, k, bone: BI[bone], g: grp, cs: Math.cos(rx), sn: Math.sin(rx) });
  const pz = J.pelvis[2], cz = J.chest[2];
  // 軀幹
  ell([0, y(2.05), pz - .1], [.43 * g, .50 * g, .52], .1, 'pelvis', 'T');
  cone([0, y(2.0), pz + .3], [0, y(1.95), lerp(pz, cz, .5)], .49 * g, .535 * g, .25, 'spine1', 'T');
  cone([0, y(1.95), lerp(pz, cz, .5)], [0, y(1.94), cz - .05], .535 * g, .535 * g, .2, 'spine2', 'T');
  ell([0, y(1.93), cz + .12], [.42 * g, .52 * g, .5], .2, 'chest', 'T');
  for (const k of [1, -1]) ell([k * .25 * g, y(2.12), cz + .08], [.17, .37, .32], .2, k > 0 ? 'scapL' : 'scapR', k > 0 ? 'FL' : 'FR', -.35);
  // 頸
  cone([0, y(2.06), cz + .3], [J.head[0], J.head[1] - .02, J.head[2] + .02], .345 * lerp(1, g, .7), .235 * hs * lerp(1, g, .5), .2, 'neck', 'N');
  // 前腳
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const grp = 'F' + s;
    cone(J['hum' + s], J['rad' + s], .235 * lerp(1, bo, .6), .165 * bo, .16, 'hum' + s, grp);
    cone(J['rad' + s], J['paw' + s], .165 * bo, .104 * bo, .06, 'rad' + s, grp);
    const p = J['paw' + s], q = J['ball' + s];
    cone(p, [q[0], q[1] + .01, q[2] - .03], .104 * bo, .116 * bo, .05, 'paw' + s, grp);
    ell([q[0], .115, q[2] + .02], [.142 * bo, .10, .165 * bo], .06, 'ftoe' + s, grp);
    for (let i = 0; i < 4; i++) { const o = i - 1.5; ell([q[0] + o * .068 * bo, .082, q[2] + .135 * bo - Math.abs(o) * .028], [.041 * bo, .062, .075], .022, 'ftoe' + s, grp); }
    // 後腳
    const h = 'H' + s, f = J['fem' + s], t = J['tib' + s], m = J['met' + s], e = J['toe' + s];
    cone([f[0] * 1.05, f[1] - .08, f[2] + .04], [t[0] * .97, t[1] + .06, t[2] - .06], .40 * lerp(1, g, .5), .25 * bo, .18, 'fem' + s, h);
    cone([t[0], t[1], t[2]], m, .205 * bo, .098 * bo, .1, 'tib' + s, h);
    cone(m, e, .102 * bo, .108 * bo, .05, 'met' + s, h);
    ell([e[0], .108, e[2] + .06], [.135 * bo, .095, .18 * bo], .06, 'toe' + s, h);
    for (let i = 0; i < 4; i++) { const o = i - 1.5; ell([e[0] + o * .064 * bo, .078, e[2] + .19 * bo - Math.abs(o) * .026], [.039 * bo, .058, .072], .022, 'toe' + s, h); }
  }
  // 尾
  for (let i = 0; i < 8; i++) {
    const r = i => B.tailR * lerp(.13, .08, i / 8);
    cone(J['t' + i], J['t' + (i + 1)], i ? r(i) : r(0) * 1.15, r(i + 1), i ? .03 : .16, 't' + i, 'A');
  }
  // 頭
  const hw = B.headW, hh = B.headH, mz = B.muzzle, mw = B.muzzleW, ck = B.cheek;
  const E = (x, yy, z, rx, ry, rz, k, bone = 'head', rot = 0) => ell(hp(x, yy, z), [rx * hs, ry * hs, rz * hs], k * hs, bone, 'D', rot);
  E(0, .06, -.02, .425 * hw, .33 * hh, .42, .1);                          // 顱
  for (const k of [1, -1]) {
    E(k * .245 * hw, -.055, .09, .205 * hw * lerp(1, ck, .7), .20 * lerp(1, ck, .5), .25, .13);         // 面珠
    E(k * .165 * hw, .15, .285, .12, .075, .11, .1);                        // 眉骨
    E(k * .16 * hw, -.10, .28, .12, .11, .13, .1);                        // 眼下
  }
  P.push({ t: 0, a: hp(0, .06, .27), b: J.nose.map((v, i) => i === 2 ? v - .1 * hs : i === 1 ? v + .035 * hs : v), ra: .165 * hs, rb: .075 * hs * lerp(1, mw, .5), k: .1 * hs, bone: BI.head, g: 'D' });
  const mzz = J.mz;
  for (const k of [1, -1]) E(k * .074 * mw, -.180, mzz - .012, .092 * mw, .072, .105, .045);           // 鬍鬚墊
  E(0, -.175, mzz - .13, .15 * mw, .11, .16, .08);
  E(0, -.288, mzz - .04, .086 * mw, .06, .09, .04, 'jaw');                  // 下巴
  E(0, -.255, .18, .18 * mw * lerp(1, hw, .5), .085, .22, .1, 'jaw');            // 下顎
  ell([J.nose[0], J.nose[1], J.nose[2] - .035 * hs], [.052 * hs * lerp(1, mw, .4), .038 * hs, .042 * hs], .02 * hs, 'head', 'D', -.5);  // 鼻
  return P;
};

function flatten(P) {
  const n = P.length, F = new Float32Array(n * 13);
  P.forEach((p, i) => {
    const o = i * 13; F[o] = p.t; F[o + 12] = p.k;
    if (p.t === 0) { F.set(p.a, o + 1); F.set([p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]], o + 4); F[o + 7] = p.ra; F[o + 8] = p.rb; F[o + 9] = 1 / (F[o+4] ** 2 + F[o+5] ** 2 + F[o+6] ** 2); }
    else { F.set(p.c, o + 1); F.set(p.r, o + 4); F[o + 7] = p.cs; F[o + 8] = p.sn; }
  });
  return F;
}
function primD(F, o, x, y, z) {
  const px = x - F[o + 1], py = y - F[o + 2], pz = z - F[o + 3];
  if (F[o] === 0) {
    const bx = F[o + 4], by = F[o + 5], bz = F[o + 6];
    let h = (px * bx + py * by + pz * bz) * F[o + 9]; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (F[o + 7] + (F[o + 8] - F[o + 7]) * h);
  }
  const c = F[o + 7], s = F[o + 8], qy = c * py + s * pz, qz = -s * py + c * pz;
  const ax = px / F[o + 4], ay = qy / F[o + 5], az = qz / F[o + 6];
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / F[o + 4], by = ay / F[o + 5], bz = az / F[o + 6];
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 < 1e-6 ? -Math.min(F[o + 4], F[o + 5], F[o + 6]) : k0 * (k0 - 1) / k1;
}

N.makeSDF = (B, J) => {
  const P = N.prims(B, J), F = flatten(P), n = P.length;
  const ex = J.eyeL[0], ey = J.eyeL[1], ez = J.eyeL[2], er = J.eyeR * 1.02, hs = J.hs;
  const axz = [Math.sin(J.eyeYaw) * Math.cos(.1), Math.sin(.1), Math.cos(J.eyeYaw) * Math.cos(.1)];
  const sdf = (x, y, z, raw) => {
    let d = 1e9;
    for (let i = 0, o = 0; i < n; i++, o += 13) {
      const e = primD(F, o, x, y, z), k = F[o + 12];
      const h = k - Math.abs(d - e);
      d = Math.min(d, e); if (h > 0) d -= h * h / (4 * k);
    }
    return d;
  };
  return { P, F, sdf, primD: (i, x, y, z) => primD(F, i * 13, x, y, z) };
};

// ---------- 網格化（surface nets） ----------
function surfaceNets(sdf, lo, hi, cell, keep) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  const V = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k);
  const S = 4, act = [];
  for (let k = 0; k < nz - 1; k += S) for (let j = 0; j < ny - 1; j += S) for (let i = 0; i < nx - 1; i += S) {
    const c = S / 2; if (Math.abs(sdf(lo[0] + (i + c) * cell, lo[1] + (j + c) * cell, lo[2] + (k + c) * cell)) < cell * S * 1.15) {
      act.push(i, j, k);
      for (let c2 = 0; c2 <= S; c2++) for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) {
        const I = i + a, Jj = j + b, K = k + c2; if (I >= nx || Jj >= ny || K >= nz) continue;
        const q = id(I, Jj, K); if (V[q] === 9) V[q] = sdf(lo[0] + I * cell, lo[1] + Jj * cell, lo[2] + K * cell);
      }
    }
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], tri = [];
  const eg = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  const each = f => { for (let q = 0; q < act.length; q += 3) for (let c = 0; c < S; c++) for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const i = act[q] + a, j = act[q + 1] + b, k = act[q + 2] + c; if (i < nx - 1 && j < ny - 1 && k < nz - 1) f(i, j, k); } };
  const v = new Float32Array(8);
  each((i, j, k) => {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) return;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of eg) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); n++; }
    const p = [lo[0] + (i + sx / n) * cell, lo[1] + (j + sy / n) * cell, lo[2] + (k + sz / n) * cell];
    if (!keep(p)) return;
    vid[id(i, j, k)] = pos.length / 3; pos.push(...p);
  });
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? tri.push(a, c, b, b, c, d) : tri.push(a, b, c, b, d, c); };
  each((i, j, k) => {
    const s0 = V[id(i, j, k)] < 0;
    if (j && k && (V[id(i + 1, j, k)] < 0) !== s0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j - 1, k)], vid[id(i, j, k)], !s0);
    if (i && k && (V[id(i, j + 1, k)] < 0) !== s0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k - 1)], vid[id(i, j, k)], !s0);
    if (i && j && (V[id(i, j, k + 1)] < 0) !== s0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i - 1, j, k)], vid[id(i, j, k)], !s0);
  });
  return { pos, tri };
}

// ---------- 組裝 ----------
N.buildCat = (B) => {
  const J = N.joints(B), S = N.makeSDF(B, J), { sdf, P } = S, hs = J.hs, hp = J.hp;
  const cutN = [0, .72, .69], cutD = (J.neck[1] + (J.head[1] - J.neck[1]) * .62) * cutN[0 + 1] + (J.neck[2] + (J.head[2] - J.neck[2]) * .62) * cutN[2];
  const side = p => p[1] * cutN[1] + p[2] * cutN[2] - cutD;
  const cH = .023, cB = .036;
  // 計算範圍要包得晒成個頭：闊面幼貓（加菲、波斯）會闊過預設，量到掂邊就加闊，否則兩邊面會俾人切穿
  const hB = [.72, J.HC[1] + .62, J.HC[2] + .95], y0 = J.head[1] - .75, z0 = J.head[2] - .55, hit = (ax, v) => { const m = cH * 1.5, p = [0, 0, 0], r = ax === 0 ? [[y0, hB[1]], [z0, hB[2]]] : ax === 1 ? [[-hB[0], hB[0]], [z0, hB[2]]] : [[-hB[0], hB[0]], [y0, hB[1]]], o = [0, 1, 2].filter(i => i !== ax); p[ax] = v; for (let a = r[0][0]; a <= r[0][1]; a += .05) for (let b = r[1][0]; b <= r[1][1]; b += .05) { p[o[0]] = a; p[o[1]] = b; if (sdf(p[0], p[1], p[2]) < m && side(p) > -.03 && p[2] > J.head[2] - .5) return true; } return false; };
  for (const ax of [0, 1, 2]) for (let i = 0; i < 40 && hit(ax, hB[ax]); i++) hB[ax] += cH;
  N.headGrid = hB.map((v, i) => +(v - [.72, J.HC[1] + .62, J.HC[2] + .95][i]).toFixed(3));
  const head = surfaceNets(sdf, [-hB[0], y0, z0], hB, cH, p => side(p) > -.03 && p[2] > J.head[2] - .5);
  const body = surfaceNets(sdf, [-1.15, -.02, J.t8[2] - .25], [1.15, J.HC[1] + .2, J.HC[2] + .5], cB, p => side(p) < .02);
  const pos = [], nor = [], idx = [], part = [], lid = [];
  const grad = (p, e) => { const a = sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]), b = sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]), c = sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (const m of [head, body]) {
    const off = pos.length / 3, e = m === head ? .008 : .012;
    for (let i = 0; i < m.pos.length; i += 3) {
      let p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]], g = grad(p, e);
      const d = clamp(sdf(...p), -.03, .03); p = p.map((v, q) => v - g[q] * d); g = grad(p, e);
      pos.push(...p); nor.push(...g); part.push(0);
      { const k = p[0] > 0 ? 1 : -1, dx = Math.abs(p[0]) - J.eyeL[0], dy = p[1] - J.eyeL[1], dz = p[2] - J.eyeL[2], cy = Math.cos(J.eyeYaw), sy = Math.sin(J.eyeYaw), cp = Math.cos(.1), sp = Math.sin(.1), f = dx * sy * cp + dy * sp + dz * cy * cp; const q = f > -.05 ? Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - f * f)) / J.eyeR : 9; lid.push(Math.min(q, 9), 0, -1); }
    }
    for (const t of m.tri) idx.push(t + off);
  }
  // 眼皮：包住眼球嘅薄殼，shader 會跟表情開合
  const eyeBasis = k => { const yw = J.eyeYaw * k, c = Math.cos(yw), s = Math.sin(yw), pt = .1, cp = Math.cos(pt), sp = Math.sin(pt); return { x: [c, 0, -s], z: [s * cp, sp, c * cp], y: [-s * sp, cp, -c * sp] }; };
  J.eyeBasis = eyeBasis;
  for (const k of [1, -1]) {
    const off = pos.length / 3, E = k > 0 ? J.eyeL : J.eyeRt, b = eyeBasis(k), R = J.eyeR, NN = 44, M = 26, W = NN + 1, pp = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= NN; i++) {
      const st = j / M * .985, ph = i / NN * Math.PI * 2, u = st * Math.cos(ph), v = st * Math.sin(ph), w = Math.sqrt(1 - st * st);
      const d = [0, 1, 2].map(q => b.x[q] * u + b.y[q] * v + b.z[q] * w);
      let a0 = R * .6, a1 = R * 2; if (sdf(E[0] + d[0] * a1, E[1] + d[1] * a1, E[2] + d[2] * a1, 1) < 0) a0 = a1; else for (let t = 0; t < 14; t++) { const m = (a0 + a1) / 2; sdf(E[0] + d[0] * m, E[1] + d[1] * m, E[2] + d[2] * m, 1) < 0 ? a0 = m : a1 = m; }
      const hd = clamp(a0, R * .8, R * 1.7), em = Math.hypot(u / .75, (v - u * k * B.eyeTilt) / (v > 0 ? .60 : .50)), s1 = st / Math.max(em, 1e-3), bl = em < 1 ? 0 : Math.pow(clamp((st - s1) / (.90 - s1), 0, 1), .9), r = lerp(R * 1.03, hd - .0015, bl);
      pp.push([E[0] + d[0] * r, E[1] + d[1] * r, E[2] + d[2] * r]); lid.push(u * k, v, 1); part.push(1);
    }
    for (let j = 0; j <= M; j++) for (let i = 0; i <= NN; i++) {
      const at = (jj, ii) => pp[clamp(jj, 0, M) * W + (ii + NN) % NN], o = Math.max(j, 1), A = at(o, i + 1), Bq = at(o, i - 1), C = at(Math.min(o + 1, M), i), D = at(o - 1, i);
      const e1 = [0, 1, 2].map(q => A[q] - Bq[q]), e2 = [0, 1, 2].map(q => C[q] - D[q]); let n = [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]]; const l = Math.hypot(...n) || 1;
      if (j === 0) n = b.z.slice(); else n = n.map(q => q / l); pos.push(...pp[j * W + i]); nor.push(...n);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < NN; i++) { const a = off + j * W + i, c = a + W; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  // 耳仔
  const earSurf = {};
  const EH = .385 * B.ear * hs, EW = .255 * B.earW * lerp(1, B.ear, .6) * hs;
  J.earH = EH;
  for (const k of [1, -1]) {
    const O = J[k > 0 ? 'earL' : 'earR'], U = 15, Vn = 16, tilt = (.30 + .3 * B.earSpread) * k, ya = (.36 + .1 * B.earSpread) * k;
    const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(ya), sy = Math.sin(ya);
    const xf = p => { let [x, yy, z] = p; [z, yy] = [z + yy * -.02, yy]; let X = x * cy + z * sy, Z = -x * sy + z * cy; return [X * ct + yy * st, -X * st + yy * ct, Z]; };
    const surf = (u, v, off) => {
      const vv = v * 1.22 - .22;                                           // 底部插入頭入面
      const w = EW * Math.pow(Math.max(0, 1 - Math.max(vv, 0)), .62) * (vv < 0 ? 1 + vv * .1 : 1) * (1 - .10 * Math.exp(-((vv - .1) ** 2) * 60)) + .004 * hs;
      const Phi = lerp(1.0, .34, sstep(-.1, 1, vv)), R = w / Phi, a = u * Phi;
      let x = (R + off) * Math.sin(a), z = -(R + off) * Math.cos(a) + R * Math.cos(Phi) * .55, y = vv * EH;
      if (B.earFold) { const b = sstep(.12, .85, vv) * 2.55, r = EH * .3; const h0 = .2 * EH; if (y > h0) { const s = (y - h0) / r, t = Math.min(s, 2.3); y = h0 + r * Math.sin(t) - (s > t ? (s - t) * r * .55 : 0); z += r * (1 - Math.cos(t)) + (s > t ? (s - t) * r * .55 : 0); x *= 1 + .12 * b; } }
      else z += -.05 * EH * vv * vv;
      return [x, y, z];
    };
    earSurf[k] = (u, v, o) => { const q = xf(surf(u, v, o)); return [O[0] + q[0], O[1] + q[1], O[2] + q[2]]; };
    for (const inner of [0, 1]) {
      const off = pos.length / 3;
      for (let j = 0; j <= Vn; j++) for (let i = 0; i <= U; i++) {
        const u = i / U * 2 - 1, v = 1 - Math.pow(1 - j / Vn, 1.7), e = 1e-3, o = inner ? -.012 * hs : .012 * hs * (1 - Math.abs(u) ** 6);
        const p = surf(u, v, o), pu = surf(u + e, v, o), pv = surf(u, v + (j === Vn ? -e : e), o), sg = j === Vn ? -1 : 1;
        const du = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]], dv = [(pv[0] - p[0]) * sg, (pv[1] - p[1]) * sg, (pv[2] - p[2]) * sg];
        let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
        const L = Math.hypot(...n) || 1, sgn = inner ? 1 : -1; n = n.map(q => q / L * sgn);
        const q = xf(p), m = xf([n[0], n[1], n[2]]), ml = Math.hypot(...m) || 1;
        pos.push(O[0] + q[0], O[1] + q[1], O[2] + q[2]); nor.push(...m.map(a => a / ml)); part.push(inner ? 3 : 2); lid.push(u * k, v * 1.22 - .22, 0);
      }
      for (let j = 0; j < Vn; j++) for (let i = 0; i < U; i++) { const a = off + j * (U + 1) + i, c = a + U + 1; inner ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
  }

  const nV = pos.length / 3;
  const position = new Float32Array(pos), normal = new Float32Array(nor), flow = new Float32Array(nV * 3), si = new Float32Array(nV * 4), sw = new Float32Array(nV * 4), aux = new Float32Array(nV * 4), ao = new Float32Array(nV), lidA = new Float32Array(lid);
  const groups = { T: 0, N: 1, D: 2, FL: 3, FR: 4, HL: 5, HR: 6, A: 7 }, PG = P.map(p => groups[p.g]);
  const wB = new Float32Array(BONES.length), dB = new Float32Array(BONES.length), dG = new Float32Array(8);
  const spz = [J.pelvis[2], J.chest[2]], SP = ['pelvis', 'spine1', 'spine2', 'spine3', 'spine4', 'chest'].map(b => BI[b]);
  const nose = J.nose, HC = J.HC;
  const mzz = J.mz;
  for (let i = 0; i < nV; i++) {
    const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2], pt = part[i];
    const lx = (x - HC[0]) / hs, ly = (y - HC[1]) / hs, lz = (z - HC[2]) / hs, ax = Math.abs(lx);
    // 口形：中間人中，兩邊向上彎嘅 ω
    const mx = ax / B.muzzleW;
    const mouthY = -.232 - .030 * Math.sin(clamp(mx / .12, 0, 1) * Math.PI) + .5 * Math.max(0, mx - .11) ** 1.7;
    let mouth = (ly - mouthY); const mouthFront = lz > mzz - .20 && mx < .165 ? 1 : 0;
    wB.fill(0);
    if (pt === 1) wB[BI.head] = 1;
    else if (pt >= 2) { const v = lid[i * 3 + 1], t = sstep(-.12, .14, v); wB[x > 0 ? BI.earL : BI.earR] = t; wB[BI.head] = 1 - t; }
    else {
      dB.fill(9); dG.fill(9);
      for (let q = 0; q < P.length; q++) { const d = S.primD(q, x, y, z), b = P[q].bone; if (d < dB[b]) dB[b] = d; if (d < dG[PG[q]]) dG[PG[q]] = d; }
      let mn = 9; for (let q = 0; q < 8; q++) mn = Math.min(mn, dG[q]);
      const gs = [.13, .12, .12, .1, .1, .12, .12, .1]; let gt = 0;
      const wG = [...dG].map((d, q) => { let w = Math.exp(-(d - mn) / gs[q]); if (w < .05) w = 0; gt += w; return w; });
      for (let q = 0; q < 8; q++) {
        const W = wG[q] / gt; if (!W) continue;
        if (q === 0) { // 脊椎按 z 分配
          const t = clamp((z - spz[0]) / (spz[1] - spz[0]) * 5, 0, 5), a = Math.min(4, Math.floor(t)), f = t - a, bl = .72 * sstep(.1, -.75, normal[i * 3 + 1]) * sstep(spz[0] - .15, spz[0] + .4, z) * sstep(spz[1] - .25, spz[1] - .95, z); wB[SP[a]] += W * (1 - f) * (1 - bl); wB[SP[a + 1]] += W * f * (1 - bl); wB[BI.belly] += W * bl;
        } else if (q === 1) { const t = clamp(((y - J.neck[1]) * .62 + (z - J.neck[2]) * .58) / .62, -.4, 1.2); const a = sstep(-.35, .2, t), b = sstep(.62, 1.15, t); wB[BI.chest] += W * (1 - a); const c = sstep(.12, .72, t); wB[BI.neck] += W * a * (1 - b) * (1 - c); wB[BI.neck2] += W * a * (1 - b) * c; wB[BI.head] += W * a * b; }
        else if (q === 2) {
          let jw = 0; if (lz > -.05) { const fr = sstep(.02, .3, lz); jw = sstep(.0, -.035, mouth) * fr; jw = lerp(sstep(-.12, -.3, ly) * .5 * fr, jw, sstep(.2, .32, lz)); }
          wB[BI.jaw] += W * jw; wB[BI.head] += W * (1 - jw);
        } else {
          let m2 = 9, tot = 0; const bs = []; for (let b = 0; b < BONES.length; b++) { const bg = b > 34 ? -1 : b === 33 ? 3 : b === 34 ? 4 : b >= 25 ? 7 : b >= 21 ? 6 : b >= 17 ? 5 : b >= 13 ? 4 : b >= 9 ? 3 : -1; if (bg === q) { bs.push(b); m2 = Math.min(m2, dB[b]); } }
          const ks = q === 7 ? .05 : .055; const ww = bs.map(b => { const w = Math.exp(-(dB[b] - m2) / ks); tot += w; return w; }); bs.forEach((b, r) => wB[b] += W * ww[r] / tot);
        }
      }
    }
    // 取最大四個
    const o4 = [0, 0, 0, 0], w4 = [0, 0, 0, 0]; let sum = 0;
    for (let s = 0; s < 4; s++) { let bi = 0, bw = -1; for (let b = 0; b < wB.length; b++) if (wB[b] > bw) { bw = wB[b]; bi = b; } o4[s] = bi; w4[s] = Math.max(0, bw); wB[bi] = -1; sum += w4[s]; }
    si.set(o4, i * 4); sw.set(w4.map(w => w / sum), i * 4);
    const wOf = names => { let s = 0; for (let q = 0; q < 4; q++) if (names.includes(BONES[o4[q]])) s += w4[q] / sum; return s; };

    // 毛流 + 毛長
    const wh = pt ? 1 : wOf(['head', 'jaw']), wn = wOf(['neck', 'neck2']), wt = o4.reduce((s, b, q) => s + (b >= 25 && b < 33 ? w4[q] / sum : 0), 0);
    const wfl = wOf(['radL', 'radR', 'pawL', 'pawR', 'ftoeL', 'ftoeR']), wfu = wOf(['humL', 'humR', 'scapL', 'scapR']), whl = wOf(['metL', 'metR', 'toeL', 'toeR']), whm = wOf(['tibL', 'tibR']), whu = wOf(['femL', 'femR']);
    const legW = clamp(wfl + wfu * .5 + whl + whm + whu * .5, 0, 1), wb = clamp(1 - wh - wn - wt - legW, 0, 1);
    const f = [0, 0, 0], add = (v, w) => { f[0] += v[0] * w; f[1] += v[1] * w; f[2] += v[2] * w; };
    const nx = normal[i * 3], ny = normal[i * 3 + 1], nz = normal[i * 3 + 2];
    { const d = [x * 1.1, y - nose[1] - .05, (z - nose[2]) * 1.0 - .05], L = Math.hypot(...d) || 1; add(d.map(v => v / L), wh * 1.5); }
    add([0, -.75, -.65 * sstep(.2, -.6, nz) - .05], wn * 1.2); add([x * .4, -.45, -1], wb); add([0, 0, -1], wt * 2); add([x * .3, -1, -.25], legW * 1.3);
    if (pt === 2) { f[0] = x * .3; f[1] = 1; f[2] = -.1; }
    if (pt === 3) { f[0] = Math.sign(x) * (lid[i * 3] < 0 ? .9 : -.25); f[1] = .75; f[2] = .7; }
    const dn = f[0] * nx + f[1] * ny + f[2] * nz; let fx = f[0] - nx * dn, fy = f[1] - ny * dn, fz = f[2] - nz * dn; const fl = Math.hypot(fx, fy, fz) || 1;
    flow.set([fx / fl, fy / fl, fz / fl], i * 3);
    const bellyK = sstep(-.15, -.75, ny) * wb, breech = clamp(whu + whm * .4, 0, 1) * sstep(.1, -.7, nz);
    const headL = (() => {
      const dN = Math.hypot(lx, ly + .14, (lz - mzz) * .8);                 // 離鼻愈近愈短
      let L = lerp(.018 + .012 * Math.min(1, B.headFur / .055), B.headFur, sstep(.12, .4, dN));
      L = lerp(L, B.cheekFur, sstep(.24, .5, ax + Math.max(0, -ly) * .25) * sstep(.42, .1, lz) * sstep(.22, 0, ly));
      const eD = Math.min(Math.hypot(x - J.eyeL[0], y - J.eyeL[1], z - J.eyeL[2]), Math.hypot(x + J.eyeL[0], y - J.eyeL[1], z - J.eyeL[2])) / J.eyeR;
      return L * lerp(.35, 1, sstep(1.0, 1.7, eD));
    })();
    let len = headL * wh + lerp(B.ruff, B.fur, .3) * wn + lerp(B.fur, B.belly, bellyK) * wb + B.tailFur * wt * lerp(.75, 1.05, sstep(J.t1[2], J.t5[2], z)) * sstep(J.t8[2] - .06, J.t7[2] + .05, z + .0) ** .3
      + (B.legFur * (wfl + whl + whm * .5) + lerp(B.legFur, B.fur, .7) * (wfu + whm * .5) + lerp(B.fur, B.breech, breech) * whu);
    const chestFront = clamp(wn + wOf(['chest', 'humL', 'humR']) , 0, 1) * sstep(-.1, .7, nz) * (1 - wh); len = lerp(len, Math.max(len, B.ruff), chestFront);
    len = lerp(len, .03, clamp((wOf(['ftoeL', 'ftoeR', 'pawL', 'pawR', 'toeL', 'toeR'])) * sstep(.22, .06, y) * .7, 0, 1));
    let skin = 0;
    if (pt === 1) { const q = Math.hypot(lid[i * 3], lid[i * 3 + 1]); len = lerp(.012, len, sstep(.72, .96, q)); }
    if (pt === 2) { const v = lid[i * 3 + 1]; len = lerp(Math.min(B.headFur, .06), .02, sstep(.1, .8, v)); if (B.bald) len = .008; }
    if (pt === 3) { const u = Math.abs(lid[i * 3]), v = lid[i * 3 + 1]; const inn = lid[i * 3] < 0; const edge = clamp((inn ? sstep(.12, .7, u) : sstep(.55, 1, u) * .7) * sstep(.82, .25, v) + sstep(.22, -.1, v), 0, 1); len = B.bald ? .003 : .008 + edge * .07; skin = 1 - clamp(edge * 1.1, 0, .9); }
    // 肉墊
    let pad = 0; if (!pt && y < .14 && ny < -.45) {
      for (const s of ['L', 'R']) for (const [bn, w0] of [['ball' + s, .02], ['toe' + s, .07]]) {
        const q = J[bn], bx = x - q[0], bz = z - q[2] - w0; let d = Math.hypot(bx / .072, (bz + .02) / .055); for (let t = 0; t < 4; t++) { const o = t - 1.5; d = Math.min(d, Math.hypot((bx - o * .068 * B.bone) / .027, (bz - .125 + Math.abs(o) * .03) / .036)); }
        pad = Math.max(pad, sstep(1.25, .8, d));
      } if (pad > 0) { len *= 1 - pad; skin = Math.max(skin, pad); } }
    // 鼻頭：倒三角
    let noseSd = 1; if (!pt && wh > .5) { const nx0 = Math.abs(x - nose[0]) / hs, ny0 = (y - nose[1]) / hs, nz0 = (z - nose[2]) / hs; if (nz0 > -.09) { const wT = lerp(1, B.muzzleW, .4); noseSd = Math.max(ny0 - .026, nx0 / wT - .058 * (ny0 + .056) / .082); } }
    if (noseSd < .008) len = Math.min(len, .002 + Math.max(0, noseSd) * 1.5);
    if (!pt && mouthFront && Math.abs(mouth) < .02) len *= .5;
    if (!pt) { let a = 0; for (const [h, w] of [[.12, .9], [.3, .7], [.6, .45]]) a += Math.max(0, h - sdf(x + nx * h, y + ny * h, z + nz * h)) / h * w; ao[i] = clamp(1 - a * .5, .52, 1); } else ao[i] = pt === 3 ? lerp(.3, 1, sstep(-.1, .75, lid[i * 3 + 1])) * lerp(.7, 1, Math.abs(lid[i * 3])) : pt === 2 ? lerp(.6, 1, sstep(-.1, .3, lid[i * 3 + 1])) : .85;
    if (B.bald && pt < 2) { const n = noise3(x * 5, y * 5, z * 5), q = pt || wh > .5 ? sstep(.16, .3, ly) * .9 : clamp(wn * 1.2 + wfu * .7 + whu * .4 + legW * .25, .1, 1), u = pt || wh > .5 ? Math.sin(ly * 95 + n * 5 + ax * 9) : Math.sin((y * .8 + z * .9) * 26 + n * 6); ao[i] *= 1 - q * .42 * Math.pow(Math.abs(u), 5); }
    aux.set([len, mouthFront && !pt ? mouth : 1, noseSd, skin], i * 4);
  }
  J.earSurf = earSurf;
  return { B, J, S, position, normal, flow, si, sw, aux, ao, lid: lidA, part, index: new Uint32Array(idx), nV };
};
})();
