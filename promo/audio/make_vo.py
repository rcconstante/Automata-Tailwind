"""Synthesizes Statecraft promo English voice-over via offline Kokoro TTS (af_heart)
and checks timing + ASR pronunciation."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', os.path.join(os.path.expanduser('~'), 'lemo-opuscar'))
PY = sys.executable

V = json.load(open(os.path.join(HERE, 'vo_lines.json'), encoding='utf-8'))
out = os.path.join(HERE, 'vo', 'en')
os.makedirs(out, exist_ok=True)

cfg = V['voices']['en']
lines = []
for L in V['lines']:
    row = {
        'id': L['id'],
        'text': L['en'],
        'voice': cfg['voice'],
        'speed': cfg['speed'],
        'lang': 'en-us',
    }
    if L.get('asr_en'):
        row['asr'] = L['asr_en']
    lines.append(row)

lp = os.path.join(out, 'lines.json')
json.dump(lines, open(lp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

subprocess.run([PY, os.path.join(LIB, 'core', 'tts', 'tts.py'), lp, out], cwd=LIB, check=True)
print('Kokoro TTS lines generated in', out)
