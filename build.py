"""Rebuilds the home, category and update pages from works.json.  Run: python3 build.py

The home page shows up to four works per category, newest first.  A work with a
"place" number in works.json stays at that position instead.  A category with
more gets its own page and a "See more" link.  The FEATURE work opens the page
with its own cover and introduction; its category may be null."""
import json, os
from datetime import date
from html import escape as e
os.chdir(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open('works.json', encoding='utf8'))
MAX = 4
FEATURE = 'cat-company'  # opens the home page: assets/<id>-cover.jpg, -cover-small.jpg for phones, and one picture per caption below
HERO = ['micron-body', 'meridian-voyage']  # works named at the top; the picture is assets/hero.jpg and opens the first
FONTS = 'https://fonts.googleapis.com/css2?family='
INTRO = {
 'en': dict(alt='An orange tabby sits on a rug by the window, looking at you, while a grey kitten watches a soap bubble float past',
  text='A cat that lives in your browser. It looks at you, follows your hand, and leans in when you stroke it. It also has a mind of its own: call it and it may come, or it may not. For anyone who would love a cat but cannot keep one. On-screen text is in Chinese.',
  parts=[('choose', 'Choose your cat', 'Thirteen breeds, twenty coats and eight personalities. Kitten or adult, and the name is up to you.'),
   ('play', 'Play, if it wants to', 'Throw a ball, blow bubbles, bring out the wand. Some days it leaps for the catch. Some days it just watches.'),
   ('rest', 'It has its own day', 'It sleeps for most of the day and is liveliest at dawn and dusk. Adopt a second cat, and two strangers slowly become friends.')]),
 'zh': dict(alt='一隻橘色虎斑貓坐在窗邊的地毯上看着你，旁邊的灰色小貓抬頭看着飄過的泡泡',
  text='一隻住在瀏覽器裏的貓。牠會看着你，跟着你的手轉頭，摸到舒服時會靠過來。牠也有自己的主意：叫牠，牠可能會來，也可能不理你。送給想養貓，但暫時養不了的人。',
  parts=[('choose', '選一隻貓', '十三個品種、二十種毛色、八種性格。小貓或成貓都可以，名字由你來改。'),
   ('play', '陪牠玩，看牠肯不肯', '扔球、吹泡泡、揮逗貓棒。有時牠會跳起來接，有時只看你一眼。'),
   ('rest', '牠有自己的一天', '大半天都在睡，清晨和黃昏最精神。多養一隻，兩隻貓會由陌生慢慢混熟。')])}
UI = {
 'en': dict(lang='en', href=FONTS + 'Figtree:wght@400&family=Source+Serif+4:opsz,wght@8..60,400&display=swap', serif='"Source Serif 4",Georgia,serif', sans='Figtree,"Helvetica Neue",Arial,sans-serif',
  desc='Clocks, games and other small things that run in your browser.', hero='Clocks, games and other small things.', sub='Stand in front of the camera.<br>You move, they move.', upd='Updates', other='中文', home='Home', visit='Go and see the cat', olang='zh-Hant', more='See more', alt='A child leaps in a star jump, and two game characters on the screen copy the move',
  note='No sign-in, no ads and no added trackers. Settings and progress stay in your own browser. Pages load typefaces from Google, and Snowball Duel, Camera Arcade and Meridian Voyage load camera detection from Google and jsDelivr. The camera picture stays on your device. If you choose to answer by voice in Meridian Voyage, your browser usually sends the sound to Google or Apple.'),
 'zh': dict(lang='zh-Hant', href=FONTS + 'Noto+Sans+TC:wght@400&family=Noto+Serif+TC:wght@400&family=Source+Serif+4:opsz,wght@8..60,400&display=swap', serif='"Source Serif 4","Noto Serif TC","Songti TC",serif', sans='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  desc='時鐘、遊戲和其他小玩意，打開瀏覽器就能玩。', hero='時鐘、遊戲，<br>和其他小玩意。', sub='站到鏡頭前，<br>你動，他們就跟着動。', upd='更新紀錄', other='English', home='主頁', visit='去看貓', olang='en', more='查看更多', alt='小朋友張開手腳跳起，螢幕裏兩個遊戲角色跟着做同一個動作',
  note='不用登入，沒有廣告，也沒有加入追蹤程式。設定和進度只會儲存在你自己的瀏覽器。頁面會從 Google 載入字型，雪球對決、鏡頭遊戲機和經緯號會從 Google 和 jsDelivr 載入鏡頭偵測程式，鏡頭畫面不會離開你的裝置。如果在經緯號選擇用說話回答，瀏覽器通常會把聲音傳送到 Google 或 Apple。')}
CSS = '''*{box-sizing:border-box;min-width:0}
html{color-scheme:light;-webkit-text-size-adjust:100%}
body{margin:0;background:#fbfbfc;color:#23262d;font:400 16px/1.6 SANS;-webkit-font-smoothing:antialiased}
.wrap{max-width:1040px;margin:0 auto;padding-left:32px;padding-right:32px}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:2px solid #2f6db5;outline-offset:4px;border-radius:4px}
h1,h2,h3{font-family:SERIF;font-weight:400;margin:0}
p{margin:0}
img{display:block;width:100%;object-fit:cover}
.top{display:flex;align-items:center;justify-content:space-between;gap:24px;padding-top:26px;padding-bottom:26px}
.brand{display:block;padding:0 14px 0 2px}.brand img{width:auto;height:66px}
nav{display:flex;gap:34px;color:#5c626d}
nav a{padding:10px 0}nav a:hover,.more:hover{color:#2f6db5}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.62fr);align-items:center;gap:40px;padding-top:12px}
.hero h1{font-size:42px;line-height:1.22;letter-spacing:-.01em}
.hero p{margin-top:24px;font-size:19px;line-height:1.5;color:#626873}
.hero .go{display:flex;flex-direction:column;align-items:flex-start;font-size:16px;margin-top:18px;color:#2f6db5}.go a{padding:6px 0}.go a:hover{text-decoration:underline;text-underline-offset:4px}
.hero img{aspect-ratio:5/3;border-radius:14px}
section{padding-top:72px}
.feat{padding-top:4px}
.feat img{height:auto}
.feat .cover{display:block}.feat .cover img{aspect-ratio:21/9;border-radius:14px}
.about{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.62fr);gap:16px 40px;padding-top:32px}
.about h2{font-size:42px;line-height:1.22;letter-spacing:-.01em}
.about .ver{margin-top:8px;font-size:14px;color:#6b717c}
.about .txt{font-size:19px;line-height:1.65;color:#4d535e}
.about .go{margin-top:14px;color:#2f6db5}.about .go a{display:inline-block;padding:6px 0}.about .go a:hover{text-decoration:underline;text-underline-offset:4px}
.parts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;padding-top:40px}
.parts img{aspect-ratio:3/2;border-radius:12px}
.parts h3{margin-top:16px;font-size:21px}.parts p{margin-top:4px;color:#5c626d}
.feat+.hero{padding-top:88px}
.head{display:flex;align-items:baseline;justify-content:space-between;gap:20px;margin-bottom:20px}
.head h2{font-size:33px;line-height:1.25}
.more{color:#2f6db5;padding:8px 0}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px}
.card{display:flex;flex-direction:column;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(28,34,48,.05),0 8px 26px rgba(28,34,48,.06);transition:box-shadow .3s}
.card:hover{box-shadow:0 1px 2px rgba(28,34,48,.06),0 12px 34px rgba(28,34,48,.12)}
.card img{aspect-ratio:16/9}
.card div{padding:20px 20px 22px}
h3{font-size:23px;line-height:1.35}
.card p,.solo p{margin-top:4px;color:#5c626d}
.card .ver,.solo .ver{margin-top:12px;font-size:14px;color:#6b717c}
.solo{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(0,1fr);align-items:center;gap:40px}
.solo img{aspect-ratio:16/9;border-radius:14px}
.solo h3{font-size:29px}.solo p{margin-top:10px}.solo .ver{margin-top:20px}
.log{max-width:720px;padding-top:28px}
.log h1{font-size:40px;line-height:1.2}
.log h2{font-size:23px;margin:40px 0 8px}
.log dl{margin:0;display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:6px 22px;color:#5c626d}
.log dt{color:#23262d}.log dd{margin:0}
.log .note{margin-top:64px;font-size:14px;color:#626873}
footer{height:112px}
@media(max-width:820px){.wrap{padding-left:24px;padding-right:24px}.hero{gap:28px}.hero h1{font-size:36px}.hero p{font-size:17px;margin-top:16px}nav{gap:22px}.solo{gap:28px}.grid{gap:22px}.about{gap:14px 28px}.about h2{font-size:36px}.about .txt{font-size:17px}.parts{gap:20px}}
@media(max-width:640px){
.wrap{padding-left:20px;padding-right:20px}
.top{flex-wrap:wrap;gap:4px 20px;padding-top:18px;padding-bottom:18px}
.brand img{height:54px}
nav{order:3;width:100%;justify-content:space-between;gap:0 14px;font-size:15px}
.lang-top{display:block!important}.lang-nav{display:none}
.hero{grid-template-columns:minmax(0,1fr);gap:26px;padding-top:20px}
.feat .cover img{aspect-ratio:4/3;border-radius:12px}
.about{grid-template-columns:minmax(0,1fr);padding-top:20px}.about h2{font-size:34px}
.parts{grid-template-columns:minmax(0,1fr);gap:28px;padding-top:28px}.parts h3{margin-top:12px}
.feat+.hero{padding-top:64px}
.hero h1{font-size:34px;line-height:1.28}
.hero p{margin-top:12px}
.hero img{border-radius:12px}.hero .go{margin-top:8px}
section{padding-top:56px}
.head{margin-bottom:14px}.head h2{font-size:27px}
.grid{grid-template-columns:minmax(0,1fr);gap:20px}
.card,.solo img{border-radius:12px}
.card div{padding:16px 18px 18px}
h3,.solo h3{font-size:21px}
.card .ver,.solo .ver{margin-top:8px}
.solo{grid-template-columns:minmax(0,1fr);gap:18px}.solo p{margin-top:4px}
.log{padding-top:16px}.log h1{font-size:32px}.log dl{gap:4px 14px;font-size:15px}
footer{height:80px}}
.lang-top{display:none;color:#5c626d;font-size:15px;padding:10px 0}
@media(prefers-reduced-motion:reduce){.card{transition:none}}'''
def day(iso, L):
    d = date.fromisoformat(iso)
    return f'{d.day} {d:%b %Y}' if L == 'en' else f'{d.year}.{d.month}.{d.day}'
def shell(L, title, page, body):
    u = UI[L]; alt = ('zh/' if L == 'en' else '../') + page
    links = ''.join(f'<a href="index.html#{c["id"]}">{c[L]}</a>' for c in cats) + f'<a href="updates.html">{u["upd"]}</a>'
    return f'''<!DOCTYPE html>
<html lang="{u['lang']}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{u['desc']}">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="{'' if L == "en" else "../"}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta name="apple-mobile-web-app-title" content="hhhhhup">
<meta name="theme-color" content="#fbfbfc">
<link rel="stylesheet" href="{u['href']}">
<style>
{CSS.replace('SANS', u['sans']).replace('SERIF', u['serif'])}
</style>
</head>
<body>
<header class="wrap top"><a class="brand" href="index.html" aria-label="{u["home"]}"><img src="{'' if L == "en" else "../"}assets/ladder.svg" alt="" width="38" height="66"></a><a class="lang-top" href="{alt}" lang="{u['olang']}">{u['other']}</a><nav>{links}<a class="lang-nav" href="{alt}" lang="{u['olang']}">{u['other']}</a></nav></header>
{body}
<footer></footer>
</body>
</html>
'''
cats = [c for c in D['categories'] if any(w['category'] == c['id'] for w in D['works'])]
for L in UI:
    u = UI[L]; up = '' if L == 'en' else '../'; out = '' if L == 'en' else 'zh/'
    os.makedirs('zh', exist_ok=True)
    def write(name, title, body): open(out + name, 'w', encoding='utf8').write(shell(L, title, name, body))
    def link(w): return f"{up}{w['id']}/" + (('index.html' if w['chinese_page'] else 'index.html#en') if L == 'en' else 'zh.html' if w['chinese_page'] else 'index.html#zh')
    def tile(w, kind='card'):
        v = w['versions']
        return f'''<a class="{kind}" href="{link(w)}"><img src="{up}assets/{w['id']}.jpg" alt=""><div><h3>{e(w[L]['title'])}</h3><p>{e(w[L]['text'])}</p><p class="ver">v{v[0]['v']} · {day(v[-1]['date'], L)}</p></div></a>
'''
    def group(ws): return tile(ws[0], 'solo') if len(ws) == 1 else '<div class="grid">\n' + ''.join(map(tile, ws)) + '</div>\n'
    top = [next(w for w in D['works'] if w['id'] == i) for i in HERO]; go = ''.join(f'<a href="{link(w)}">{e(w[L]["title"])} →</a>' for w in top)
    f = next(w for w in D['works'] if w['id'] == FEATURE); n = INTRO[L]; pic = f'{up}assets/{FEATURE}-'
    parts = ''.join(f'<div><img src="{pic}{k}.jpg" alt="" width="960" height="640" loading="lazy"><h3>{e(t)}</h3><p>{e(x)}</p></div>\n' for k, t, x in n['parts'])
    feat = f'''<div class="feat"><a class="cover" href="{link(f)}"><picture><source media="(max-width:640px)" srcset="{pic}cover-small.jpg"><img src="{pic}cover.jpg" alt="{e(n['alt'])}" width="2080" height="892"></picture></a>
<div class="about"><div><h2><a href="{link(f)}">{e(f[L]['title'])}</a></h2><p class="ver">v{f['versions'][0]['v']} · {day(f['versions'][0]['date'], L)}</p></div><div><p class="txt">{e(n['text'])}</p><p class="go"><a href="{link(f)}">{u['visit']} →</a></p></div></div>
<div class="parts">
{parts}</div></div>
'''
    b = f'<main class="wrap">\n{feat}<div class="hero"><div><h1>{u["hero"]}</h1><p>{u["sub"]}</p><p class="go">{go}</p></div><a href="{link(top[0])}"><img src="{up}assets/hero.jpg" alt="{u["alt"]}"></a></div>\n'
    for c in cats:
        ws = sorted((w for w in D['works'] if w['category'] == c['id']), key=lambda w: w['versions'][-1]['date'], reverse=True)
        for w in sorted((w for w in ws if 'place' in w), key=lambda w: w['place']): ws.remove(w); ws.insert(w['place'] - 1, w)
        more = ''
        if len(ws) > MAX: more = f'<a class="more" href="{c["id"]}.html">{u["more"]} →</a>'
        if more or os.path.exists(out + c['id'] + '.html'):  # an existing category page stays, so old links keep working
            write(c['id'] + '.html', c[L], f'<main class="wrap"><section><div class="head"><h2>{c[L]}</h2></div>\n{group(ws)}</section></main>')
        b += f'<section id="{c["id"]}"><div class="head"><h2>{c[L]}</h2>{more}</div>\n{group(ws[:MAX])}</section>\n'
    write('index.html', u['hero'].replace('<br>', '').rstrip('.。'), b + '</main>')
    b = f'<main class="wrap log"><h1>{u["upd"]}</h1>\n'
    for w in sorted(D['works'], key=lambda w: w['versions'][0]['date'], reverse=True):
        b += f'<h2>{e(w[L]["title"])}</h2>\n<dl>' + ''.join(f'<dt>v{v["v"]}</dt><dd>{day(v["date"], L)}</dd><dd>{e(v[L])}</dd>' for v in w['versions']) + '</dl>\n'
    write('updates.html', u["upd"], b + f'<p class="note">{u["note"]}</p></main>')
