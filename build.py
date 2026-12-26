"""Rebuilds the home pages and update pages from works.json.  Run: python3 build.py"""
import json, os
from datetime import date
from html import escape as e
os.chdir(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open('works.json', encoding='utf8'))
UI = {
 'en': dict(lang='en', font='"Avenir Next",Avenir,"Segoe UI","Noto Sans",system-ui,sans-serif', desc='Small things made with AI: clocks, games and a cat, all in your browser.',
  intro='Small things made with AI.', upd='Updates', home='Home', other='中文', olang='zh-Hant', made='Made', updated='updated',
  foot='No sign-in, no ads and no added trackers. Settings and progress stay in your own browser. Some pages load a typeface or face detection from Google or jsDelivr.'),
 'zh': dict(lang='zh-Hant', font='"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif', desc='用 AI 做的小作品：時鐘、遊戲和一隻貓，打開瀏覽器就能玩。',
  intro='用 AI 做的小作品。', upd='更新紀錄', home='首頁', other='English', olang='en', made='製作', updated='更新',
  foot='不用登入，沒有廣告，也沒有加入追蹤程式。設定和進度只會儲存在你自己的瀏覽器。部分頁面會從 Google 或 jsDelivr 載入字型或臉部偵測程式。')}
CSS = '''*{box-sizing:border-box;min-width:0}
html{color-scheme:dark}
body{margin:0;background:#2a1230;color:#fff;font:17px/1.55 FONT}
header{padding:26px max(4vw,18px) 18px}
h1{margin:0;font-size:clamp(32px,5vw,48px);line-height:1.1;font-weight:900}
header p{margin:6px 0 0}
nav{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:8px;font-weight:700}
nav a{padding:9px 0}nav .lang{margin-left:auto}
a{color:inherit}
a:focus-visible{outline:3px solid #fff;outline-offset:3px}
.sec>h2{margin:0;padding:22px max(4vw,18px) 14px;font-size:24px;line-height:1.2;font-weight:900}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.w{position:relative;display:flex;align-items:flex-end;min-height:max(410px,44vh);padding:120px max(4vw,18px) 26px;text-decoration:none;overflow:hidden;isolation:isolate;background:var(--s)}
.w img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;z-index:-2;transition:transform .6s}
.w::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(transparent 20%,var(--s) 60%)}
.w:hover img{transform:scale(1.03)}
.w:focus-visible{outline:4px solid #fff;outline-offset:-8px}
.w h3{margin:0 0 4px;font-size:clamp(25px,3vw,34px);line-height:1.15;font-weight:900}
.w p{margin:0;max-width:30em}
.w small{display:block;margin-top:8px;font-size:14px}
.go{display:inline-block;margin-top:14px;padding:9px 20px;border-radius:99px;background:#fff;color:#2a1230;font-weight:700}
.rain{--s:#2b1a33}.soap{--s:#1d3157}.snow{--s:#0a1a33}.cat{--s:#4b2f22}.micron{--s:#ffc3a8;color:#430d20}
.micron .go{background:#430d20;color:#fff}.micron:focus-visible{outline-color:#430d20}
.w:last-child:nth-child(odd){grid-column:1/-1}
@media(min-width:960px){.w:last-child:nth-child(odd) img{left:30%;width:70%;object-position:50% 45%}.w:last-child:nth-child(odd)::before{background:linear-gradient(90deg,var(--s) 31%,transparent 58%)}.w:last-child:nth-child(odd) p,.w:last-child:nth-child(odd) small{max-width:24em}}
@media(max-width:959px){.w:last-child:nth-child(odd){min-height:560px}.w:last-child:nth-child(odd) img{height:62%;object-position:50% 40%}.w:last-child:nth-child(odd)::before{background:linear-gradient(transparent 38%,var(--s) 61%)}}
@media(max-width:640px){.grid{grid-template-columns:minmax(0,1fr)}.w{min-height:440px}}
.log{padding:8px max(4vw,18px) 30px;max-width:900px}
.log h2{margin:26px 0 4px;font-size:24px;line-height:1.2}
.log dl{margin:0;display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:4px 18px}
.log dt{font-weight:700}.log dd{margin:0}
footer{padding:26px max(4vw,18px) 40px;font-size:15px}
footer p{margin:0;max-width:44em}
@media(prefers-reduced-motion:reduce){.w img{transition:none}}'''
def day(iso, L):
    d = date.fromisoformat(iso)
    return f'{d.day} {d:%b %Y}' if L == 'en' else f'{d.year} 年 {d.month} 月 {d.day} 日'
def shell(L, title, body):
    u = UI[L]
    return f'''<!DOCTYPE html>
<html lang="{u['lang']}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{u['desc']}">
<meta name="referrer" content="no-referrer">
<style>
{CSS.replace('FONT', u['font'])}
</style>
</head>
<body>
{body}<footer><p>{u['foot']}</p></footer>
</body>
</html>
'''
for L in UI:
    u = UI[L]; up = '' if L == 'en' else '../'; alt = 'zh/' if L == 'en' else '../'
    cats = [c for c in D['categories'] if any(w['category'] == c['id'] for w in D['works'])]
    def tile(w):
        t, v = w[L], w['versions']; pg = 'zh.html' if L == 'zh' and w['chinese_page'] else 'index.html'
        colon = ' ' if L == 'en' else '：'
        when = f"v{v[0]['v']} · {u['made']}{colon}{day(v[-1]['date'], L)}" + (f" · {u['updated']}{colon}{day(v[0]['date'], L)}" if len(v) > 1 else '')
        return f'''<a class="w {w['skin']}" href="{up}{w['id']}/{pg}"><img src="{up}assets/{w['id']}.jpg" alt=""><div>
<h3>{e(t['title'])}</h3><p>{e(t['text'])}</p>
<small>{e(t['note'])}</small><small>{when}</small><span class="go">{e(t['button'])}</span></div></a>
'''
    b = f'<header><h1>Moyu Works</h1><p>{u["intro"]}</p><nav>' + ''.join(f'<a href="#{c["id"]}">{c[L]}</a>' for c in cats) + f'<a href="updates.html">{u["upd"]}</a><a class="lang" href="{alt}index.html" lang="{u["olang"]}">{u["other"]}</a></nav></header>\n<main>\n'
    for c in cats:
        b += f'<section class="sec" id="{c["id"]}"><h2>{c[L]}</h2><div class="grid">\n' + ''.join(tile(w) for w in D['works'] if w['category'] == c['id']) + '</div></section>\n'
    os.makedirs('zh', exist_ok=True); out = '' if L == 'en' else 'zh/'
    open(out + 'index.html', 'w', encoding='utf8').write(shell(L, 'Moyu Works', b + '</main>\n'))
    b = f'<header><h1>{u["upd"]}</h1><nav><a href="index.html">{u["home"]}</a><a class="lang" href="{alt}updates.html" lang="{u["olang"]}">{u["other"]}</a></nav></header>\n<main class="log">\n'
    for w in sorted(D['works'], key=lambda w: w['versions'][0]['date'], reverse=True):
        b += f'<h2>{e(w[L]["title"])}</h2>\n<dl>' + ''.join(f'<dt>v{v["v"]}</dt><dd>{day(v["date"], L)}</dd><dd>{e(v[L])}</dd>' for v in w['versions']) + '</dl>\n'
    open(out + 'updates.html', 'w', encoding='utf8').write(shell(L, f'{u["upd"]} – Moyu Works', b + '</main>\n'))
