/* Voices. Every line has up to three versions: [English, written Chinese, spoken Cantonese]. English is recorded in advance, one voice per character. Chinese uses the voices of this device. */
const tr = l => Array.isArray(l) ? l[save.lang === 'en' ? 0 : 1] : l;
const Voice = (() => {
  const syn = window.speechSynthesis, keepU = new Set(), rec = {}, buf = {}; let list = [], id = 0, src = null, shoutS = null, t0 = 0, dur = 0, char = -1, len = 1, idx = null;
  const load0 = () => { list = syn ? syn.getVoices() : []; }; load0(); syn?.addEventListener?.('voiceschanged', load0);
  const ready = fetch('vo/index.json').then(r => r.json()).then(j => { idx = j; for (const p in j) for (const [k, a, d] of j[p]) rec[k] ||= [p, a, d]; }).catch(() => { });
  const WANT = { en: /^en[-_]?(US|GB|AU)?/i, yue: /^(zh|yue)[-_](Hant[-_])?HK|^yue/i, cmn: /^(zh|cmn)[-_](Hant[-_])?TW/i }, NICE = /善怡|sin-?ji|美佳|mei-?jia|samantha|google us/i, ODD = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph)/i;
  const score = v => (/premium|enhanced|siri|natural|優質|增強|高音質/i.test(v.name) ? 3 : 0) + (NICE.test(v.name) || /google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) - (ODD.test(v.name) ? 9 : 0);
  const find = l => { const f = r => list.filter(v => r.test(v.lang)).sort((a, b) => score(b) - score(a))[0]; return f(WANT[l]) || (l === 'cmn' ? f(/^(zh|cmn)/i) : null); };
  const duck = on => { if (musicBus) musicBus.gain.setTargetAtTime(on ? .13 : .42, ac.currentTime, on ? .06 : .35); };
  const PITCH = { speck: 1.5, clean: .6, sun: .7, jupiter: .4, moon: 1, baby: 2, pluto: 1.4, hole: .3, granny: 1.2, alien: 1.7 };
  const api = {
    on: false, find,
    hush() { id++; try { src && src.stop(); } catch { } try { shoutS && shoutS.stop(); } catch { } src = shoutS = null; keepU.clear(); try { syn?.cancel(); } catch { } if (this.on) duck(false); this.on = false; },
    async load(p) { await ready; if (!ac || buf[p] || !idx || !idx[p]) return; buf[p] = 1; try { const b = await (await fetch('vo/' + p + '.mp3')).arrayBuffer(); buf[p] = await ac.decodeAudioData(b); } catch { buf[p] = null; } },
    /* a coach shouts one short order without stopping anyone who is speaking */
    shout(l) { if (this.on || save.mute || !ac) return; const k = l[0], now = performance.now(); if (now - (shoutT[k] || 0) < 2600) return; shoutT[k] = now; if (save.lang === 'en') { const r = rec['coach|' + k], b = r && buf[r[0]]; if (!b || b === 1) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(voiceBus); s.start(0, r[1], r[2]); shoutS = s; } else if (l[2]) { const v = syn && find(save.lang); if (!v) return; try { const u = new SpeechSynthesisUtterance(save.lang === 'yue' ? l[2] : l[1]); u.voice = v; u.lang = v.lang; u.rate = 1.25; u.pitch = 1.15; syn.speak(u); } catch { } } },
    unlock() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch { } },
    /* how far the line has been read, 0 to 1 */
    prog() { if (!this.on) return 1; if (src) return clamp((ac.currentTime - t0) / dur); return char >= 0 ? clamp((char + 1) / len) : clamp((performance.now() / 1000 - t0) / dur); },
    /* reads one line aloud and returns about how many seconds it takes */
    say(line, who = 'nar') {
      const L = save.lang, t = Array.isArray(line) ? (L === 'en' ? line[0] : L === 'yue' ? line[2] || line[1] : line[1]) : String(line), est = L === 'en' ? .7 + t.length * .068 : .8 + t.length * .21; this.hush(); if (!t || save.mute) return est; const my = id;
      const r = L === 'en' && rec[who + '|' + t], b = r && buf[r[0]]; if (r && b && b !== 1 && ac) { src = ac.createBufferSource(); src.buffer = b; src.connect(voiceBus); dur = r[2]; t0 = ac.currentTime; src.start(0, r[1], r[2]); this.on = true; duck(true); src.onended = () => { if (my === id) { src = null; this.on = false; duck(false); } }; return dur; }
      const v = syn && find(L); if (!v) return est; this.on = true; duck(true); dur = est; len = t.length; char = -1; t0 = performance.now() / 1000;
      setTimeout(() => { if (my !== id) return; const u = new SpeechSynthesisUtterance(t); keepU.add(u); u.voice = v; u.lang = v.lang; u.rate = L === 'en' ? .92 : 1.03; u.pitch = PITCH[who] || 1.05; u.onboundary = e => { if (my === id && e.charIndex >= 0) char = e.charIndex; }; u.onend = u.onerror = () => { keepU.delete(u); if (my === id) { this.on = false; duck(false); } }; syn.speak(u); t0 = performance.now() / 1000; setTimeout(() => { if (my === id && this.on && !syn.speaking) { this.on = false; duck(false); } }, est * 2200 + 3000); }, 40); return est;
    }
  }; return api;
})();
