"""Synthesizes every sound in assets/audio (music loop, cafe ambience, sound effects).
Run:  python tools/make_audio.py      (needs numpy, scipy, and ffmpeg on PATH)
Everything is generated from code, so it's royalty-free and re-tweakable."""
import os, subprocess, shutil
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio')
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- helpers
def t_(dur): return np.arange(int(dur * SR)) / SR
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def filt(x, kind, f, order=2):
    sos = butter(order, f, btype=kind, fs=SR, output='sos'); return sosfilt(sos, x, axis=0)
def env(n, a=0.005, r=0.05):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def noise(dur): return rng.uniform(-1, 1, int(dur * SR))
def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[:j - i]
def norm(x, peak=0.9):
    m = np.max(np.abs(x)); return x * (peak / m) if m > 0 else x
def bell(f, dur, partials=((1, 1, 1.0), (2.76, .5, 1.6), (5.4, .25, 2.4), (8.93, .12, 3.5)), decay=3.0):
    t = t_(dur); y = np.zeros_like(t)
    for ratio, amp, dk in partials: y += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * decay * dk)
    return y * env(len(t), .001, .02)

def save(name, x, stereo=False):
    x = np.clip(x, -1, 1)
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, name + '.wav'); mp3 = os.path.join(OUT, name + '.mp3')
    wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    ff = shutil.which('ffmpeg')
    if ff:
        subprocess.run([ff, '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', '3', mp3], check=True)
        os.remove(wav)
    print('wrote', name)

# ---------------------------------------------------------------- sound effects
def sfx():
    # wooden tap
    t = t_(.09); x = np.sin(2 * np.pi * 1500 * t) * np.exp(-t * 90) * .6 + filt(noise(.09), 'bandpass', [1500, 5000]) * np.exp(-t * 140)
    save('click', norm(x, .6))

    # shop door bell: a little jingle of three struck bells
    x = np.zeros(int(1.6 * SR))
    for i, (f, at) in enumerate([(2093, 0), (2637, .07), (2349, .16), (2093, .3), (2637, .38)]):
        place(x, bell(f * rng.uniform(.99, 1.01), 1.2, decay=2.2) * (1 - i * .12), at)
    save('door_bell', norm(x, .55))

    # counter service bell (serve)
    x = bell(2350, 1.8, ((1, 1, 1.0), (2.32, .45, 1.5), (4.25, .2, 2.2), (6.63, .08, 3)), decay=1.7)
    x[:300] += filt(noise(300 / SR), 'highpass', 3000) * .4
    save('serve_bell', norm(x, .6))

    # coffee grinder: motor whine + crunching beans
    d = 1.3; t = t_(d)
    motor = sum(np.sin(2 * np.pi * 140 * k * t + k) / k for k in range(1, 12))
    motor = filt(motor, 'lowpass', 1800) * (1 + .15 * np.sin(2 * np.pi * 9 * t))
    grains = np.zeros(len(t)); idx = rng.integers(0, len(t), 900); grains[idx] = rng.uniform(-1, 1, 900)
    grains = filt(grains, 'bandpass', [1800, 7000]) * 6
    x = (motor * .5 + grains + filt(noise(d), 'bandpass', [400, 1500]) * .2) * env(len(t), .08, .25)
    save('grinder', norm(x, .5))

    # espresso: pump buzz, then a gurgling hiss
    d = 1.7; t = t_(d)
    pump = filt(np.sign(np.sin(2 * np.pi * 50 * t)), 'lowpass', 400) * .35
    gurg = filt(noise(d), 'bandpass', [700, 2400]) * (.6 + .4 * np.abs(np.sin(2 * np.pi * rng.uniform(5, 9) * t + np.cumsum(rng.normal(0, .02, len(t))))))
    x = (pump + gurg * np.clip((t - .25) * 3, 0, 1)) * env(len(t), .05, .35)
    save('espresso', norm(x, .45))

    # steam wand: airy hiss with a faint whistle
    d = 1.5; t = t_(d)
    hiss = filt(noise(d), 'bandpass', [2500, 9000])
    whistle = np.sin(2 * np.pi * (1900 + 300 * t) * t) * .06
    x = (hiss * (.8 + .2 * np.sin(2 * np.pi * 13 * t)) + whistle) * env(len(t), .06, .4)
    save('steam', norm(x, .35))

    # pouring: bubbly trickle
    d = .8; t = t_(d); x = filt(noise(d), 'bandpass', [600, 2200]) * .25
    for at in np.sort(rng.uniform(0, .65, 26)):
        bt = t_(.04); f0 = rng.uniform(500, 1300)
        place(x, np.sin(2 * np.pi * f0 * (1 + 6 * bt) * bt) * np.exp(-bt * 70) * rng.uniform(.3, .8), at)
    save('pour', norm(x * env(len(x), .03, .2), .45))

    # ice clinks
    x = np.zeros(int(.6 * SR))
    for at in (0, .09, .2):
        place(x, bell(rng.uniform(2800, 3400), .25, ((1, 1, 1), (1.6, .6, 1.3), (2.4, .4, 1.8)), decay=22) * rng.uniform(.6, 1), at)
    save('ice', norm(x, .45))

    # station ready: soft two-note chime
    x = np.zeros(int(1.1 * SR))
    place(x, bell(midi(88), .9, ((1, 1, 1), (2, .3, 1.5), (3, .1, 2)), decay=4), 0)
    place(x, bell(midi(95), .9, ((1, 1, 1), (2, .3, 1.5), (3, .1, 2)), decay=4) * .8, .11)
    save('ready_ding', norm(x, .45))

    # cash register: drawer thunk + ching
    x = np.zeros(int(1.0 * SR)); tt = t_(.08)
    place(x, np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 40) + filt(noise(.08), 'bandpass', [800, 3000]) * np.exp(-tt * 60) * .5, 0)
    place(x, bell(2700, .9, ((1, 1, 1), (1.5, .7, 1.2), (2.02, .5, 1.6), (3.1, .3, 2.2)), decay=4), .07)
    save('cash', norm(x, .5))

    # happy customer: marimba arpeggio
    def marimba(f, d=.4):
        t = t_(d); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 9) * env(len(t), .002, .05)
    x = np.zeros(int(.9 * SR))
    for i, n in enumerate((72, 76, 79, 84)): place(x, marimba(midi(n)) * (.8 + i * .05), i * .075)
    save('happy', norm(x, .5))

    # fail: soft muted "wah-wah"
    x = np.zeros(int(.9 * SR))
    for i, (f, d) in enumerate(((330, .28), (294, .5))):
        t = t_(d); saw = 2 * ((f * t) % 1) - 1
        place(x, filt(saw, 'lowpass', 900) * env(len(t), .03, .15) * (1 - .3 * i), i * .26)
    save('fail', norm(x, .4))

    # day end: music-box phrase
    def mbox(f, d=1.0):
        t = t_(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 3.02 * t) * np.exp(-t * 6)) * np.exp(-t * 3.5) * env(len(t), .001, .1)
    x = np.zeros(int(3.2 * SR))
    for i, n in enumerate((84, 81, 79, 77, 79, 81, 77, 72)): place(x, mbox(midi(n)) * .8, i * .26 + (.12 if i == 7 else 0))
    save('day_end', norm(x, .5))

    # paper page turn
    d = .32; t = t_(d); sweep = np.zeros(len(t))
    for k, f in enumerate(np.linspace(1500, 5000, 6)): sweep += filt(noise(d), 'bandpass', [f, f * 1.4]) * np.exp(-((t - .04 * k - .05) ** 2) / .004)
    save('page', norm(sweep * env(len(t), .01, .08), .35))

# ---------------------------------------------------------------- cafe ambience (seamless loop)
def ambience():
    L = 40; tail = 3; d = L + tail; t = t_(d)
    room = filt(np.cumsum(rng.normal(0, 1, len(t))), 'highpass', 60)  # brown-ish rumble
    room = filt(room / np.max(np.abs(room)), 'lowpass', 600) * .5
    murmur = np.zeros(len(t))
    # many overlapping "voices": noise through moving formant bands with syllable-rate AM
    for v in range(10):
        n = filt(noise(d), 'bandpass', [rng.uniform(250, 400), rng.uniform(900, 1600)])
        rate = rng.uniform(2.5, 4.5)
        syll = np.clip(np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)) + .3 * np.sin(2 * np.pi * rate * 1.7 * t), 0, None)
        phrase = np.clip(np.sin(2 * np.pi * rng.uniform(.05, .15) * t + rng.uniform(0, 6)), 0, None) ** .7
        murmur += n * syll * phrase * rng.uniform(.4, 1)
    murmur = filt(murmur, 'lowpass', 1400)
    x = room * .4 + murmur / np.max(np.abs(murmur)) * .6
    # occasional cups and spoons
    for at in rng.uniform(1, L, 14):
        place(x, bell(rng.uniform(1800, 3200), .5, ((1, 1, 1), (2.4, .5, 1.5), (4.1, .2, 2)), decay=12) * rng.uniform(.08, .2), at)
    out = x[:L * SR].copy(); out[:tail * SR] += x[L * SR:] * np.linspace(1, 0, tail * SR)  # wrap the tail for a seamless loop
    out[:tail * SR] *= np.linspace(.6, 1, tail * SR) ** .3
    save('cafe_ambience', norm(out, .5))

# ---------------------------------------------------------------- music: cozy lo-fi jazz loop
def music():
    bpm = 76; beat = 60 / bpm; bars = 16; L = bars * 4 * beat; tail = 3
    N = int((L + tail) * SR); keys = np.zeros(N); bass = np.zeros(N); drums = np.zeros(N); mel = np.zeros(N)
    sw = lambda b: b + (beat * 0.18 if (round(b / beat * 2) % 2) else 0)   # swing the off-beats

    def epiano(f, d, vel):
        t = t_(d + .6)
        mod = np.sin(2 * np.pi * f * t) * 1.6 * np.exp(-t * 4)
        y = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 1.1) + .05 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 18)
        rel = np.ones(len(t)); k = int(d * SR); rel[k:] = np.exp(-np.arange(len(t) - k) / SR * 9)
        return y * rel * env(len(t), .004, .02) * vel
    def bassnote(f, d):
        t = t_(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 1.8) * env(len(t), .01, .08)
    def vib(f, d):
        t = t_(d + .8); return (np.sin(2 * np.pi * f * t) + .15 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 8)) * np.exp(-t * 2.2) * (1 + .25 * np.sin(2 * np.pi * 5.5 * t)) * env(len(t), .003, .1)

    # (bass root, chord voicing)  ii-V-I-vi in F, then IV-iii-ii-V
    prog = [(43, (58, 62, 65, 69)), (36, (58, 64, 69)), (41, (57, 60, 64, 67)), (38, (53, 57, 60, 64)),
            (46, (57, 62, 65)), (45, (55, 60, 64)), (43, (53, 58, 62)), (36, (58, 65, 67))]
    comp = [[(0, 1.6, .5), (2.5, .9, .35)], [(0, 1.2, .5), (1.5, .4, .3), (3.5, .6, .3)], [(0, 3.5, .5)], [(0, 1.6, .5), (2.5, 1.2, .35)]]
    for b in range(bars):
        root, ch = prog[b % 8]; nxt = prog[(b + 1) % 8][0]; t0 = b * 4 * beat
        for (pos, dur, vel) in comp[b % 4]:
            for i, n in enumerate(ch):
                place(keys, epiano(midi(n), dur * beat, vel * rng.uniform(.85, 1)), t0 + sw(pos * beat) + i * .012)
        for pos, n in ((0, root), (2, root + 7 if root + 7 < 50 else root - 5), (3, nxt + (1 if nxt < root else -1))):
            place(bass, bassnote(midi(n), beat * .95), t0 + pos * beat)
        if b % 4 == 3: place(bass, bassnote(midi(root + 3), beat * .45), t0 + sw(3.5 * beat))
        # drums: soft kick, brushed snare, swung hats
        for pos in (0, 2.5 if b % 2 else 2):
            kt = t_(.35); ph = 2 * np.pi * np.cumsum(48 + 70 * np.exp(-kt * 35)) / SR
            place(drums, np.sin(ph) * np.exp(-kt * 9) * .9, t0 + sw(pos * beat))
        for pos in (1, 3):
            st = t_(.35); place(drums, filt(noise(.35), 'bandpass', [1200, 6000]) * np.exp(-st * 11) * .35, t0 + pos * beat)
        for e in range(8):
            ht = t_(.06); place(drums, filt(noise(.06), 'highpass', 7000) * np.exp(-ht * 60) * (.16 if e % 2 else .1), t0 + sw(e * beat / 2))
    # vibraphone melody on the second half (pentatonic, gently seeded)
    pent = [72, 74, 77, 79, 81, 84]
    for b in range(8, bars):
        t0 = b * 4 * beat; cur = rng.integers(1, 5)
        for pos in sorted(rng.choice([0, 1, 1.5, 2, 2.5, 3, 3.5], size=rng.integers(2, 4), replace=False)):
            cur = int(np.clip(cur + rng.integers(-2, 3), 0, len(pent) - 1))
            place(mel, vib(midi(pent[cur]), beat * .8) * .35, t0 + sw(pos * beat))

    def wrap(x):
        n = int(L * SR); out = x[:n].copy(); out[:N - n] += x[n:]; return out
    keys, bass, drums, mel = map(wrap, (keys, bass, drums, mel))
    n = len(keys)
    crackle = np.zeros(n); idx = rng.integers(0, n, int(L * 9)); crackle[idx] = rng.uniform(-1, 1, len(idx)) ** 3
    crackle = filt(crackle, 'bandpass', [1000, 8000]) * .5 + filt(rng.normal(0, 1, n), 'bandpass', [300, 4000]) * .01
    delay = int(.014 * SR)
    left = keys * .55 + bass * .5 + drums * .45 + mel * .9
    right = np.roll(keys, delay) * .55 + bass * .5 + drums * .45 + np.roll(mel, delay * 2) * .9
    mix = np.stack([left, right], 1)
    mix = filt(mix, 'lowpass', 6500)
    mix = np.tanh(mix / np.max(np.abs(mix)) * 1.3) / np.tanh(1.3)
    mix += crackle[:, None] * .15
    save('music_loop', norm(mix, .85))

if __name__ == '__main__':
    sfx(); ambience(); music()
