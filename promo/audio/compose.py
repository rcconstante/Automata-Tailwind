"""Original 120 BPM procedural score for the Statecraft promo film (48 kHz stereo float).
Follows timeline/timeline.json scene bars and accents audio/events.json."""
import json, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000; BPM = 120; BEAT = 60 / BPM; BAR = 4 * BEAT

TL = json.load(open(os.path.join(ROOT, 'timeline', 'timeline.json'), encoding='utf-8'))
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = EV['dur']; N = int(round(DUR * SR))

START = {}; acc = 0.0
for s in TL['scenes']:
    START[s['id']] = acc; acc += s['duration']
END = {s['id']: START[s['id']] + s['duration'] for s in TL['scenes']}
EVT = {e['name']: e['t'] for e in EV['ev'] if e['type'] == 'event'}
rng = np.random.default_rng(11)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def adsr(n, a, d, s, r):
    e = np.ones(n) * s
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n)
    if A: e[:A] = np.linspace(0, 1, A)
    D = min(D, n - A)
    if D: e[A:A + D] = np.linspace(1, s, D)
    if R: e[-R:] *= np.linspace(1, 0, min(R, n))[-R:] if R <= n else np.linspace(1, 0, n)
    return e

mus = np.zeros((N, 2)); drums = np.zeros((N, 2)); lead = np.zeros((N, 2))
def put(buf, x, t, g=1.0, pan=0.0):
    s = int(round(t * SR))
    if s >= N or len(x) == 0: return
    if s < 0: x = x[-s:]; s = 0
    e = min(N, s + len(x))
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[s:e, 0] += x[:e - s] * g * l * 1.414
    buf[s:e, 1] += x[:e - s] * g * r * 1.414

def saw(f, d, det=0.0, ph=0.0):
    t = tt(d); return 2 * ((t * f * 2 ** (det / 1200) + ph) % 1.0) - 1

def pad(notes, d, cut=1800, a=.7, r=1.1):
    L = np.zeros(int(d * SR)); R = np.zeros(int(d * SR))
    for m in notes:
        f = mtof(m)
        for k, det in enumerate((-6, -2, 3, 8)):
            v = saw(f, d, det, ph=rng.random())
            if k % 2: L += v
            else: R += v
    env = adsr(len(L), a, .45, .85, r)
    lfo = 1 + .1 * np.sin(2 * np.pi * .2 * tt(d))
    L = lp(L * env, cut) * lfo; R = lp(R * env, cut * 1.05) * lfo
    return L / (len(notes) * 4), R / (len(notes) * 4)

def pluck(m, d=.4, bright=1.0):
    f = mtof(m); t = tt(d); x = np.zeros(len(t))
    for n in range(1, 13):
        if f * n > 9200: break
        x += np.sin(2 * np.pi * f * n * t) / n * np.exp(-t * (5.2 + n * 2.1 / bright))
    return x * np.minimum(1, t / .003) * .54

def bell(m, d=2.2):
    f = mtof(m); t = tt(d); x = np.zeros(len(t))
    for ratio, amp, dec in ((1, 1, 1.4), (2.0, .44, 2.2), (2.76, .28, 3.0), (5.4, .11, 5.0)):
        x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * dec)
    return x * np.minimum(1, t / .002) * .32

def sub(m, d, a=.01, r=.11):
    f = mtof(m); t = tt(d)
    x = np.sin(2 * np.pi * f * t) + .24 * np.sin(4 * np.pi * f * t) + .11 * np.sin(6 * np.pi * f * t)
    return x * adsr(len(t), a, .05, .9, r) * .5

def kick(v=1.0):
    d = .3; t = tt(d); f = 54 + 92 * np.exp(-t / .034)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .105) * v + hp(rng.standard_normal(len(t)) * np.exp(-t / .004), 2000) * .14 * v

def clap(v=1.0):
    d = .28; t = tt(d); x = np.zeros(len(t))
    for o in (0, .01, .021):
        s = int(o * SR); m = len(t) - s
        x[s:] += rng.standard_normal(m) * np.exp(-np.arange(m) / SR / (.012 if o < .02 else .085))
    return bp(x, 950, 5400) * v * .48

def hat(v=1.0, open_=False):
    d = .26 if open_ else .055; t = tt(d)
    return hp(rng.standard_normal(len(t)), 7800, 3) * np.exp(-t / (.085 if open_ else .017)) * v * .34

def shaker(v=1.0):
    d = .075; t = tt(d)
    return bp(rng.standard_normal(len(t)), 4600, 11000) * np.sin(np.pi * t / d) * v * .19

# Harmony in D major / B minor (warm modern precision studio feel)
CH = {
    'D': ([62, 66, 69, 73], 38), 'Dadd9': ([62, 64, 66, 69], 38), 'A': ([61, 64, 69, 71], 33),
    'Asus': ([62, 64, 69, 71], 33), 'Bm': ([62, 66, 69, 71], 35), 'G': ([62, 66, 67, 71], 31),
    'Gmaj7': ([59, 62, 66, 67], 31), 'Em': ([59, 62, 64, 67], 28), 'F#m': ([61, 64, 66, 69], 30),
}
PROG = {
    'intro': ['Dadd9', 'Gmaj7', 'Asus'],
    'groove': ['D', 'A', 'Bm', 'G'],
    'drive': ['D', 'A', 'Bm', 'Gmaj7'],
    'dark': ['Bm', 'F#m', 'Gmaj7'],
    'peak': ['G', 'A'],
    'outro': ['G', 'Asus', 'Dadd9'],
}
ROLE = {
    'hook': 'intro',
    'landing': 'groove',
    'regex': 'drive',
    'animate': 'drive',
    'pda': 'dark',
    'toolkit': 'peak',
    'cta': 'outro',
}

def section(t):
    for s in TL['scenes']:
        if START[s['id']] <= t + 1e-6 < END[s['id']]: return s['id']
    return TL['scenes'][-1]['id']

bars = int(np.ceil(DUR / BAR))
for b in range(bars):
    t0 = b * BAR
    sid = section(t0)
    k = int(round((t0 - START[sid]) / BAR))
    sec = ROLE[sid]
    ch = PROG[sec][k % len(PROG[sec])]
    notes, root = CH[ch]
    d = min(BAR + 1.0, DUR - t0 + .05)
    cut = {'intro': 1150 + 260 * k, 'dark': 920, 'peak': 2600, 'outro': 1550}.get(sec, 1950)
    L, R = pad(notes, d, cut=cut, a=1.4 if sec == 'intro' and k == 0 else .48)
    g = {'intro': .55 + .1 * k, 'dark': .72, 'peak': .8, 'outro': .75}.get(sec, .6)
    s = int(t0 * SR); e = min(N, s + len(L))
    mus[s:e, 0] += L[:e - s] * g; mus[s:e, 1] += R[:e - s] * g

    arp = sorted(notes + [notes[0] + 12, notes[2] + 12])
    if sec == 'intro':
        if k >= 1: put(mus, sub(root, BAR), t0, .5)
    elif sec == 'dark':
        for q in (0, 1.5, 2.5): put(mus, sub(root, .48), t0 + q * BEAT, .62)
    elif sec == 'outro':
        if k < 2: put(mus, sub(root, BAR), t0, .46)
        else: put(mus, sub(root, max(.5, DUR - t0)), t0, .5)
    else:
        step = BEAT / 4 if sec == 'peak' else BEAT / 2
        n = int(round(BAR / step))
        for q in range(n):
            pump = .55 if (q * step) % BEAT == 0 else 1.0
            put(mus, sub(root, step * .9, r=.03), t0 + q * step, .42 * pump)

    if sec in ('groove', 'drive', 'peak') or (sec == 'outro' and k < 2):
        step = BEAT / 4 if (sec == 'peak' or (sid == 'animate' and k >= 2)) else BEAT / 2
        n = int(round(BAR / step)); pat = [0, 2, 4, 1, 3, 5, 2, 4]
        for q in range(n):
            m = arp[pat[q % len(pat)] % len(arp)] + 12
            v = (.31 if q % 2 == 0 else .21) * (1.22 if sec == 'peak' else 1.0)
            put(mus, pluck(m, .48, 1.35 if sec in ('drive', 'peak') else 1.0), t0 + q * step, v, -.32 + .64 * ((q * 3) % 5) / 4)

    if sec in ('groove', 'drive', 'peak'):
        four = sec == 'peak'
        for q in range(4):
            tq = t0 + q * BEAT
            if four or q in (0, 2): put(drums, kick(.92 if q == 0 else .78), tq, 1)
            if sec in ('drive', 'peak') and q in (1, 3): put(drums, clap(.78), tq, 1, .05)
            put(drums, hat(.68, open_=four), tq + BEAT / 2, 1, .25)
            if sec != 'groove':
                put(drums, hat(.34), tq + BEAT / 4, 1, -.25)
                put(drums, hat(.34), tq + 3 * BEAT / 4, 1, -.25)
            put(drums, shaker(.58), tq + BEAT / 4, 1, .4)
    elif sec == 'dark':
        put(drums, kick(.72), t0, 1)
        if k % 2: put(drums, kick(.52), t0 + 2.5 * BEAT, 1)
        for q in range(8): put(drums, hat(.24), t0 + q * BEAT / 2 + BEAT / 4, 1, (-1) ** q * .45)

# Bell signature motif (D major pentatonic) pinned to story peaks
MOTIF = [(0, 69, 1), (1, 74, .5), (1.5, 76, .5), (2, 78, 1.5), (3.5, 76, .5)]
def motif(t, g=1.0, oct_=0, n=5):
    for (bt, m, _) in MOTIF[:n]: put(lead, bell(m + oct_, 2.3), t + bt * BEAT, .54 * g, .15)

motif(EVT.get('hook.title2', 2.1), .55, 0, 4)
motif(EVT.get('landing.logo', START['landing'] + .85), .88, 12)
motif(EVT.get('animate.accept', START['animate'] + 6.45), .78, 12, 4)
res = EVT.get('cta.logo', START['cta'] + .35)
for i, m in enumerate((62, 66, 69, 74, 78)):
    put(lead, bell(m, 5.5), res + i * .06, .52, -.3 + .15 * i)

def reverb(x, secs=2.4, wet=.22):
    ir_t = tt(secs)
    ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t / (secs / 5))[:, None]
    ir[:, 0] = lp(ir[:, 0], 6000); ir[:, 1] = lp(ir[:, 1], 6000)
    ir /= np.sqrt((ir ** 2).sum(0))
    y = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet

mus = reverb(mus, 2.3, .24); lead = reverb(lead, 3.0, .36); drums = reverb(drums, 1.0, .08)
mix = mus + lead + drums * .88
fi = int(1.6 * SR); mix[:fi] *= np.linspace(0, 1, fi)[:, None] ** 2
fo = int(2.2 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
mix *= .6 / max(1e-9, np.abs(mix).max())

os.makedirs(os.path.join(HERE, 'music'), exist_ok=True)
sf.write(os.path.join(HERE, 'music', 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print(f'score: {DUR:.1f}s, {bars} bars at {BPM} BPM, peak {np.abs(mix).max():.2f}')
