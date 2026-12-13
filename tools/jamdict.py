# Builds dict/ from the JMdict copy inside the jamdict-data package on PyPI (an SQLite file made
# by the jamdict project from JMdict, around 2020), for use until dict/ is built from a current
# JMdict release with tools/jmdict.py. Same output format as tools/jmdict.py.
# JMdict is the property of the Electronic Dictionary Research and Development Group and is used
# under its licence (Creative Commons Attribution-ShareAlike 4.0).
# Usage: python3 tools/jamdict.py jamdict.db dict/
import json, os, re, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jmdict import bucket, key, N, PRI

CODES = {
 "'ku' adjective (archaic)": 'adj-ku', "'shiku' adjective (archaic)": 'adj-shiku', "'taru' adjective": 'adj-t',
 'Godan verb - -aru special class': 'v5aru', 'Godan verb - Iku/Yuku special class': 'v5k-s',
 "Godan verb with 'bu' ending": 'v5b', "Godan verb with 'gu' ending": 'v5g', "Godan verb with 'ku' ending": 'v5k',
 "Godan verb with 'mu' ending": 'v5m', "Godan verb with 'nu' ending": 'v5n', "Godan verb with 'ru' ending": 'v5r',
 "Godan verb with 'ru' ending (irregular verb)": 'v5r-i', "Godan verb with 'su' ending": 'v5s', "Godan verb with 'tsu' ending": 'v5t',
 "Godan verb with 'u' ending": 'v5u', "Godan verb with 'u' ending (special class)": 'v5u-s',
 'Ichidan verb': 'v1', 'Ichidan verb - kureru special class': 'v1-s', 'Ichidan verb - zuru verb (alternative form of -jiru verbs)': 'vz',
 'Kuru verb - special class': 'vk', 'adjectival nouns or quasi-adjectives (keiyodoshi)': 'adj-na', 'adjective (keiyoushi)': 'adj-i',
 'adjective (keiyoushi) - yoi/ii class': 'adj-ix', 'adverb (fukushi)': 'adv', "adverb taking the 'to' particle": 'adv-to',
 'archaic/formal form of na-adjective': 'adj-nari', 'auxiliary': 'aux', 'auxiliary adjective': 'aux-adj', 'auxiliary verb': 'aux-v',
 'conjunction': 'conj', 'copula': 'cop', 'counter': 'ctr', 'expressions (phrases, clauses, etc.)': 'exp', 'interjection (kandoushi)': 'int',
 'intransitive verb': 'vi', 'irregular nu verb': 'vn', 'irregular ru verb, plain form ends with -ri': 'vr', 'noun (common) (futsuumeishi)': 'n',
 'noun or participle which takes the aux. verb suru': 'vs', 'noun or verb acting prenominally': 'adj-f', 'noun, used as a prefix': 'n-pref',
 'noun, used as a suffix': 'n-suf', "nouns which may take the genitive case particle 'no'": 'adj-no', 'numeric': 'num', 'particle': 'prt',
 'pre-noun adjectival (rentaishi)': 'adj-pn', 'prefix': 'pref', 'pronoun': 'pn', 'su verb - precursor to the modern suru': 'vs-c',
 'suffix': 'suf', 'suru verb - included': 'vs-i', 'suru verb - special class': 'vs-s', 'transitive verb': 'vt', 'unclassified': 'unc', 'verb unspecified': 'v-unspec',
 'word usually written using kana alone': 'uk', 'abbreviation': 'abbr', 'archaism': 'arch', 'yojijukugo': 'yoji', 'obscure term': 'obsc',
 'onomatopoeic or mimetic word': 'on-mim', 'colloquialism': 'col', 'slang': 'sl', 'idiomatic expression': 'id', 'proverb': 'proverb',
 'honorific or respectful (sonkeigo) language': 'hon', 'obsolete term': 'obs', 'derogatory': 'derog', 'polite (teineigo) language': 'pol',
 'humble (kenjougo) language': 'hum', 'sensitive': 'sens', 'historical term': 'hist', 'jocular, humorous term': 'joc', 'vulgar expression or word': 'vulg',
 'familiar language': 'fam', "children's language": 'chn', 'Internet slang': 'net-sl', 'dated term': 'dated', 'literary or formal term': 'form',
 'female term or language': 'fem', 'male term or language': 'male', 'poetical term': 'poet', 'manga slang': 'm-sl', 'quotation': 'quote', 'rare': 'rare',
 'full name of a particular person': 'person', 'place name': 'place', 'work of art, literature, music, etc. name': 'work',
 'irregular okurigana usage': 'io', 'word containing out-dated kanji': 'oK', 'word containing irregular kanji usage': 'iK', 'ateji (phonetic) reading': 'ateji',
 'word containing irregular kana usage': 'ik', 'out-dated or obsolete kana usage': 'ok', 'gikun (meaning as reading) or jukujikun (special kanji reading)': 'gikun',
 'Kansai-ben': 'ksb', 'Ryuukyuu-ben': 'rkb', 'Osaka-ben': 'osb', 'Kantou-ben': 'ktb', 'Kyoto-ben': 'kyb', 'Touhoku-ben': 'thb', 'Hokkaido-ben': 'hob',
 'Kyuushuu-ben': 'kyu', 'Tosa-ben': 'tsb', 'Tsugaru-ben': 'tsug', 'Nagano-ben': 'nab'}

def code(t):
    if t in CODES: return CODES[t]
    m = re.match(r"(Nidan|Yodan) verb.*?'(\w+)' ending", t)  # archaic verb classes, shown as archaic
    if m: return ('v2' if m.group(1) == 'Nidan' else 'v4') + '-' + m.group(2)
    return t

def main(db, out):
    c = sqlite3.connect(db)
    many = lambda q: [r for r in c.execute(q)]
    def group(rows):
        d = {}
        for k, v in rows: d.setdefault(k, []).append(v)
        return d
    kanji = {}; kinf = group(many('select kid,text from KJI')); kpri = group(many('select kid,text from KJP'))
    for kid, seq, t in c.execute('select ID,idseq,text from Kanji order by ID'):
        kanji.setdefault(seq, []).append([t, 1 if set(kpri.get(kid, [])) & PRI else 0, ','.join(code(x) for x in kinf.get(kid, []))])
    kana = {}; rinf = group(many('select kid,text from KNI')); rpri = group(many('select kid,text from KNP')); rres = group(many('select kid,text from KNR'))
    for kid, seq, t, nk in c.execute('select ID,idseq,text,nokanji from Kana order by ID'):
        kana.setdefault(seq, []).append([t, 1 if set(rpri.get(kid, [])) & PRI else 0, rres.get(kid) or 0, 1 if nk else 0, ','.join(code(x) for x in rinf.get(kid, []))])
    tabs = {n: group(many(f'select sid,text from {n}')) for n in ['pos', 'misc', 'stagk', 'stagr', 'SenseInfo', 'dialect']}
    gl = group(many("select sid,text from SenseGloss where lang='eng'"))
    senses = {}
    for sid, seq in c.execute('select ID,idseq from Sense order by ID'):
        senses.setdefault(seq, []).append(sid)
    shards = [dict() for _ in range(N)]; tags = {v: k for k, v in CODES.items()}; count = 0
    for (seq,) in c.execute('select idseq from Entry order by idseq'):
        K, R = kanji.get(seq, []), kana.get(seq, [])
        S, pos = [], ''
        for sid in senses.get(seq, []):
            p = ','.join(code(x) for x in tabs['pos'].get(sid, []))
            if p: pos = p
            g = '; '.join(x for x in gl.get(sid, []) if x)
            if not g: continue
            S.append([pos, ','.join(code(x) for x in tabs['misc'].get(sid, [])), g, tabs['stagk'].get(sid) or 0, tabs['stagr'].get(sid) or 0,
                      '; '.join(tabs['SenseInfo'].get(sid, [])), ','.join(code(x) for x in tabs['dialect'].get(sid, []))])
        if not S or not R: continue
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
        json.dump({'jmdict': 'about 2020 (jamdict-data 1.5)', 'entries': count, 'buckets': N}, f)
    print('entries', count)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
