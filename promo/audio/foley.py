"""Event-locked procedural SFX for the Statecraft promo film.
Reads audio/events.json (exported from window.EV) and renders audio/sfx/sfx.wav."""
import json, os, sys
import numpy as np
import soundfile as sf

LIB = os.environ.get('LIB', os.path.join(os.path.expanduser('~'), 'lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, bp, lp, hp, noise, click, thump, pop, add  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = EV['dur']; N = int(round(DUR * SR)); out = np.zeros((N, 2))
rng = np.random.default_rng(7)

def tone(f, d, dec, v=1.0):
    t = t_(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / dec) * np.minimum(1, t / .002) * v

def sweep(f0, f1, d, v=1.0):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * v

def air(d, lo=300, hi=6000, shape='swell', v=1.0):
    t = t_(d); x = noise(d); u = t / d
    if shape == 'rise': env = u ** 2.2; fc = 400 * (12 ** u)
    elif shape == 'fall': env = (1 - u) ** 2; fc = 5000 * (.08 ** u)
    elif shape == 'reverse': env = u ** 3 * (u < .97) + (u >= .97) * (1 - (u - .97) / .03); fc = 600 + 5000 * u
    else: env = np.sin(np.pi * u) ** 1.6; fc = lo + (hi - lo) * np.sin(np.pi * u)
    y = np.zeros_like(x); seg = int(.02 * SR)
    for i in range(0, len(x), seg):
        f = float(np.clip(fc[min(i, len(fc) - 1)], 120, 16000))
        y[i:i + seg] = bp(x[max(0, i - 2048):i + seg], f * .6, min(f * 1.6, 20000))[-len(x[i:i + seg]):]
    return y * env * v

def shimmer(d, v=1.0):
    x = np.zeros(int(d * SR)); n = int(d * 38)
    for _ in range(n):
        at = rng.random() * d * .95; f = 2200 + rng.random() * 4000 * (at / d)
        g = tone(f, .24, .06, .25 + .45 * rng.random())
        s = int(at * SR); e = min(len(x), s + len(g)); x[s:e] += g[:e - s]
    return x * np.sin(np.pi * np.linspace(0, 1, len(x))) * v

def hit(v=1.0):
    d = 1.0; t = t_(d)
    sub = np.sin(2 * np.pi * np.cumsum(48 + 58 * np.exp(-t / .06)) / SR) * np.exp(-t / .3)
    a = hp(noise(d), 3000) * np.exp(-t / .12) * .12
    return (sub * .88 + a) * v

def blip(i):
    # Pentatonic state transition pings matching Statecraft Studio's SFX!
    freqs = [523.25, 659.25, 783.99, 1046.5]
    f = freqs[i % len(freqs)]
    return mx(tone(f, .18, .055, .55), tone(f * 2, .12, .03, .18))

def lock():
    # Warm accept chord chime
    x = np.zeros(int(.65 * SR))
    for idx, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        g = tone(f, .45, .14, .4)
        s = int(idx * .055 * SR); e = min(len(x), s + len(g)); x[s:e] += g[:e - s]
    return x

def drop():
    d = 1.8; t = t_(d)
    return np.sin(2 * np.pi * np.cumsum(72 * np.exp(-t / .45) + 30) / SR) * np.exp(-t / .8) * .88 + lp(noise(d), 380) * np.exp(-t / .28) * .2

def sting():
    x = np.zeros(int(3.2 * SR))
    for i, f in enumerate((587.3, 740.0, 880.0, 1174.7)):
        g = tone(f, 2.8, 1.0, .32)
        s = int(i * .05 * SR); e = min(len(x), s + len(g)); x[s:e] += g[:e - s]
    h = hit(.75); x[:len(h)] += h * .7
    return x

def mx(*xs):
    n = max(len(x) for x in xs)
    return sum(np.pad(x, (0, n - len(x))) for x in xs)

def place(x, at, g, pan=0.0):
    add(out, np.asarray(x, dtype=np.float64), at, g, pan)

for e in EV['ev']:
    ty, at, d = e['type'], e['t'], e.get('d') or .6
    i = e.get('i', 0); pan = e.get('pan', ((i * 37) % 9 - 4) / 12)
    if ty == 'event': continue
    elif ty == 'spark': place(mx(tone(1318.5, 1.5, .45, .48), tone(2637, 1.0, .22, .12)), at, .58); place(shimmer(1.0, .45), at + .05, .36)
    elif ty == 'pop': place(pop(.6), at, .32, pan)
    elif ty == 'whoosh': place(air(d, 260, 5200, v=1), at, .52)
    elif ty == 'title': place(hit(.75), at, .44)
    elif ty == 'word': place(click(1.05, .85), at, .32)
    elif ty == 'slide': place(air(.45, 800, 4000, v=.5), at, .42)
    elif ty == 'swell': place(air(d, shape='reverse', v=.68), at, .42)
    elif ty == 'zip': place(sweep(420, 2400, d * .8, .28), at, .3)
    elif ty == 'blip': place(blip(i), at, .38, ((i % 4) - 1.5) / 5)
    elif ty == 'drop': place(drop(), at, .44)
    elif ty == 'shimmer': place(shimmer(d, .5), at, .3)
    elif ty == 'lock': place(lock(), at, .52)
    elif ty == 'open': place(hit(.65), at, .36); place(air(1.1, shape='fall', v=.55), at, .36)
    elif ty == 'sting': place(sting(), at, .54)
    elif ty == 'click': place(click(1.15, .92), at, .36)
    elif ty == 'tail': place(air(1.0, shape='fall', v=.28), at, .2)
    elif ty == 'type':
        for k in range(int(d / .085)):
            place(click(1.35 + .1 * (k % 3), .65), at + k * .085 + (k % 2) * .01, .16, -.12 + .06 * (k % 4))

os.makedirs(os.path.join(HERE, 'sfx'), exist_ok=True)
sf.write(os.path.join(HERE, 'sfx', 'sfx.wav'), out.astype(np.float32), SR, subtype='FLOAT')
print(f'sfx: {sum(1 for e in EV["ev"] if e["type"] != "event")} cues, peak {np.abs(out).max():.2f}')
