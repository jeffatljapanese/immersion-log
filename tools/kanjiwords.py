# Builds dict/kwords.json: for each kanji, the most frequent words that use it, as "word,reading" pairs joined by ";".
# Words and readings come from the JMdict shards in dict/b (CC BY-SA 4.0, EDRDG); the order comes from dict/freq.json
# (wordfreq ranks, CC BY-SA 4.0). Words usually written in kana, and outdated or irregular kanji spellings, are left out.
# Usage: python3 tools/kanjiwords.py dict/
import json, os, re, sys
d = sys.argv[1]
N = 20
rank = {s: i for i, s in enumerate(json.load(open(os.path.join(d, 'freq.json')))['r'])}
KJ = re.compile(r'[㐀-䶿一-鿿]')
BAD = {'oK', 'iK', 'rK', 'sK', 'ateji'}
seen, by = set(), {}
for name in sorted(os.listdir(os.path.join(d, 'b'))):
    for e in json.load(open(os.path.join(d, 'b', name))):
        s = e[0]
        if s in seen or s not in rank: continue
        seen.add(s)
        if e[3] and 'uk' in str(e[3][0][1]).split(','): continue
        forms = [k for k in e[1] if not (set(str(k[2]).split(',')) & BAD)]
        if not forms: continue
        w = forms[0][0]
        rs = [r for r in e[2] if not r[3] and (not r[2] or w in r[2])]
        if not rs: continue
        for ch in set(KJ.findall(w)):
            by.setdefault(ch, []).append((rank[s], w, rs[0][0]))
out = {}
for ch, ws in by.items():
    ws.sort()
    got, words = [], set()
    for _, w, r in ws:
        if w in words: continue
        words.add(w); got.append(w + ',' + r)
        if len(got) >= N: break
    out[ch] = ';'.join(got)
json.dump({'v': 1, 'about': 'Most frequent words for each kanji. Words from JMdict (EDRDG, CC BY-SA 4.0), order from wordfreq (CC BY-SA 4.0).', 'k': out},
          open(os.path.join(d, 'kwords.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'kanji')
