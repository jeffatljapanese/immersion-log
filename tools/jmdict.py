# Builds Tsumiage's dictionary files from JMdict (English), the free dictionary from the
# Electronic Dictionary Research and Development Group (EDRDG), used under its licence
# (Creative Commons Attribution-ShareAlike 4.0). See https://www.edrdg.org/edrdg/licence.html
#
# Usage: python3 tools/jmdict.py JMdict_e.gz dict/
# Output: dict/b/NNN.json shards (1024 of them, by the first one or two characters of each
# word, so the app downloads only the pieces it needs), dict/tags.json and dict/meta.json.
# The shard rule must match dKey()/dBucket() in src/lookup.js.
import gzip, json, os, re, sys, xml.etree.ElementTree as ET

N = 1024
PRI = {'ichi1', 'news1', 'spec1', 'spec2', 'gai1'}

def hira(s):
    return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)

def key(s):
    s = hira(s)
    return s[:2] if len(s) >= 2 else s

def bucket(s):
    h = 0x811c9dc5
    for c in s.encode('utf-16-le').decode('utf-16-le'):
        # FNV-1a over UTF-16 code units, same as JavaScript's charCodeAt.
        for u in ([ord(c)] if ord(c) < 0x10000 else [0xD800 + ((ord(c) - 0x10000) >> 10), 0xDC00 + ((ord(c) - 0x10000) & 0x3FF)]):
            h ^= u
            h = (h * 16777619) & 0xffffffff
    return h % N

def main(src, out):
    raw = (gzip.open(src) if src.endswith('.gz') else open(src, 'rb')).read().decode('utf-8')
    m = re.search(r'JMdict created: (\d{4}-\d{2}-\d{2})', raw)
    made = m.group(1) if m else ''
    tags = dict(re.findall(r'<!ENTITY ([\w-]+) "([^"]*)">', raw))
    # Keep each tag's short name (v1, n, uk) instead of its long description, so the app can show and test them.
    raw = re.sub(r'&([\w-]+);', lambda m: m.group(0) if m.group(1) in ('amp', 'lt', 'gt', 'quot', 'apos') else m.group(1), raw)
    raw = re.sub(r'<!DOCTYPE.*?\]>', '', raw, flags=re.S)
    root = ET.fromstring(raw)
    shards = [dict() for _ in range(N)]
    count = 0
    for e in root.iter('entry'):
        seq = int(e.findtext('ent_seq'))
        K = []
        for k in e.findall('k_ele'):
            pri = any(p.text in PRI for p in k.findall('ke_pri'))
            K.append([k.findtext('keb'), 1 if pri else 0, ','.join(x.text for x in k.findall('ke_inf'))])
        R = []
        for r in e.findall('r_ele'):
            pri = any(p.text in PRI for p in r.findall('re_pri'))
            restr = [x.text for x in r.findall('re_restr')]
            R.append([r.findtext('reb'), 1 if pri else 0, restr or 0, 1 if r.find('re_nokanji') is not None else 0, ','.join(x.text for x in r.findall('re_inf'))])
        S, pos = [], ''
        for s in e.findall('sense'):
            p = ','.join(x.text for x in s.findall('pos'))
            if p: pos = p
            gl = '; '.join(g.text for g in s.findall('gloss') if g.text)
            if not gl: continue
            S.append([pos, ','.join(x.text for x in s.findall('misc')), gl,
                      [x.text for x in s.findall('stagk')] or 0, [x.text for x in s.findall('stagr')] or 0,
                      '; '.join(x.text for x in s.findall('s_inf') if x.text), ','.join(x.text for x in s.findall('dial'))])
        if not S: continue
        ent = [seq, K, R, S]
        for f in set(x[0] for x in K) | set(x[0] for x in R):
            shards[bucket(key(f))][seq] = ent
        count += 1
    os.makedirs(os.path.join(out, 'b'), exist_ok=True)
    for i, sh in enumerate(shards):
        with open(os.path.join(out, 'b', '%03d.json' % i), 'w', encoding='utf-8') as f:
            json.dump(list(sh.values()), f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(out, 'tags.json'), 'w', encoding='utf-8') as f:
        json.dump(tags, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump({'jmdict': made, 'entries': count, 'buckets': N}, f)
    print('entries', count, 'jmdict', made)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
