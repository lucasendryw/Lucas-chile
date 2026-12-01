# mix.py — narração original + efeitos sintetizados (sem trilha) → out/mix.wav
import json, os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
rng = np.random.default_rng(7)
ev = json.load(open(f'{HERE}/events.json'))
N = int(ev['dur'] * SR) + SR
voice, sr = sf.read(f'{HERE}/src/narracao.wav')
voice = voice if voice.ndim == 1 else voice.mean(1)
assert sr == SR

def T(d): return np.arange(int(d * SR)) / SR
def env(t, a=.005, r=.2): return np.minimum(1, t / a) * np.exp(-t / r)
def noise(d): return rng.standard_normal(int(d * SR))
def lp(x, k):  # passa-baixa de um polo
    y = np.empty_like(x); acc = 0.
    for i, v in enumerate(x): acc += k * (v - acc); y[i] = acc
    return y
def sweep(f0, f1, d, shape=np.sin):
    t = T(d); f = np.geomspace(f0, f1, len(t)); return shape(2 * np.pi * np.cumsum(f) / SR)

def sfx(kind):
    if kind == 'pop':
        t = T(.12); return sweep(900, 300, .12) * env(t, .002, .03)
    if kind == 'thud':
        t = T(.35); return (sweep(120, 45, .35) + .3 * lp(noise(.35), .05)) * env(t, .002, .09)
    if kind == 'portal':
        t = T(1.2); boom = sweep(70, 35, 1.2) * env(t, .01, .3)
        swirl = sweep(200, 1400, 1.2) * .25 * np.sin(t * 2 * np.pi * 7) ** 2 * np.minimum(1, t / .4) * np.exp(-t / .7)
        return boom + swirl + .2 * lp(noise(1.2), .08) * np.exp(-t / .3)
    if kind == 'portalClose':
        t = T(.5); return sweep(1200, 120, .5) * .4 * env(t, .01, .15) + sweep(90, 40, .5) * env(t, .005, .1)
    if kind == 'whoosh' or kind == 'swish':
        d = .45 if kind == 'whoosh' else .3; t = T(d); n = noise(d); k = np.linspace(.02, .3, len(t))
        y = np.empty_like(n); acc = 0.
        for i, v in enumerate(n): acc += k[i] * (v - acc); y[i] = acc
        return y * np.sin(np.pi * t / d) * 1.4
    if kind == 'sting':
        t = T(.7); return sum(np.sign(np.sin(2 * np.pi * f * t)) * .12 for f in (196, 233, 277)) * env(t, .005, .25)
    if kind == 'boing':
        t = T(.6); f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .003, .2)
    if kind == 'peep':
        t = T(.18); return sweep(2200, 3200, .18) * .5 * np.sin(np.pi * t / .18)
    if kind == 'poof':
        t = T(.5); return lp(noise(.5), .15) * env(t, .01, .12) * 1.2
    if kind == 'sparkle':
        out = np.zeros(int(.9 * SR))
        for i in range(8):
            t = T(.25); s = np.sin(2 * np.pi * (2000 + i * 400) * t) * env(t, .002, .06) * .3; o = int(i * .09 * SR); out[o:o + len(s)] += s[:len(out) - o]
        return out
    if kind == 'slip':
        t = T(.45); return sweep(400, 2400, .45, lambda p: np.sign(np.sin(p))) * .15 * env(t, .01, .3)
    if kind == 'crash' or kind == 'shatter':
        d = .8; t = T(d); n = noise(d)
        hi = n - lp(n, .3)
        out = hi * env(t, .001, .18) * 1.2
        for i in range(6):
            tt = T(.15); s = np.sin(2 * np.pi * rng.uniform(2500, 6000) * tt) * env(tt, .001, .03) * .3; o = int(rng.uniform(0, .4) * SR); out[o:o + len(s)] += s
        return out
    if kind == 'whirl':
        t = T(1.2); return lp(noise(1.2), .1) * (.5 + .5 * np.sin(2 * np.pi * 6 * t)) * np.sin(np.pi * t / 1.2) * 1.2
    if kind == 'gulp':
        t = T(.15); return sweep(500, 150, .15) * env(t, .005, .05) * .8
    if kind == 'gavel':
        t = T(.5); return (np.sin(2 * np.pi * 620 * t) * .5 + np.sin(2 * np.pi * 1450 * t) * .25 + lp(noise(.5), .4) * .6) * env(t, .001, .07)
    if kind == 'stamp':
        t = T(.5); return (sweep(160, 60, .5) + lp(noise(.5), .2) * .6) * env(t, .001, .08) * 1.2
    if kind == 'alarm':
        t = T(1.0); return np.sign(np.sin(2 * np.pi * np.where((t * 6).astype(int) % 2, 880, 660) * t)) * .12 * np.minimum(1, (1 - t) * 10)
    if kind == 'creak':
        t = T(.6); f = 120 + 40 * np.sin(2 * np.pi * 3 * t)
        return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * lp(noise(.6), .05) * 4 * np.sin(np.pi * t / .6)
    if kind == 'hohoho':
        out = np.zeros(int(.9 * SR))
        for i in range(3):
            t = T(.22); s = np.sin(2 * np.pi * 110 * t) * (1 + .5 * np.sin(2 * np.pi * 220 * t)) * np.sin(np.pi * t / .22) * .5; o = int(i * .28 * SR); out[o:o + len(s)] += s
        return out
    if kind == 'plane':
        t = T(2.4); return lp(noise(2.4), .06) * np.sin(np.pi * t / 2.4) * (1 + .3 * np.sin(2 * np.pi * 30 * t)) * 1.4
    if kind == 'step':
        t = T(.12); return lp(noise(.12), .3) * env(t, .001, .025) * 1.4
    if kind == 'chalk':
        out = np.zeros(int(.7 * SR))
        for i in range(5):
            t = T(.1); s = (noise(.1) - lp(noise(.1), .5)) * np.sin(np.pi * t / .1) * .5; o = int(i * .13 * SR); out[o:o + len(s)] += s
        return out
    if kind == 'ding':
        t = T(1.0); return (np.sin(2 * np.pi * 1760 * t) + .5 * np.sin(2 * np.pi * 2640 * t)) * env(t, .002, .35) * .5
    if kind == 'slam':
        t = T(.7); return (np.sin(2 * np.pi * 180 * t) * .6 + np.sin(2 * np.pi * 410 * t) * .4 + lp(noise(.7), .3) * .8) * env(t, .001, .16)
    if kind == 'siren':
        t = T(2.0); f = 650 + 250 * np.sign(np.sin(2 * np.pi * 1.5 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * .25 * np.minimum(1, (2 - t) * 3)
    if kind == 'chomp':
        t = T(.18); return (lp(noise(.18), .4) + np.sin(2 * np.pi * 220 * t) * .5) * env(t, .001, .04) * 1.2
    if kind == 'hic':
        t = T(.15); return sweep(500, 900, .15) * env(t, .003, .04) * .8
    if kind == 'whistle':
        t = T(1.6); f = 1400 + 300 * np.sin(2 * np.pi * 1.2 * t) + np.where(t > .8, 200, 0)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * .25 * np.sin(np.pi * t / 1.6)
    if kind == 'scratch':
        t = T(.3); return (noise(.3) - lp(noise(.3), .4)) * np.sin(np.pi * t / .3) * .7
    raise ValueError(kind)

fx = np.zeros(N)
for e in ev['ev']:
    s = sfx(e['type']) * e.get('gain', 1); o = int(e['t'] * SR)
    s = s[:N - o]; fx[o:o + len(s)] += s

# voz: leve compressão + equalização mínima; efeitos ~ −10 dB abaixo da voz
v = np.zeros(N); v[:len(voice)] = voice
rmsv = np.sqrt(np.mean(voice[np.abs(voice) > .01] ** 2))
fx *= rmsv * .35 / (np.sqrt(np.mean(fx[np.abs(fx) > 1e-3] ** 2)) + 1e-9)
# ducking: quando o narrador fala, os efeitos abaixam ~14 dB (ataque 20 ms, soltura 350 ms)
hop = SR // 100
fr = np.sqrt(np.convolve(v ** 2, np.ones(hop) / hop, 'same'))[::hop]
act = (20 * np.log10(fr + 1e-6) > 20 * np.log10(rmsv) - 18).astype(float)
g = np.empty_like(act); cur = 0.
for i, a_ in enumerate(act):
    k = .4 if a_ > cur else 1 - np.exp(-1 / 35)
    cur += (a_ - cur) * k; g[i] = cur
duck = 1 - .8 * np.interp(np.arange(N), np.arange(len(g)) * hop, g)
fx *= duck
print('ducking: efeitos abaixados em', round(float(np.mean(act)) * 100), '% do tempo')
# room tone (zumbido de lâmpada) muito baixo
t = np.arange(N) / SR
room = (np.sin(2 * np.pi * 120 * t) * .002 + lp(rng.standard_normal(N) * .004, .02))
mix = v * 1.12 + fx + room
mix /= max(1, np.max(np.abs(mix)) / .95)
os.makedirs(f'{HERE}/out', exist_ok=True)
sf.write(f'{HERE}/out/mix.wav', np.stack([mix, mix], 1), SR, subtype='PCM_24')
print('mix ok', len(mix) / SR)
