import json
# Builds index.html from the pieces in src/. Run from the repo root: python3 src/build.py
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
m = open('main.js').read().replace('/*SYNC*/', open('sync.js').read() + open('share.js').read() + open('board.js').read()).replace('/*IMPORTS*/', open('imports.js').read()).replace('/*LIBRARY*/', open('library.js').read() + open('reader.js').read() + open('manga.js').read() + open('readtab.js').read() + open('immersion.js').read().replace('__CATALOG__', json.dumps(json.load(open('catalog.json')), ensure_ascii=False, separators=(',', ':'))) + open('lookup.js').read() + open('kanji.js').read() + open('srs.js').read() + open('cards.js').read() + open('srsplus.js').read() + open('wordlist.js').read() + open('ext.js').read() + open('mine.js').read() + open('words.js').read() + open('cover.js').read() + open('kvg.js').read() + open('kana.js').read() + open('kanawrite.js').read() + open('shadow.js').read() + open('gdrills.js').read() + open('grammar.js').read() + open('genki.js').read() + open('scene.js').read() + open('game.js').read() + open('quick.js').read() + open('sessions.js').read() + open('insights.js').read() + open('recappic.js').read() + open('finlist.js').read() + open('tour.js').read() + open('outtimer.js').read())
charts = ''.join(open(f + '.js').read() for f in ['months', 'nice', 'draw', 'drawAll', 'years', 'extra', 'speed', 'ja'])
import re
P = ':is(html[data-theme=day],html[data-theme=night],html[data-theme=paper],html[data-theme=pnight],html[data-theme=cday])'
def scope(css):
    # Prefix every selector so the themed looks apply only to City pop, Paper and Classic day. Classic night uses the base styles alone.
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    def sel(m):
        out = []
        for x in m.group(1).split(','):
            x = x.strip()
            if x.startswith('html[data-theme='): out.append(x)
            elif x.startswith('html[data-theme]'): out.append(P + x[len('html[data-theme]'):])
            else: out.append(P + ' ' + x)
        return ','.join(out) + '{'
    return re.sub(r'(?:(?<=[{}])|^)\s*([^@{}\s][^{}]*?)\{', sel, css)
html = open('head.html').read().replace('/*THEME*/', scope(open('theme.css').read())) + open('body.html').read() + '<script>\n' + m.replace('/*CHARTS*/', charts) + '</script>\n</body>\n</html>\n'
html = html.replace("$('cap2').textContent=n?", "$('cap2').textContent=!lastK?'Your all-time graph starts once you log a day.':n?")
# The release number from sw.js, shown where a user may need to tell which version they have.
html = html.replace('__APPV__', re.search(r"VERSION = 'ts-[0-9-]+?-(\d+)'", open('../sw.js').read()).group(1))
open('../index.html', 'w').write(html)
print('index.html built,', len(html), 'bytes')
