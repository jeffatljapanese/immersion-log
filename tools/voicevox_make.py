#!/usr/bin/env python3
"""Makes VOICEVOX recordings for audio/words.txt into audio/v/<reading>.mp3, skipping files that exist,
then writes audio/v.txt (the readings that have a file), which the app reads.
Needs a VOICEVOX engine at http://127.0.0.1:50021 and ffmpeg. Run from the repo root by .github/workflows/voicevox.yml.
Voice: VOICEVOX:四国めたん (Normal). Each reading is sent in katakana so it is read as written (は as ha, not wa).
Usage: voicevox_make.py [max files this run]"""
import json, os, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

E = 'http://127.0.0.1:50021'
SPEAKER, STYLE = '四国めたん', 'ノーマル'


def kata(s):
    return ''.join(chr(ord(c) + 0x60) if 'ぁ' <= c <= 'ゖ' else c for c in s)


def call(path, data=None, ctype='application/json'):
    req = urllib.request.Request(E + path, data=data, method='POST' if data is not None or path.startswith(('/audio_query', '/synthesis')) else 'GET')
    if data is not None:
        req.add_header('Content-Type', ctype)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def wait():
    for _ in range(180):
        try:
            print('engine', call('/version').decode())
            return
        except Exception:
            time.sleep(2)
    sys.exit('VOICEVOX engine did not start')


def speaker_id():
    for sp in json.loads(call('/speakers')):
        if sp['name'] == SPEAKER:
            for st in sp['styles']:
                if st['name'] == STYLE:
                    return st['id']
    sys.exit('voice not found')


def make(key, sid):
    out = f'audio/v/{key}.mp3'
    q = json.loads(call(f'/audio_query?speaker={sid}&text=' + urllib.parse.quote(kata(key)), b''))
    q.update(speedScale=0.95, prePhonemeLength=0.05, postPhonemeLength=0.1, outputSamplingRate=24000, outputStereo=False)
    wav = call(f'/synthesis?speaker={sid}', json.dumps(q).encode())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'pipe:0', '-ac', '1', '-ar', '24000', '-b:a', '40k', out],
                   input=wav, check=True)
    return key


def main():
    cap = int(sys.argv[1]) if len(sys.argv) > 1 else 10**9
    os.makedirs('audio/v', exist_ok=True)
    words = [w for w in open('audio/words.txt', encoding='utf-8').read().split('\n') if w]
    todo = [w for w in words if not os.path.exists(f'audio/v/{w}.mp3')][:cap]
    print(len(words), 'readings,', len(todo), 'to make this run')
    if todo:
        wait()
        sid = speaker_id()
        done = fail = 0
        with ThreadPoolExecutor(4) as ex:
            for f in [ex.submit(make, w, sid) for w in todo]:
                try:
                    f.result()
                    done += 1
                except Exception as e:
                    fail += 1
                    print('failed', e)
                if (done + fail) % 500 == 0:
                    print(done, 'made', fail, 'failed', flush=True)
        print(done, 'made', fail, 'failed')
    have = [w for w in words if os.path.exists(f'audio/v/{w}.mp3')]
    with open('audio/v.txt', 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(have) + '\n')
    left = len(words) - len(have)
    print(len(have), 'files,', left, 'left')
    with open(os.environ.get('GITHUB_OUTPUT', '/dev/null'), 'a') as fh:
        fh.write(f'left={left}\n')


main()
