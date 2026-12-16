# Builds dict/freq.json: JMdict entries ranked by how often they turn up in Japanese text, for the mining rules in the
# readers (suggest a word only when it's inside the student's frequency cutoff: top 1k, 3k, 6k or 10k).
# Counts come from wordfreq's Japanese list (Robyn Speer and contributors; Wikipedia, subtitles, news, books, web text and
# social media, data under CC BY-SA 4.0). wordfreq splits text the way MeCab does, so a verb's count is its dictionary form
# plus its conjugation stems (読む + 読ま 読み 読め 読も 読ん). Also marks loanwords that are made-in-Japan English
# (wasei-eigo, like コンセント), from the JMdict copy in jamdict-data, so the app doesn't offer them as easy loanwords.
# Usage: pip install wordfreq; python3 tools/freq.py [jamdict.db]
import glob, json, os, sqlite3, sys
import wordfreq

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WF = wordfreq.get_frequency_dict('ja')
G = {'u': 'わいえおっ', 'k': 'かきけこい', 'g': 'がぎげごい', 's': 'さしせそし', 't': 'たちてとっ', 'n': 'なにねのん', 'b': 'ばびべぼん',
     'm': 'まみめもん', 'r': 'らりれろっ'}
KEEP = 35000
# Particles, endings and other grammar written in kana (て, ます, たい) keep their whole count.
GRAMMAR = {'prt', 'aux', 'aux-v', 'aux-adj', 'cop', 'conj', 'suf', 'n-suf', 'pref', 'ctr', 'cop-da', 'exp'}


def stems(form, pos):
    out = {form}
    if not form:
        return out
    if pos & {'v1', 'v1-s'} and form.endswith('る') and len(form) > 1:
        b = form[:-1]
        out |= {b, b + 'れ', b + 'ろ', b + 'よ'}
    for p in pos:
        if p.startswith('v5') and len(form) > 1:
            b, end = form[:-1], form[-1]
            row = {'う': 'u', 'く': 'k', 'ぐ': 'g', 'す': 's', 'つ': 't', 'ぬ': 'n', 'ぶ': 'b', 'む': 'm', 'る': 'r'}.get(end)
            if row:
                ch = G[row]
                if p == 'v5k-s':
                    ch = ch[:4] + 'っ'
                out |= {b + c for c in ch}
    if pos & {'adj-i'} and form.endswith('い') and len(form) > 1:
        b = form[:-1]
        out |= {b + 'く', b + 'かっ', b + 'けれ'}
        if len(b) >= 2:
            out.add(b)
    return out


def main():
    seen = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'dict', 'b', '*.json'))):
        for e in json.load(open(f, encoding='utf-8')):
            seen.setdefault(e[0], e)
    # Kana spellings that are a common reading of a word written in kanji (とき for 時, ため for 為). A word with no kanji
    # spelling that shares one (とき the Joetsu train, タメ "the same age") isn't credited with that spelling's whole count,
    # since nearly all of it belongs to the kanji word. It gets 2% unless it's marked common in that spelling or is grammar.
    owners = {}
    for seq, e in seen.items():
        if e[1]:
            for rd in e[2]:
                if rd[1]:
                    owners.setdefault(rd[0], set()).add(seq)
    score = []
    for seq, e in seen.items():
        pos = {p for s in e[3] for p in s[0].split(',')}
        uk = bool(e[3]) and 'uk' in e[3][0][1].split(',')
        com = any(k[1] for k in e[1]) or any(r[1] for r in e[2])
        # A word written in kana shares its spelling with other words (する is 為る, 刷る and 掏る), so kana spellings
        # count only for common words, or for words that have no kanji spelling at all.
        forms = [k[0] for k in e[1]]
        if not e[1] or (uk and com):
            forms += [r[0] for r in e[2]]
        tot = 0.0
        for fm in set(forms):
            share = 1.0
            if not e[1] and fm in owners and not pos & GRAMMAR:
                # A word marked common in that spelling (はい, うん) keeps its count.
                share = 1.0 if any(rd[0] == fm and rd[1] for rd in e[2]) else 0.02
            kana = not any('\u4e00' <= ch <= '\u9fff' or ch in '々〆' for ch in fm)
            for s in stems(fm, pos):
                # Short kana stems (し, な, ない) belong to grammar more than to any one word.
                if kana and s != fm and len(s) <= 2 and not com:
                    continue
                tot += WF.get(s, 0.0) * share
        if tot > 0:
            score.append((-tot, 0 if com else 1, seq))
    score.sort()
    ranked = [s[2] for s in score[:KEEP]]
    db = sys.argv[1] if len(sys.argv) > 1 else None
    # Without the JMdict database, keep the loanword list from the last run.
    try:
        wasei = json.load(open(os.path.join(ROOT, 'dict', 'freq.json'), encoding='utf-8')).get('w', [])
    except Exception:
        wasei = []
    if db:
        c = sqlite3.connect(db)
        wasei = sorted({r[0] for r in c.execute("select Sense.idseq from SenseSource join Sense on Sense.ID=SenseSource.sid where SenseSource.wasei='y'")} & set(seen))
    out = {'about': 'Ranks from wordfreq (CC BY-SA 4.0) for JMdict entries (CC BY-SA 4.0). r: entry ids, most frequent first. w: made-in-Japan English loanwords.',
           'r': ranked, 'w': wasei}
    json.dump(out, open(os.path.join(ROOT, 'dict', 'freq.json'), 'w'), separators=(',', ':'))
    print('ranked', len(ranked), 'of', len(score), 'wasei', len(wasei))


if __name__ == '__main__':
    main()
