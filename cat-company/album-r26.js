// 相簿：影完自動放入遊戲內相簿（只存喺呢部機嘅瀏覽器），亦可以逐張儲存到手機
(() => {
const N = window.Neko, $ = i => document.getElementById(i), pad = n => String(n).padStart(2, '0');
let dbp = null; const open = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('neko-album', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }).catch(e => { dbp = null; throw e; }));
const tx = async (m, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('p', m), q = f(t.objectStore('p')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const DB = { put: o => tx('readwrite', s => s.put(o)), del: id => tx('readwrite', s => s.delete(id)), all: () => tx('readonly', s => s.getAll()) };
N.album = ({ tip, name, dl, onShot }) => {
  let cur = null, urls = [], seq = 0, arm = 0; const pic = $('pic'), date = t => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  const btns = () => { $('picS').disabled = !(cur && cur.blob); $('picD').hidden = !(cur && cur.saved); $('picD').textContent = '刪除'; arm = 0; };
  const list = async () => { const g = $('albG'), m = ++seq; let L; try { L = (await DB.all()).sort((a, b) => b.t - a.t); } catch (e) { if (m === seq) { g.replaceChildren(); $('albN').textContent = '呢個瀏覽器唔俾遊戲儲存相片，可以逐張儲存到手機'; } return; } if (m !== seq) return; urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    $('albN').textContent = L.length ? '相簿只存喺呢部機嘅瀏覽器，清除瀏覽資料就會冇晒。鍾意嘅記得儲存到手機' : '未有相。撳右上角個相機影第一張啦';
    g.replaceChildren(...L.map(o => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'), blob = new Blob([o.buf], { type: 'image/jpeg' }), u = URL.createObjectURL(blob); urls.push(u); i.src = u; i.alt = ''; i.loading = 'lazy'; s.textContent = date(o.t); b.setAttribute('aria-label', `${o.name} ${date(o.t)}`); b.append(i, s); b.onclick = () => { cur = { id: o.id, t: o.t, name: o.name, blob, saved: true }; $('picI').src = u; $('picM').textContent = ''; pic.classList.add('view'); btns(); pic.hidden = false; }; return b; })); };
  const A = {
    // 影完一張：canvas 已經畫好
    shot(c) { const o = cur = { id: Date.now() + '-' + (Math.random() * 1e6 | 0), t: Date.now(), name: name(), blob: null, saved: false }; pic.classList.remove('view'); $('picM').textContent = '放緊入相簿……'; btns(); pic.hidden = false; c.toBlob(async b => { if (!b) { if (cur === o) $('picM').textContent = '儲存唔到，再影一次試下'; return; } o.blob = b; if (cur === o) btns(); try { await DB.put({ id: o.id, t: o.t, name: o.name, buf: await b.arrayBuffer() }); o.saved = true; if (cur === o) { $('picM').textContent = '已經放入相簿'; btns(); } if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); if (!$('dAlb').hidden) list(); } catch (e) { if (cur === o) $('picM').textContent = '放唔到入相簿，請儲存到手機'; } onShot && onShot(); }, 'image/jpeg', .92); },
    async save() { const o = cur; if (!o || !o.blob) return; const d = new Date(o.t), fn = `${(o.name || 'cat').replace(/[^\p{L}\p{N} _-]/gu, '') || 'cat'}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`; const k = dl();
      if (k) { try { await k.save({ filename: fn, data: o.blob }); tip('儲存咗'); } catch (e) { } return; }
      const f = typeof File === 'function' ? new File([o.blob], fn, { type: 'image/jpeg' }) : null; let can = false; try { can = !!f && matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { }
      if (can) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'), u = URL.createObjectURL(o.blob); a.href = u; a.download = fn; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); tip('下載咗，喺「下載」資料夾搵到'); },
    async del() { if (!cur || !cur.saved) return; if (!arm) { arm = 1; $('picD').textContent = '再撳一次刪除'; return; } try { await DB.del(cur.id); pic.hidden = true; tip('刪除咗'); list(); } catch (e) { tip('刪除唔到'); } },
    open() { pic.hidden = true; $('dLog').hidden = true; $('dAlb').hidden = false; list(); }, close() { $('dAlb').hidden = true; }, list, DB };
  if (!matchMedia('(pointer:coarse)').matches) $('picS').textContent = '儲存相片'; $('picX').onclick = () => pic.hidden = true; $('picS').onclick = A.save; $('picD').onclick = A.del; $('picG').onclick = A.open; $('bAlb').onclick = A.open; $('xAlb').onclick = A.close; return A;
};
})();
