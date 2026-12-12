# Builds index.html from the pieces in src/. Run from the repo root: python3 src/build.py
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
m = open('main.js').read().replace('/*SYNC*/', open('sync.js').read()).replace('/*IMPORTS*/', open('imports.js').read()).replace('/*LIBRARY*/', open('library.js').read())
charts = ''.join(open(f + '.js').read() for f in ['months', 'nice', 'draw', 'drawAll', 'years', 'extra', 'ja'])
html = open('head.html').read().replace('/*THEME*/', open('theme.css').read()) + open('body.html').read() + '<script>\n' + m.replace('/*CHARTS*/', charts) + '</script>\n</body>\n</html>\n'
html = html.replace("$('cap2').textContent=n?", "$('cap2').textContent=!lastK?'Your all-time graph starts once you log a day.':n?")
open('../index.html', 'w').write(html)
print('index.html built,', len(html), 'bytes')
