"""Mixes Kokoro voice + original 120 BPM score + event-locked foley into a 48 kHz stereo master
at -14 LUFS integrated (true peak <= -1 dBTP), and exports both .srt and WebVTT (.vtt) captions."""
import json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d

LIB = os.environ.get('LIB', os.path.join(os.path.expanduser('~'), 'lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, limit, compress  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TL = json.load(open(os.path.join(ROOT, 'timeline', 'timeline.json'), encoding='utf-8'))
VO = json.load(open(os.path.join(HERE, 'vo_lines.json'), encoding='utf-8'))

DUR = sum(s['duration'] for s in TL['scenes'])
N = int(round(DUR * SR))
START, acc = {}, 0.0
for s in TL['scenes']:
    START[s['id']] = acc; acc += s['duration']

db = lambda x: 10 ** (x / 20)

def read(p):
    x, sr = sf.read(p, dtype='float64', always_2d=True)
    if sr != SR: x = resample_poly(x, SR, sr, axis=0)
    return x

def fit(x):
    return x[:N] if len(x) >= N else np.vstack([x, np.zeros((N - len(x), x.shape[1]))])

# 1. Voice: HPF, gentle presence lift, smooth compression, placement
hpf = butter(2, 90, 'high', fs=SR, output='sos')
pres = butter(2, [2800, 5400], 'band', fs=SR, output='sos')
vo = np.zeros(N); act = np.zeros(N); placed = []
for L in VO['lines']:
    x = read(os.path.join(HERE, 'vo', 'en', L['id'] + '.wav')).mean(1)
    x = sosfilt(hpf, x); x = x + .32 * sosfilt(pres, x)
    x = compress(x / max(1e-9, np.abs(x).max()) * .9, thr=.28, ratio=3.0, att=.004, rel=.12)
    t0 = START[L['scene']] + L['at']
    # Prevent accidental overlap with previous spoken line
    if placed and t0 < placed[-1]['t1'] + .18:
        t0 = placed[-1]['t1'] + .18
    s = int(round(t0 * SR)); n = min(len(x), max(0, N - s))
    if n > 0:
        vo[s:s + n] += x[:n]; act[s:s + n] = 1
    caption = L.get('asr_en', L['en'])
    placed.append({'id': L['id'], 't0': round(t0, 3), 't1': round(t0 + n / SR, 3), 'text': caption})

for a, b in zip(placed, placed[1:]):
    if b['t0'] < a['t1'] + .12:
        print(f"warning: {a['id']} ends {a['t1']}s, {b['id']} starts {b['t0']}s")

# Subtle studio air reverb on voice
ir_t = np.arange(int(.55 * SR)) / SR
ir = np.random.default_rng(5).standard_normal(len(ir_t)) * np.exp(-ir_t / .085)
vo = vo + .065 * fftconvolve(vo, ir / np.sqrt((ir ** 2).sum()))[:N]
vo *= db(-19.5) / max(1e-9, np.sqrt(np.mean(vo[act > 0] ** 2)))
vo2 = np.stack([vo, vo], 1)

# 2. Music + SFX with smooth sidechain ducking under voice
mus = fit(read(os.path.join(HERE, 'music', 'score.wav')))
fx = fit(read(os.path.join(HERE, 'sfx', 'sfx.wav')))
for c in range(2): fx[:, c] = limit(fx[:, c], .48)

a = maximum_filter1d(act, size=int(.52 * SR))
a = uniform_filter1d(a, size=int(.34 * SR))
duck = 1 - a * (1 - db(-9))
mus *= db(-22) / max(1e-9, np.sqrt(np.mean(mus ** 2)))
fx *= db(-5.2)
mix = vo2 + mus * duck[:, None] + fx * (1 - .38 * a)[:, None]

# 3. Loudness master (-14.0 LUFS, true peak <= -1.0 dBTP)
def measure(x):
    fd, p = tempfile.mkstemp(suffix='.wav'); os.close(fd)
    try:
        sf.write(p, np.clip(x, -1, 1).astype(np.float32), SR, subtype='FLOAT')
        err = subprocess.run(
            ['ffmpeg', '-nostats', '-hide_banner', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
            capture_output=True, text=True
        ).stderr
    finally:
        os.remove(p)
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])
    TP = float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', err)[-1])
    return I, TP

ceil = db(-1.6)
for _ in range(4):
    I, TP = measure(mix)
    mix *= db(-14.0 - I)
    for c in range(2):
        mix[:, c] = limit(limit(mix[:, c], ceil, .004), ceil, .0015)

I, TP = measure(mix)
if TP > -1.0:
    for c in range(2):
        mix[:, c] = limit(mix[:, c], ceil * db(-1.0 - TP - .2), .002)
    I, TP = measure(mix)

fo = int(.05 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
sf.write(os.path.join(HERE, 'mix-en.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
json.dump({'dur': DUR, 'lines': placed}, open(os.path.join(HERE, 'vo', 'en', 'timeline.json'), 'w', encoding='utf-8'), indent=2)

# 4. Export .srt and WebVTT (.vtt) captions
def ts_srt(t):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'

def ts_vtt(t):
    return ts_srt(t).replace(',', '.')

os.makedirs(os.path.join(ROOT, 'output'), exist_ok=True)
with open(os.path.join(ROOT, 'output', 'statecraft-promo.srt'), 'w', encoding='utf-8') as fs, \
     open(os.path.join(ROOT, 'output', 'statecraft-promo.en.vtt'), 'w', encoding='utf-8') as fv:
    fv.write('WEBVTT\n\n')
    for i, L in enumerate(placed, 1):
        nxt = placed[i]['t0'] - .05 if i < len(placed) else DUR
        t_end = min(nxt, max(L['t1'] + .25, L['t0'] + 1.6))
        fs.write(f"{i}\n{ts_srt(L['t0'])} --> {ts_srt(t_end)}\n{L['text']}\n\n")
        fv.write(f"{ts_vtt(L['t0'])} --> {ts_vtt(t_end)}\n{L['text']}\n\n")

print(f'mix: {DUR:.1f}s, {I:.1f} LUFS, true peak {TP:.1f} dBTP, {len(placed)} voice lines')
for L in placed:
    print(f"  [{L['t0']:5.2f} -> {L['t1']:5.2f}] {L['id']}: {L['text']}")
