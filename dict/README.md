# Dictionary data

The files in this folder are built from JMdict, the property of the Electronic Dictionary Research and Development Group (EDRDG),
used in conformance with the Group's licence: https://www.edrdg.org/edrdg/licence.html
The data is licensed under Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0). The changed form here (split into
1024 JSON files for lookups) is shared under the same licence.

This copy was built with tools/jamdict.py from the jamdict-data 1.5 package (JMdict from about 2020).
tools/jmdict.py builds the same files from the current JMdict_e.gz from EDRDG.

kanji.json is built with tools/kanjidata.py from KANJIDIC2 (strokes, grade, frequency, radical, readings, meanings) and
KRADFILE (the parts each kanji is drawn from), both also the property of the EDRDG and used under the same licence
(CC BY-SA 4.0). Each kanji's anchor word is chosen from JMdict by how common the word is (a word that uses the kanji,
is marked as common, and has few other rare kanji). kanji.json is shared under CC BY-SA 4.0 too.

freq.json ranks JMdict entries by how often they turn up in Japanese text, for the mining rules in the readers. It is built
with tools/freq.py from wordfreq's Japanese word list (https://github.com/rspeer/wordfreq, data under CC BY-SA 4.0), and marks
made-in-Japan English loanwords (wasei-eigo) from the jamdict-data copy of JMdict. freq.json is shared under CC BY-SA 4.0.

kwords.json lists, for each kanji, up to 20 of the most frequent words that use it (word and reading), for the kanji page and
kanji cards. It is built with tools/kanjiwords.py from the JMdict files in b/ and the order in freq.json, and is shared under
CC BY-SA 4.0.
