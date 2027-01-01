/* 教練編課：按年齡、目的、時間、難度、身體狀況和過往表現決定動作、重量、次數、組數和休息 */
const AGES = [['k', '8–12 歲'], ['a', '13–59 歲'], ['m', '60–69 歲'], ['s', '70 歲或以上']], LVL = ['輕鬆', '適中', '挑戰'], MINS = [5, 10, 15, 20, 30];
const GOALS = [['func', '健骨防跌'], ['str', '增強力量'], ['tone', '結實線條'], ['burn', '消脂耐力'], ['back', '改善寒背']], PAIN = [['knee', '膝蓋'], ['waist', '腰部'], ['sho', '肩膀'], ['bal', '容易失平衡']];
const LOADS = { big: ['0', '1x2', '2x2', '5x1', '5x2'], small: ['0', '1x2', '2x2', '5x2'], none: ['0'] }, FREE = ['sts', 'calf', 'wall', 'cross', 'balance', 'march'];
const ladder = id => ['wall', 'cross', 'balance'].includes(id) ? LOADS.none : id === 'calf' ? LOADS.none : MV[id].big ? LOADS.big : LOADS.small;
/* 起步重量（在梯級的位置）：[兒童, 輕鬆, 適中, 挑戰] */
const START = { squat: [0, 2, 3, 4], sts: [0, 0, 2, 3], rdl: [1, 2, 3, 4], lunge: [0, 0, 1, 2], carry: [1, 2, 4, 4], curl: [1, 1, 2, 3], press: [1, 1, 2, 2], row: [1, 2, 3, 3], lateral: [0, 1, 1, 2] };
const PAIRS = {
  func: [['sts', 'row'], ['balance', 'press'], ['calf', 'curl'], ['carry', 'wall']], str: [['squat', 'press'], ['rdl', 'row'], ['lunge', 'curl'], ['carry', 'wall']],
  tone: [['squat', 'row'], ['press', 'rdl'], ['curl', 'lunge'], ['lateral', 'wall']], burn: [['squat', 'press'], ['cross', 'row'], ['lunge', 'curl'], ['rdl', 'carry']], back: [['row', 'rdl'], ['wall', 'lateral'], ['cross', 'press'], ['carry', 'sts']]
};
const KG = l => l === '0' ? [0, 0] : l.split('x').map(Number), CN = '零一二三四五六七八九十'.split(''), num = n => n <= 10 ? CN[n] : n < 20 ? '十' + CN[n - 10] : CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
const loadTxt = l => { const [k, n] = KG(l); return !k ? '徒手' : n === 1 ? k + ' 公斤 × 1 個' : k + ' 公斤 × 2 個'; };
/* 自重：大動作每下當作舉起 10 公斤，小動作 3 公斤 */
const repKg = (id, l) => { const [k, n] = KG(l); return k * n + (MV[id].big ? 10 : k ? 0 : 3); };
const LIM = { k: 2, a: 5, m: 5, s: 5 };
function swap(id, u, used) {
  const old = u.age === 's', kid = u.age === 'k', P = u.pain; let r = id;
  if (u.seat) return { squat: 'curl', sts: 'curl', rdl: 'row', lunge: 'press', calf: 'lateral', balance: 'march', carry: 'march', wall: 'press', cross: 'march' }[id] || id;
  if (r === 'squat' && (old || u.age === 'm' && u.lvl === 0 || P.includes('knee'))) r = 'sts';
  if (r === 'lunge' && (old || P.includes('knee') || P.includes('bal') || u.age === 'm' && u.lvl < 2)) r = 'calf';
  if (r === 'rdl' && (P.includes('waist') || kid)) r = 'sts';
  if (r === 'row' && P.includes('waist')) r = 'wall';
  if ((r === 'press' || r === 'lateral') && P.includes('sho')) r = 'curl';
  if (r === 'cross' && (P.includes('bal') || old)) r = 'march';
  if (r === 'carry' && P.includes('bal')) r = 'calf';
  return r;
}
const off = id => MV[id].kind === 'alt' ? 6 : 0, fin = (id, r) => MV[id].kind === 'alt' || MV[id].alt ? Math.round(r / 2) * 2 + off(id) : r;
function itemOf(u, id) {
  const old = u.age === 's', mid = u.age === 'm', kid = u.age === 'k', burn = u.goal === 'burn', st = u.mv || {};
    const lad = ladder(id).filter(l => KG(l)[0] <= LIM[u.age] && !(kid && u.lvl === 0 && KG(l)[0] > 1)), s0 = START[id] || [0, 0, 0, 0], s = st[id] || {}; let i = s.i ?? Math.max(0, (kid ? s0[0] : s0[1 + u.lvl]) - (old ? 1 : 0) - (mid && u.lvl > 1 ? 1 : 0)); i = clamp(i, 0, lad.length - 1);
    const reps = s.reps ?? (kid ? 10 : burn ? 12 : u.goal === 'str' ? 8 : 10), gap = u.hist.length ? (Date.now() - new Date(u.hist[u.hist.length - 1].d)) / 864e5 : 0; if (gap > 14) i = Math.max(0, i - 1); /* 停了兩星期以上，先減一級 */ return { id, load: lad[i], i, lad, reps: fin(id, reps), slow: s.slow || 0, seated: !!u.seat };
}
/* 自選動作：輪流做，每個動作做指定組數 */
function buildPick(u, L, sets, warm) {
  const old = u.age === 's', rs = old ? 60 : 45, steps = warm ? [{ type: 'timed', id: 'march', sec: 30, load: '0', seated: !!u.seat }, { type: 'timed', id: 'open', sec: 20, load: '0', seated: !!u.seat }] : [];
  for (let s = 0; s < sets; s++) for (const p of L) steps.push({ ...itemOf(u, p.id), ...p, type: MV[p.id].kind === 'hold' ? 'hold' : 'set', sec: 20, set: s + 1, sets, rest: L.length > 1 ? Math.round(rs * .65) : rs });
  steps[steps.length - 1].rest = 0; return { steps, mains: L, custom: 1 };
}
function build(u, n = 0, course = 0) {
  const old = u.age === 's', mid = u.age === 'm', kid = u.age === 'k', wk = course ? Math.floor(n / u.days) : 1, burn = u.goal === 'burn', rs = burn ? [15, 30] : old ? [35, 60] : mid ? [30, 50] : [20, 45], budget = u.min * 60, st = u.mv || {};
  const warm = u.min <= 5 ? [['march', 25]] : [['march', 40], ['open', 30]], cool = u.min <= 5 ? [['reach', 20]] : [['side', 30], ['reach', 20]];
  if (u.pain.includes('sho')) { if (warm[1]) warm.pop(); cool.forEach(c => c[0] = 'side'); cool.length = 1; }
  /* 課程模式：每課由不同的一對動作開始，四課內全身都練到 */
  let base = PAIRS[u.goal].slice(), k = course ? n % 2 * 2 : 0; base = [...base.slice(k), ...base.slice(0, k)]; const used = new Set(), prs = []; if (old && !u.seat) { base = [['sts', 'row'], ['balance', 'press'], ...base]; } /* 七十歲以上每課都有坐站和平衡 */
  for (const p of base) { const q = p.map(x => swap(x, u)).filter(x => !used.has(x) && used.add(x)); if (q.length) prs.push(q); }
  const all = prs.flat(), two = []; for (let i = 0; i < all.length; i += 2) two.push(all.slice(i, i + 2));
  const item = id => itemOf(u, id);
  const time = it => MV[it.id].kind === 'hold' ? 22 : it.reps * (MV[it.id].tempo + (it.slow ? 1.4 : 0)) * (old ? 1.15 : 1);
  /* 時間包括講解、倒數、問感覺和休息。先求每對動作兩組，再加新的一對，最後才加第三組 */
  const bw = [...warm, ...cool].reduce((a, w) => a + w[1] + 7, 0), pc = (p, n) => { let t = 0; for (let s = 0; s < n; s++) two[p].forEach((id, j) => { t += time(item(id)) + (s ? 7 : 18) + Math.max(17, j === two[p].length - 1 ? rs[1] : rs[0]); }); return t; }, tot = N => bw + N.reduce((a, n, p) => a + pc(p, n), 0);
  const N = [1], mxS = course && wk === 0 ? 3 : 4, fit = M => tot(M) <= budget + 25; for (let go = 1; go;) { go = 0; const tr = []; if (old && N.length < 2 && two.length > 1) tr.push([...N, 1]); const lo = N.findIndex(n => n < 2); if (lo >= 0) tr.push(N.map((n, i) => i === lo ? n + 1 : n)); if (N.length < two.length) tr.push([...N, 1]); const mn = Math.min(...N), t3 = mn < (N.length === two.length ? mxS : 3) ? N.indexOf(mn) : -1; if (t3 >= 0 && (N.length === two.length || N.length >= 3)) tr.push(N.map((n, i) => i === t3 ? n + 1 : n)); for (const M of tr) if (fit(M)) { N.length = 0; N.push(...M); go = 1; break; } }
  /* 剩下的時間平均加到熱身、收操和休息 */
  let sp = clamp(budget - tot(N) - 10, 0, 200); [...warm, ...cool].forEach(w => { const x = Math.min(sp, w[1] * .75); w[1] += Math.round(x / 5) * 5; sp -= x; }); const gaps = N.reduce((a, n, p) => a + n * two[p].length, 0), ex = clamp(Math.floor(sp / gaps), 0, 12), total = Math.round(tot(N) + warm.concat(cool).reduce((a, w) => a + w[1] + 7, 0) - bw + ex * gaps);
  const steps = warm.map(([id, sec]) => ({ type: 'timed', id, sec, part: '熱身', load: '0', seated: !!u.seat })), mains = [];
  N.forEach((ns, p) => { for (let s = 0; s < ns; s++) two[p].forEach((id, j) => { const it = item(id); it.sets = ns; if (!s) mains.push(it); steps.push({ type: MV[id].kind === 'hold' ? 'hold' : 'set', ...it, set: s + 1, sec: 20, rest: ex + (j === two[p].length - 1 ? rs[1] : rs[0]), part: '主課' }); }); });
  steps[steps.length - 1].rest = 0; cool.forEach(([id, sec]) => steps.push({ type: 'timed', id, sec, part: '收操', load: '0', seated: !!u.seat })); return { steps, mains, sec: total, rs };
}
/* 每組完結後按「太輕、剛好、太重」和實際次數調整下一組 */
function adapt(u, it, feel, done) {
  const cur = it.reps - off(it.id), s = u.mv[it.id] = { i: it.i, reps: cur, slow: it.slow }, next = it.lad[it.i + 1]; if (MV[it.id].kind === 'hold') return null; let msg = null; const mx = u.goal === 'str' ? 12 : 15, T_ = r => num(fin(it.id, r));
  if (feel > 0 && done >= it.reps) { if (cur < mx) { s.reps = Math.min(mx + 1, cur + 2); msg = [`下一次加到${T_(s.reps)}下`, `下次加到${T_(s.reps)}下`]; } else if (next && !it.slow && KG(next)[0] === 5 && KG(it.load)[0] === 2) { s.slow = 1; s.reps = 10; msg = ['下一次放慢來做，再練強一點才加重', '下次做慢啲，練強啲先再加重']; } else if (next) { s.i++; s.reps = 8; s.slow = 0; msg = ['你變強了，下一次加重', '你強咗喇，下次加重']; } }
  else if (feel < 0) { if (cur > 8) { s.reps = Math.max(6, cur - 3); msg = [`下一次減到${T_(s.reps)}下`, `下次減到${T_(s.reps)}下`]; } else if (it.i > 0) { s.i--; s.reps = 10; s.slow = 0; msg = ['下一次換輕一點', '下次轉輕啲']; } }
  return msg;
}
