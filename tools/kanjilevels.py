# Adds JLPT and Kanken levels to dict/kanji.json, from Kanjium's kanjidict.txt (CC BY-SA 4.0,
# https://github.com/mifunetoshiro/kanjium). Kanjium's JLPT levels are Jonathan Waller's unofficial N5-N1 lists
# (tanos.co.uk); its Kanken levels follow the 2020 allocation (10 to 2, then pre-1 and 1).
# Fields added at the end of each kanji: jlpt (5 to 1, 0 = none) and kanken ('10' to '2', 'p2', 'p1', '1', '' = none).
# Usage: python3 tools/kanjilevels.py kanjidict.txt dict/kanji.json
import json, sys
src, path = sys.argv[1], sys.argv[2]
lv = {}
for line in open(src, encoding='utf-8'):
    f = line.rstrip('\n').split('\t')
    if len(f) < 15: continue
    j = f[13][1:2] if f[13].startswith('N') else ''
    lv[f[0]] = (int(j) if j.isdigit() else 0, {'pre-2': 'p2', 'pre-1': 'p1'}.get(f[14], f[14]))
d = json.load(open(path, encoding='utf-8'))
F = d['fields']
for name in ('jlpt', 'kanken'):
    if name not in F: F.append(name)
ij, ik = F.index('jlpt'), F.index('kanken')
for k, v in d['k'].items():
    while len(v) <= ik: v.append('')
    j, kk = lv.get(k, (0, ''))
    v[ij], v[ik] = j, kk
json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(sum(1 for v in d['k'].values() if v[ij]), 'with JLPT,', sum(1 for v in d['k'].values() if v[ik]), 'with Kanken')
