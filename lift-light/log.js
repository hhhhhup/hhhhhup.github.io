/* 訓練紀錄、人體肌肉圖、自選動作 */
const MNAME = { quad: '大腿前側', glute: '臀部', ham: '大腿後側', calf: '小腿', delt: '肩膀', bi: '手臂前側', tri: '手臂後側', chest: '胸部', back: '背部', core: '腹部', side: '腰側' };
/* 同一動作、同一重量的組合併：{id, load, sets:[次數…], hold} */
const sumLog = () => { const o = []; for (const l of G.log) { let q = o.find(x => x.id === l.id && x.load === l.load); if (!q) o.push(q = { id: l.id, load: l.load, sets: [], hold: l.hold ? 1 : 0 }); q.sets.push(l.done); } return o; };
const logRows = L => L.length ? `<div class="lg">${L.map(l => `<div><b>${MV[l.id].n[0]}</b><span>${loadTxt(l.load)}，${l.sets.length} 組</span><em>${l.sets.join('、')}<small> ${l.hold ? '秒' : '下'}</small></em></div>`).join('')}</div>` : '<p>沒有完成任何一組。</p>';
/* 每組給主要肌肉 1 分，輔助的 0.6、0.4 分 */
const muscleOf = (L, o = {}) => { for (const l of L) if (MV[l.id]) MV[l.id].mus.forEach((k, i) => { o[k] = (o[k] || 0) + l.sets.length * [1, .6, .4][Math.min(i, 2)]; }); return o; };
/* 前後兩面人體圖：用教練的立體模型，練得越多顏色越深 */
function bodyMap(V, coach) {
  if (!G.ms) { G.ms = new Stage(document.createElement('canvas'), { keep: 1, gnd: '#d9a78f' }); G.ms.fl.visible = false; G.mh = []; G.ms.key.intensity = 1.6; G.ms.s.children.forEach(o => { if (o.isHemisphereLight) o.intensity = 1.25; }); } const S = G.ms; G.mh.forEach(h => h && (h.g.visible = false)); let H = G.mh[coach];
  if (!H) { H = G.mh[coach] = new Human(G.body[coach]); S.s.add(H.g); H.sk.forEach(([n, k]) => { k.material.color.set(n === 'hair' || n === 'mus' ? '#d8bd92' : ['shoe', 'sole', 'sock'].includes(n) ? '#e9d2a8' : '#fff0d2'); k.castShadow = false; }); } H.g.visible = true;
  const mx = Math.max(2, ...Object.values(V)), W = {}; for (const k in V) W[k] = clamp(V[k] / mx); H.glow(W); H.uG.value = 1; H.setLoad(0, 0);
  const w = 460, h = 860, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w * 2; cv.height = h; S.size(w, h, 1); S.dist = 3.75; S.cy = .87; S.wide = .52; S.prop(null);
  for (const i of [0, 1]) { S.yaw = S.tyaw = i ? Math.PI : 0; H.pose(P_({ u: [.42, -1, 0], f: [.34, -1, .1], ft: [[.14, .085, -.018], [-.14, .085, -.018]], lean: 0 }), 0); S.key.position.set(i ? -1.2 : 1.2, 3.4, i ? -3.4 : 3.4); S.render(); g.drawImage(S.cv, i * w, 0); }
  const E = Object.entries(V).sort((a, b) => b[1] - a[1]), lv = [['練得最多', E.filter(e => e[1] >= mx * .6)], ['也有練到', E.filter(e => e[1] < mx * .6)], ['沒有練到', Object.keys(MNAME).filter(k => !V[k]).map(k => [k])]];
  return `<div class="bm"><figure><img src="${cv.toDataURL('image/png')}" alt="人體前面和後面，練到的肌肉有顏色"><figcaption><span>前面</span><span>後面</span></figcaption></figure><div>${lv.map((l, i) => l[1].length ? `<h3 class="l${i}">${l[0]}</h3><p>${l[1].map(e => MNAME[e[0]]).join('、')}</p>` : '').join('')}</div></div>`;
}
const recap = u => `<section class="rec"><div class="in2"><div><h2>今天練到的肌肉</h2>${bodyMap(muscleOf(sumLog()), u.coach)}</div><div><h2>今天做了</h2>${logRows(sumLog())}</div></div></section>`;
function records() {
  const u = U(), H = u.hist.slice().reverse(), ago = d => Math.round((new Date(new Date().toLocaleDateString('sv')) - new Date(d)) / 864e5), V = {}; H.forEach(h => { if (ago(h.d) < 7 && h.log) muscleOf(h.log, V); }); show('rec');
  $('#rec').innerHTML = `<div class="in"><h2>${esc(u.name)}的訓練紀錄</h2>${H.length ? `<p class="lead">一共 ${H.length} 次，累積舉起 ${u.total.toLocaleString()} 公斤。</p>${Object.keys(V).length ? `<section class="wk7"><h3>最近七天練到的肌肉</h3>${bodyMap(V, u.coach)}</section>` : ''}${H.map(h => `<article><header><b>${h.d.replace(/-/g, '.')}${h.h ? ' ' + h.h : ''}</b><span>${h.min} 分鐘，${h.reps} 下，${h.kg.toLocaleString()} 公斤${h.nice == null ? '' : `，漂亮 ${h.nice}%`}</span></header>${h.log ? logRows(h.log) : '<p class="note">這是舊版本的紀錄，沒有記下每個動作。</p>'}</article>`).join('')}` : '<p class="lead">完成第一次訓練後，做過的動作、重量和次數會記在這裡。</p>'}</div><div class="bar"><button class="big" id="rB">返回</button></div>`; $('#rec').scrollTop = 0; $('#rB').onclick = home;
}
/* 自選動作：揀一個或多個，即時開始 */
function picker() {
  const u = U(), K = G.pk = G.pk || { on: [], sets: 2, warm: true, o: {} }, ids = Object.keys(MV).filter(k => !['march', 'open', 'reach', 'side'].includes(k) && (!u.seat || MV[k].seat)); K.o = {}; K.on = K.on.filter(k => ids.includes(k)); show('pick');
  for (const id of ids) { const q = itemOf(u, id); K.o[id] = { id, load: q.load, i: q.i, reps: q.reps, lad: q.lad }; }
  const draw = () => {
    const y = $('#pick').scrollTop, n = K.on.length;
    $('#pick').innerHTML = `<div class="in"><h2>今天想做什麼？</h2><p class="lead">選一個或多個動作，再按開始。</p><div class="pg">${ids.map(id => { const on = K.on.includes(id), it = K.o[id]; return `<div class="pc${on ? ' on' : ''}"><button class="pt" data-id="${id}" aria-pressed="${on}"><img src="${shot(id, u.coach, !!u.seat)}" alt=""><b>${MV[id].n[0]}</b><span>${MV[id].mus.map(k => MNAME[k]).join('、')}</span>${!u.seat && swap(id, u) !== id ? '<i>按你的設定不建議做</i>' : ''}</button>${on ? `<div class="ad">${MV[id].kind === 'hold' ? '<span>每組 20 秒</span>' : `<button data-r="-${id}" aria-label="減少次數">−</button><span>${it.reps} 下</span><button data-r="+${id}" aria-label="增加次數">＋</button>`}${it.lad.length > 1 ? `<button class="ldb" data-l="${id}" aria-label="轉換重量">${loadTxt(it.load)}</button>` : ''}</div>` : ''}</div>`; }).join('')}</div></div>
    <div class="bar pb"><button class="ghost" id="kB">返回</button><div class="chips" id="kS"></div><button class="ghost" id="kW">${K.warm ? '先熱身' : '不熱身'}</button><button class="ghost" id="kM"${n ? '' : ' disabled'}>看示範</button><button class="big" id="kG"${n ? '' : ' disabled'}>${n ? `開始 ${n} 個動作` : '先選動作'}</button></div>`; $('#pick').scrollTop = y;
    const each = (q, f) => document.querySelectorAll('#pick ' + q).forEach(b => b.onclick = () => { f(b); draw(); });
    each('.pt', b => { const id = b.dataset.id; K.on = K.on.includes(id) ? K.on.filter(x => x !== id) : [...K.on, id]; });
    each('[data-r]', b => { const id = b.dataset.r.slice(1), st = MV[id].kind === 'alt' || MV[id].alt ? 2 : 1; K.o[id].reps = clamp(K.o[id].reps + (b.dataset.r[0] === '+' ? st : -st), 4, 30); });
    each('[data-l]', b => { const o = K.o[b.dataset.l]; o.i = (o.lad.indexOf(o.load) + 1) % o.lad.length; o.load = o.lad[o.i]; }); each('#kW', () => { K.warm = !K.warm; });
    chips($('#kS'), [1, 2, 3, 4].map(x => [x, x + ' 組']), () => K.sets, v => { K.sets = v; }); $('#kB').onclick = home;
    const go = mode => () => { G.nextCustom = buildPick(u, K.on.map(id => ({ ...K.o[id] })), K.sets, K.warm); begin(mode); }; $('#kG').onclick = go('cam'); $('#kM').onclick = go('sim');
  }; draw(); $('#pick').scrollTop = 0;
}
