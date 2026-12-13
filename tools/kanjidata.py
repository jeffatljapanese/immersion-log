# Builds dict/kanji.json for the kanji panel from KANJIDIC2 (inside the jamdict-data SQLite file) and KRADFILE (from the
# jamdict package). Both are EDRDG files under CC BY-SA 4.0.
# Usage: python3 tools/kanjidata.py jamdict.db kradfile-u.gz out_dir
import sqlite3, gzip, json, sys, os
db, krad, out = sys.argv[1], sys.argv[2], sys.argv[3]
c = sqlite3.connect(db)
K = {}
for cid, lit, sc, gr, fq, jl in c.execute('select ID,literal,stroke_count,grade,freq,jlpt from character'):
    K[cid] = {'k': lit, 's': int(sc or 0), 'g': int(gr or 0), 'f': int(fq or 0), 'j': int(jl or 0), 'rad': 0, 'on': [], 'kun': [], 'm': [], 'c': ''}
for cid, t, v in c.execute('select cid,rad_type,value from radical'):
    if cid in K and t == 'classical': K[cid]['rad'] = int(v)
grp = {g: cid for g, cid in c.execute('select ID,cid from rm_group')}
for g, t, v in c.execute('select gid,r_type,value from reading'):
    cid = grp.get(g)
    if cid in K and t in ('ja_on', 'ja_kun'): K[cid]['on' if t == 'ja_on' else 'kun'].append(v)
for g, v, lang in c.execute('select gid,value,m_lang from meaning'):
    cid = grp.get(g)
    if cid in K and (lang or '') in ('', 'en'): K[cid]['m'].append(v)
comps = {}
with gzip.open(krad, 'rt', encoding='utf-8') as f:
    for line in f:
        if line.startswith('#') or ' : ' not in line: continue
        k, rest = line.rstrip('\n').split(' : ', 1)
        comps[k.strip()] = ''.join(rest.split())
# Anchor words: a common word that uses each kanji. Common means JMdict marks the written form as common
# (news1, ichi1, spec1, spec2 or gai1, the marks behind JMdict's "common" label); kanji with no such word get no anchor.
# Among those, prefer higher frequency (nf rank), the kanji on its own, short words, and words whose other kanji are common too.
freq = {v['k']: v['f'] for v in K.values()}
tags = {}
for kid, t in c.execute('select kid,text from KJP'):
    tags.setdefault(kid, set()).add(t)
pri = {}
for kid, ts in tags.items():
    if not ts & {'news1', 'ichi1', 'spec1', 'spec2', 'gai1'}: continue
    nf = [int(t[2:]) for t in ts if t.startswith('nf')]
    pri[kid] = min(nf) if nf else 25
first_read, first_gloss = {}, {}
for idseq, text in c.execute('select idseq,text from Kana order by ID'):
    first_read.setdefault(idseq, text)
for idseq, text in c.execute('select s.idseq,g.text from Sense s join SenseGloss g on g.sid=s.ID where g.lang is null or g.lang="eng" or g.lang="" order by s.ID,g.rowid'):
    first_gloss.setdefault(idseq, text)
best = {}
for kid, idseq, text in c.execute('select ID,idseq,text from Kanji'):
    if kid not in pri or len(text) > 4: continue
    ks = [ch for ch in text if ch in freq]
    for ch in set(ks):
        score = pri[kid] + max(0, len(text) - 2) * 3 + (-12 if text == ch else 0)
        score += sum(min(10, (freq.get(o) or 3000) / 300) for o in ks if o != ch)
        if ch not in best or score < best[ch][0]:
            best[ch] = (score, text, first_read.get(idseq, ''), first_gloss.get(idseq, ''))
out_d = {}
for v in K.values():
    out_d[v['k']] = [v['s'], v['g'], v['j'], v['f'], v['rad'], ' '.join(v['on'][:6]), ' '.join(v['kun'][:8]), '; '.join(v['m'][:5]), comps.get(v['k'], ''), list(best[v['k']][1:]) if v['k'] in best else '']
for k, cs in comps.items():
    if k not in out_d: out_d[k] = [0, 0, 0, 0, 0, '', '', '', cs, '']
os.makedirs(out, exist_ok=True)
json.dump({'v': 1, 'fields': ['strokes', 'grade', 'jlpt_old', 'freq', 'radical', 'on', 'kun', 'meanings', 'parts', 'anchor'], 'k': out_d}, open(os.path.join(out, 'kanji.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out_d), 'kanji')
