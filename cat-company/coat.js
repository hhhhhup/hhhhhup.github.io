// 毛色：每粒頂點計四個遮罩（深色花紋、白色、橙色斑、淺色底），shader 再逐條毛髮混色
(() => {
const N = window.Neko, { clamp, lerp, sstep, fbm3, noise3 } = N;
// g 底色 d 深色 l 淺色 ag/ad 第二底色/深色（三花、玳瑁） tip 毛尖色
N.COATS = {
  orange:  { name: '橘虎斑', pat: 'tabby', g: '#cb8a50', d: '#95511f', l: '#f0dab6', nose: '#d58a7b', rim: '#7a4a35', pad: '#d99a90', eye: 'amber', sw: ['#d99350', '#a85a22'] },
  brown:   { name: '棕虎斑', pat: 'tabby', g: '#8a704e', d: '#2a1f16', l: '#c4b08d', nose: '#a9614f', rim: '#17110e', pad: '#2b211e', eye: 'green', sw: ['#94795a', '#2a211a'] },
  silver:  { name: '銀虎斑', pat: 'tabby', g: '#a9a8a3', d: '#262523', l: '#e8e5de', nose: '#b06d62', rim: '#1a1818', pad: '#2f2a2a', eye: 'green', sw: ['#bdbbb6', '#33312f'] },
  black:   { name: '純黑', pat: 'solid', g: '#28221f', d: '#171312', l: '#322a27', nose: '#1b1616', rim: '#0b0909', pad: '#1d1818', eye: 'gold', sw: ['#221d1c', '#0e0c0c'] },
  white:   { name: '純白', pat: 'solid', g: '#efeae0', d: '#e2dbce', l: '#f7f4ed', nose: '#e2a196', rim: '#b98a80', pad: '#e6aea5', eye: 'blue', sw: ['#f6f2ea', '#e3dccf'] },
  blue:    { name: '藍灰', pat: 'solid', g: '#75777b', d: '#55575c', l: '#8b8d90', nose: '#4b4b53', rim: '#2b2c31', pad: '#5c5860', eye: 'copper', sw: ['#7a818a', '#565d66'] },
  cream:   { name: '奶油', pat: 'tabby', soft: 1, g: '#e0bd90', d: '#c99a66', l: '#f6e9d2', nose: '#dc988a', rim: '#9a6a55', pad: '#e2a79c', eye: 'gold', sw: ['#ecd0a8', '#cf9f6b'] },
  tuxedo:  { name: '賓士貓', pat: 'solid', w: .5, g: '#26201e', d: '#161211', l: '#2d2623', nose: '#2a2020', rim: '#0b0909', pad: '#c98f87', eye: 'green', sw: ['#1a1615', '#f3efe7'] },
  orangew: { name: '橘白', pat: 'tabby', w: .55, g: '#cb8c53', d: '#985524', l: '#f0dab6', nose: '#dd9488', rim: '#8a5a45', pad: '#e2a79c', eye: 'amber', sw: ['#d99350', '#f6f2ea'] },
  bluew:   { name: '灰白', pat: 'solid', w: .55, g: '#7a7b7e', d: '#595b5f', l: '#909194', nose: '#cf8f88', rim: '#33343a', pad: '#dba199', eye: 'gold', sw: ['#7a818a', '#f6f2ea'] },
  tabbyw:  { name: '虎斑白', pat: 'tabby', w: .55, g: '#86704f', d: '#271d15', l: '#cbb794', nose: '#cf8579', rim: '#1d1613', pad: '#d99a90', eye: 'green', sw: ['#94795a', '#f6f2ea'] },
  calico:  { name: '三花', pat: 'solid', w: .68, alt: .5, g: '#28211e', d: '#181312', l: '#322a26', ag: '#cf8440', ad: '#a45a20', nose: '#d99085', rim: '#2a1f1b', pad: '#dda096', eye: 'gold', sw: ['#d08a45', '#221d1c'] },
  tortie:  { name: '玳瑁', pat: 'solid', alt: .47, fine: 1, g: '#1f1917', d: '#120f0e', l: '#2a221f', ag: '#a8642c', ad: '#80451a', nose: '#3a2826', rim: '#120e0d', pad: '#4a3532', eye: 'amber', sw: ['#a8642c', '#1f1917'] },
  seal:    { name: '海豹重點色', pat: 'point', soft: 2, g: '#e4d6be', d: '#3d2a21', l: '#f3e8d4', nose: '#2a1d1b', rim: '#1a1210', pad: '#3a2826', eye: 'blue', sw: ['#ecdfc8', '#35251d'] },
  bluept:  { name: '藍重點色', pat: 'point', soft: 2, g: '#e1ddd4', d: '#5f636c', l: '#f2efe8', nose: '#5b5a62', rim: '#33343a', pad: '#77717a', eye: 'blue', sw: ['#e9e5dc', '#6b6f78'] },
  sealw:   { name: '重點色手套白', pat: 'point', soft: 2, w: .5, g: '#e4d6be', d: '#4a352a', l: '#f3e8d4', nose: '#c98a80', rim: '#2a1c18', pad: '#dba199', eye: 'blue', sw: ['#3f2c23', '#f6f2ea'] },
  golden:  { name: '金漸層', pat: 'tip', g: '#dda765', d: '#7d5028', l: '#f6e2c0', tip: '#4a3016', tipA: .6, nose: '#b56a58', rim: '#241710', pad: '#2f221d', eye: 'green', sw: ['#dcb273', '#8a6436'] },
  silversh:{ name: '銀漸層', pat: 'tip', g: '#e4e2dc', d: '#8d8d8b', l: '#f7f5f0', tip: '#3f3f40', tipA: .55, nose: '#b06d62', rim: '#1c1a1a', pad: '#332d2d', eye: 'green', sw: ['#ecebe6', '#9a9a98'] },
  rosette: { name: '豹紋', pat: 'rosette', g: '#c18a4c', d: '#21160f', l: '#ecd8b4', nose: '#a55f4c', rim: '#17100c', pad: '#2a1f1b', eye: 'green', sw: ['#c98f4f', '#2f2017'] },
  smoke:   { name: '黑煙', pat: 'solid', g: '#242120', d: '#121010', l: '#3a3634', root: '#cfcac0', rootA: .8, nose: '#1f1a1a', rim: '#0b0909', pad: '#231d1d', eye: 'copper', sw: ['#2a2625', '#8a8580'] },
};
N.EYES = {
  gold:   { name: '金', a: '#e0a92a', b: '#8d5a10', c: '#f3d67a' },
  amber:  { name: '琥珀', a: '#cf7f1e', b: '#74390b', c: '#eab64e' },
  copper: { name: '銅', a: '#c25f17', b: '#6a2b08', c: '#e39a3c' },
  green:  { name: '綠', a: '#8fa83c', b: '#46611c', c: '#cfd27a' },
  aqua:   { name: '湖水綠', a: '#5fae97', b: '#22655a', c: '#b5dcc0' },
  blue:   { name: '藍', a: '#4d8fd1', b: '#1c4b8a', c: '#a5cdee' },
  odd:    { name: '鴛鴦眼', a: '#4d8fd1', b: '#1c4b8a', c: '#a5cdee', a2: '#e0a92a', b2: '#8d5a10', c2: '#f3d67a' },
};
N.BREED_COATS = {
  dsh: ['orange','brown','tabbyw','orangew','tuxedo','calico','tortie','black','white','bluew','silver','cream'],
  bsh: ['blue','golden','silversh','cream','bluew','black','white','silver','calico'],
  ash: ['silver','brown','orange','tabbyw','calico','cream'],
  persian: ['white','cream','blue','silversh','golden','black','smoke','tortie','orangew'],
  exotic: ['orange','orangew','cream','blue','white','silversh','calico','tuxedo'],
  ragdoll: ['seal','bluept','sealw'],
  siamese: ['seal','bluept'],
  fold: ['blue','silver','cream','bluew','silversh','golden','calico','white'],
  maine: ['brown','silver','orange','smoke','tabbyw','black','tortie','white'],
  munchkin: ['cream','orangew','brown','calico','tuxedo','silversh','golden','white'],
  russian: ['blue'],
  bengal: ['rosette','silver','brown'],
  sphynx: ['cream','white','blue','calico','tuxedo','black'],
};
N.BREED_EYE = { bsh: { blue: 'copper', golden: 'aqua', silversh: 'aqua' }, russian: { blue: 'green' }, sphynx: { blue: 'aqua', cream: 'aqua' }, fold: { silversh: 'aqua', golden: 'aqua' }, persian: { white: 'copper', silversh: 'aqua', golden: 'aqua' }, munchkin: { silversh: 'aqua', golden: 'aqua' } };

N.paintCoat = (M, C, seed = 1) => {
  const { J, B } = M, n = M.nV, out = new Float32Array(n * 4), hs = J.hs, HC = J.HC, p = M.position, no = M.normal;
  const sd = seed * 13.7, pz = J.pelvis[2], cz = J.chest[2], mz = J.mz, belly = J.y(1.42), back = J.y(2.5);
  for (let i = 0; i < n; i++) {
    const x = p[i*3], y = p[i*3+1], z = p[i*3+2], ny = no[i*3+1], nz = no[i*3+2], pt = M.part[i];
    const lx = (x - HC[0]) / hs, ly = (y - HC[1]) / hs, lz = (z - HC[2]) / hs, ax = Math.abs(lx);
    let wh = 0, wt = 0, wl = 0, wfoot = 0; for (let q = 0; q < 4; q++) { const b = N.BONES[M.si[i*4+q]], w = M.sw[i*4+q]; if (b === 'head' || b === 'jaw' || b.startsWith('ear')) wh += w; else if (/^t\d/.test(b)) wt += w; else if (/^(rad|paw|tib|met|toe|ftoe)/.test(b)) { wl += w; if (/^(paw|toe|met|ftoe)/.test(b)) wfoot += w; } }
    const nA = fbm3(x * 3 + sd, y * 3, z * 3 + sd), nB = fbm3(x * 9 + 5, y * 9 + sd, z * 9), nz1 = nA - .5, nz2 = nB - .5;
    const headness = sstep(.35, .65, wh), eyeD = Math.min(Math.hypot(x - J.eyeL[0], y - J.eyeL[1], z - J.eyeL[2] - .06), Math.hypot(x + J.eyeL[0], y - J.eyeL[1], z - J.eyeL[2] - .06)) / J.eyeR;
    // 淺色位：下巴、嘴邊、眼圈、肚
    const muzzleL = sstep(.235, .13, Math.hypot(lx * .95, (ly + .235) * 1.15, (lz - mz + .02) * .8) + nz2 * .05);
    const eyeL = sstep(1.2, .9, eyeD) * .34;
    let light = headness * Math.max(muzzleL, eyeL, sstep(-.2, -.32, ly)) + (1 - headness) * Math.max(sstep(-.35, -.85, ny) * (1 - clamp(wl * 1.6, 0, 1)) * (1 - wt), 0);
    if (!headness) light = Math.max(light, sstep(.55, .95, nz) * sstep(J.neck[1] - .5, J.neck[1], y) * .4);
    let dark = 0, white = 0, alt = 0;
    if (C.pat === 'tabby') {
      const br = sstep(.28, .5, nB);                                      // 斷續
      const ph = z * 15 + (y - 2) * 1.6 + nz1 * 7.5 + Math.abs(x) * 1.0;
      let body = sstep(.12, .75, Math.sin(ph) + nz2 * 1.5) * lerp(.55, 1, br) * sstep(belly - .1, belly + .25, y) * .92;
      body = Math.max(body, sstep(.085, .03, Math.abs(x + nz2 * .04)) * sstep(.5, .85, ny) * .95);
      body = Math.max(body, sstep(.05, .02, Math.abs(Math.abs(x) - .16 - nz2 * .06)) * sstep(.4, .75, ny) * br * .7);
      const leg = .85 * sstep(.25, .8, Math.sin(y * 19 + nz1 * 6 + z * 3) + nz2 * 1.3) * sstep(.1, .3, y) * (.4 + .6 * sstep(-.1, .3, x * Math.sign(p[i*3]) * no[i*3] / Math.max(.01, Math.abs(x)) + .2));
      const tail = Math.max(sstep(.0, .5, Math.sin(z * 11 + nz2 * 1.5)), sstep(J.t7[2] + .2, J.t7[2] - .05, z));
      let hd = 0;
      if (lz > -.35) {
        const up = sstep(.12, .2, ly) * sstep(-.35, -.1, lz + .3);
        const xx = ax / (1 + Math.max(0, ly - .15) * .4);
        const M1 = Math.max(sstep(.024, .008, Math.abs(xx - .035 - nz2 * .03)), sstep(.028, .01, Math.abs(xx - .115 - nz2 * .03 - (ly - .2) * .15)), sstep(.03, .012, Math.abs(xx - .205 - (ly - .2) * .28 - nz2 * .03)));
        hd = up * M1 * sstep(.22, .42, nB + ly * .2) * .92;
        hd = Math.max(hd, sstep(.022, .008, Math.abs(ly - .165 - ax * .2 + (ax - .12) ** 2 * 1.2)) * sstep(.26, .2, ax) * sstep(.03, .06, ax) * sstep(.2, .3, lz) * .35);
        const ck = sstep(.27, .33, ax) * sstep(.42, .3, lz);
        hd = Math.max(hd, ck * sstep(.026, .01, Math.abs(ly + .015 + (ax - .3) * .5 - nz2 * .05)), ck * sstep(.03, .012, Math.abs(ly + .15 + (ax - .3) * .35 - nz2 * .06)));
        hd = Math.max(hd, sstep(.07, .03, Math.abs(ax - (.27 + .0))) * 0);
      }
      const nb = sstep(.45, .85, Math.sin((y * .7 + z * .75) * 17 + nz1 * 5 + Math.abs(x) * 1.5) + nz2 * .9) * lerp(.35, .85, sstep(.05, .35, Math.abs(x)));   // 頸圈
      dark = lerp(lerp(lerp(lerp(body, nb, sstep(cz + .3, cz + .55, z)), leg, clamp(wl * 1.3, 0, 1)), tail, sstep(.4, .7, wt)), hd, headness);
      dark *= 1 - light * .8;
      if (pt === 2) dark = .5 + .35 * Math.abs(M.lid[i*3]);
    } else if (C.pat === 'rosette') {
      const cell = .34; let best = 9, sec = 9, rnd = 0;
      const X = x / cell * 1.0 + nz1 * .8, Y = y / cell + nz2 * .3, Z = z / cell / 1.35 + nz1 * .6, fx = Math.floor(X), fy = Math.floor(Y), fz = Math.floor(Z);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const h = noise3((fx+a)*17.3, (fy+b)*11.7, (fz+c)*7.1), h2 = noise3((fx+a)*5.3+9, (fy+b)*3.7, (fz+c)*13.1); const d = Math.hypot(fx + a + h - X, fy + b + h2 - Y, fz + c + (h * 7 % 1) - Z); if (d < best) { sec = best; best = d; rnd = h2; } else if (d < sec) sec = d; }
      const ring = sstep(.52, .44, best) * sstep(.2, .32, best + (nB - .5) * .5), gap = sstep(.3, .45, noise3(x * 8 + 3, y * 8, z * 8));
      let body = Math.max(ring * gap, sstep(.09, .04, Math.abs(x)) * sstep(.6, .9, ny) * .9) * sstep(belly - .2, belly + .1, y);
      const spots = sstep(.4, .3, best);
      const leg = Math.max(spots * .9, sstep(.3, .7, Math.sin(y * 16 + nz1 * 4)) * sstep(1.2, .7, y));
      const tail = Math.max(sstep(.1, .5, Math.sin(z * 9.5 + nz2)), sstep(J.t7[2] + .25, J.t7[2], z));
      let hd = 0; if (lz > -.35) { hd = sstep(.12, .2, ly) * Math.max(sstep(.022, .008, Math.abs(ax - .04 - nz2 * .03)), sstep(.025, .01, Math.abs(ax - .125 - nz2 * .04)), sstep(.028, .012, Math.abs(ax - .21 - nz2 * .04))) * sstep(.3, .42, nB + .1); const ck = sstep(.27, .33, ax) * sstep(.42, .3, lz); hd = Math.max(hd, ck * sstep(.026, .01, Math.abs(ly + .02 + (ax - .3) * .5)), ck * sstep(.03, .012, Math.abs(ly + .15 + (ax - .3) * .3))); }
      dark = lerp(lerp(lerp(body, leg, clamp(wl * 1.3, 0, 1)), tail, sstep(.4, .7, wt)), hd, headness) * (1 - light * .6);
      if (pt === 2) dark = .8;
    } else if (C.pat === 'point') {
      const mask = sstep(.62, .2, Math.hypot(lx * 1.05, (ly + .05) * .95, (lz - mz) * .85) + nz1 * .12);
      dark = Math.max(headness * mask * .97, sstep(.25, .75, wl) * lerp(.45, .95, sstep(1.1, .35, y)), sstep(.35, .8, wt) * .97, (1 - headness) * sstep(.3, .9, ny) * .13 + .02);
      if (pt === 2) dark = .97; if (pt === 3) dark = .6; light *= 1 - dark;
    } else if (C.pat === 'tip') { dark = sstep(.2, .95, ny) * .35 * (1 - headness * .5); if (pt === 2) dark = .4; dark = Math.max(dark, sstep(J.t6[2], J.t7[2], z) * .8 * wt); }
    else { dark = sstep(.3, .75, nA) * .5; light *= .6; }
    if (C.alt) { const f = C.fine ? 3.1 : 1.7; const v = fbm3(x * f + sd * 1.3, y * f + 3, z * f * .8 + sd) + (C.fine ? nz2 * .5 : nz2 * .12) + (headness ? (lx > 0 ? .11 : -.11) : 0); alt = sstep(C.alt - .025, C.alt + .025, v); if (pt === 2) alt = x > 0 ? 1 : 0; }
    if (C.w) {
      let sc;                                                              // 愈細愈早變白
      if (headness > .5 || pt) { sc = Math.min(.36 + sstep(.0, .22, Math.hypot(lx * 1.05, ly + .24, (lz - mz) * .6) - .1) * .5, .30 + ax * 2.6 + Math.max(0, ly + .05) * .42 + (lz < .1 ? .25 : 0)); if (pt >= 2) sc = .95; if (ly < -.22) sc = Math.min(sc, .3); }
      else {
        const hgt = clamp((y - belly) / (back - belly), 0, 1.2);
        sc = .3 + hgt * .62 + Math.abs(x) * .05 - sstep(.3, .9, nz) * .24 * sstep(cz - .2, cz + .3, z);
        sc = lerp(sc, .12 + sstep(.2, 1.3, y) * .42, clamp(wl * 1.5, 0, 1)); sc = lerp(sc, .88, sstep(.3, .7, wt)); if (wt > .5 && z < J.t7[2] + .1) sc = .5;
      }
      white = sstep(-.018, .018, C.w - sc + nz1 * .22 + nz2 * .05);
    }
    if (pt === 3) { dark = C.pat === 'point' ? .35 : 0; light = C.pat === 'point' ? .3 : .9; }
    out[i*4] = clamp(dark, 0, 1); out[i*4+1] = white; out[i*4+2] = alt; out[i*4+3] = clamp(light, 0, 1);
  }
  return out;
};
})();
