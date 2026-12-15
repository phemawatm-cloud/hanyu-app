"""DATA-004: pre-generate reference audio for every word, sentence and dialogue line with Kokoro v1.1-zh, fully offline.
Run with the project venv:  HF_HUB_OFFLINE=1 .venv-p0/bin/python -I scripts/make-audio.py
The network is blocked inside this script; it fails if anything tries to connect. Output: content/audio/*.wav + audio-manifest.json
"""
import hashlib, json, os, socket, sys, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ['HF_HUB_OFFLINE'] = '1'
attempts = []
def _blocked(*a, **k):
    attempts.append(str(a)[:80]); raise OSError('network is blocked while generating audio')
socket.socket.connect = _blocked
socket.create_connection = _blocked
socket.getaddrinfo = _blocked

import numpy as np
from kokoro import KModel, KPipeline

kd = os.path.join(ROOT, 'models/kokoro-zh')
model = KModel(repo_id='hexgrad/Kokoro-82M-v1.1-zh', config=f'{kd}/config.json', model=f'{kd}/kokoro-v1_1-zh.pth').eval()
pipe = KPipeline(lang_code='z', repo_id='hexgrad/Kokoro-82M-v1.1-zh', model=model)
VOICE = {'F': 'zf_001', 'A': 'zf_001', 'B': 'zm_011'}  # DEC-057

content = json.load(open(os.path.join(ROOT, 'content/hsk1.json'), encoding='utf-8'))
jobs = []
for l in content['lessons']:
    jobs += [(w['id'], w['hanzi'], 'F') for w in l['words']]
    jobs += [(s['id'], s['hanzi'], 'F') for s in l['sentences']]
    for d in l['dialogues']:
        jobs += [(f"{d['id']}-{i+1}", ln['hanzi'], ln['speaker']) for i, ln in enumerate(d['lines'])]

out = os.path.join(ROOT, 'content/audio'); os.makedirs(out, exist_ok=True)
manifest = {}
for n, (id_, text, who) in enumerate(jobs, 1):
    voice = VOICE[who]
    chunks = [a.numpy() for _, _, a in pipe(text, voice=os.path.join(kd, 'voices', f'{voice}.pt'))]
    a = np.concatenate(chunks)
    pcm = (np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()
    path = os.path.join(out, f'{id_}.wav')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    manifest[id_] = {'file': f'{id_}.wav', 'voice': voice, 'seconds': round(len(a) / 24000, 2), 'bytes': os.path.getsize(path),
                     'sha256': hashlib.sha256(open(path, 'rb').read()).hexdigest()}
    if n % 50 == 0: print(n, '/', len(jobs), flush=True)
if attempts: sys.exit('network attempts: %s' % attempts)
json.dump({'model': 'Kokoro-82M-v1.1-zh (Apache-2.0)', 'voices': sorted(set(VOICE.values())), 'networkAttempts': 0, 'clips': manifest},
          open(os.path.join(out, 'audio-manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('clips', len(manifest), 'bytes', sum(v['bytes'] for v in manifest.values()), 'seconds', round(sum(v['seconds'] for v in manifest.values()), 1))
