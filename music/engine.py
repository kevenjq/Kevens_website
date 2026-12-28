"""The band. Turns a song sheet (a dict, see SHEET.md) into sound.

Time is counted in sixteenths. 168 beats a minute at 44100 Hz make a beat exactly 15750 samples, so every bar starts on a whole sample.
Instruments: FluidR3 GM and MuseScore General (both MIT licence), played by FluidSynth; chip voices and pads are made here.
"""

import bisect
import os
import subprocess
import tempfile
import warnings
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.io import wavfile

SR = 44100
BPM = 168
BEAT = 15750
S16 = BEAT / 4  # samples in a sixteenth
BAR = 4 * BEAT
FLUID = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
MUSE = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
TMP = os.environ.get('BAND_TMP') or tempfile.gettempdir()

NAMES = {
    'C': 0,
    'C#': 1,
    'Db': 1,
    'D': 2,
    'D#': 3,
    'Eb': 3,
    'E': 4,
    'F': 5,
    'F#': 6,
    'Gb': 6,
    'G': 7,
    'G#': 8,
    'Ab': 8,
    'A': 9,
    'A#': 10,
    'Bb': 10,
    'B': 11,
}


def midi(name):
    """'E4' -> 64"""
    k = name.rstrip('0123456789-')
    return NAMES[k] + 12 * (int(name[len(k) :]) + 1)


# ---------- chords the way they lie under the fingers in open position ----------
SHAPES = {
    'Em': [40, 47, 52, 55, 59, 64],
    'Am': [45, 52, 57, 60, 64],
    'C': [48, 52, 55, 60, 64],
    'D': [50, 57, 62, 66],
    'G': [43, 47, 50, 55, 59, 67],
    'F': [41, 48, 53, 57, 60, 65],
    'E': [40, 47, 52, 56, 59, 64],
    'Dm': [50, 57, 62, 65],
    'Bm': [47, 54, 59, 62, 66],
    'B7': [47, 51, 57, 59, 66],
    'Em7': [40, 47, 50, 55, 59, 64],
    'Am7': [45, 52, 55, 60, 64],
    'Cadd9': [48, 52, 55, 62, 64],
    'Asus2': [45, 52, 57, 59, 64],
    'Dsus2': [50, 57, 62, 64],
    'Dsus4': [50, 57, 62, 67],
    'Em9': [40, 47, 52, 55, 59, 66],
    'Fmaj7': [41, 48, 53, 57, 60, 64],
}
ROOT = {k: NAMES[k[0]] for k in SHAPES}
BASS = {0: 36, 2: 38, 4: 28, 5: 29, 7: 31, 9: 33, 11: 35}  # the note the bass plays for each root


def tones(ch):
    return sorted({n % 12 for n in SHAPES[ch]})


# ---------- a MIDI file and FluidSynth ----------
def _var(n):
    o = [n & 127]
    n >>= 7
    while n:
        o.append((n & 127) | 128)
        n >>= 7
    return bytes(reversed(o))


def write_midi(path, notes, program, bank=0, drums=False, cc=(), bends=()):
    """notes: (start, length, key, velocity 0..1) in sixteenths"""
    ch = 9 if drums else 0
    ev = []
    for t, d, k, v in notes:
        a, b = max(0, round(t * 240)), max(1, round((t + d) * 240))
        ev.append((a, 1, bytes([0x90 | ch, int(k), max(1, min(127, round(v * 127)))])))
        ev.append((max(a + 1, b), 0, bytes([0x80 | ch, int(k), 64])))
    for t, c, v in cc:
        ev.append((max(0, round(t * 240)), 2, bytes([0xB0 | ch, c, max(0, min(127, round(v)))])))
    for t, semis in bends:  # the bend range is set to two semitones each way
        x = max(0, min(16383, round(8192 + semis / 2 * 8191)))
        ev.append((max(0, round(t * 240)), 2, bytes([0xE0 | ch, x & 127, x >> 7])))
    ev.sort(key=lambda e: (e[0], e[1]))
    head = b'\x00\xff\x51\x03' + (round(6e7 / BPM)).to_bytes(3, 'big')
    head += b'\x00' + bytes([0xB0 | ch, 0, bank if not drums else 0]) + b'\x00' + bytes([0xC0 | ch, program])
    head += b''.join(b'\x00' + bytes([0xB0 | ch, c, v]) for c, v in ((7, 127), (10, 64), (11, 127), (91, 0), (93, 0), (101, 0), (100, 0), (6, 2)))
    body, last = bytearray(head), 0
    for t, _, m in ev:
        body += _var(t - last) + m
        last = t
    body += _var(1) + b'\xff\x2f\x00'
    with open(path, 'wb') as f:
        f.write(b'MThd' + (6).to_bytes(4, 'big') + (0).to_bytes(2, 'big') + (1).to_bytes(2, 'big') + (960).to_bytes(2, 'big'))
        f.write(b'MTrk' + len(body).to_bytes(4, 'big') + bytes(body))


def play(notes, program, length, bank=0, sf=FLUID, drums=False, cc=(), bends=()):
    """-> float32 (length, 2)"""
    out = np.zeros((length, 2), np.float32)
    if not notes:
        return out
    with tempfile.TemporaryDirectory(dir=TMP) as d:
        write_midi(d + '/a.mid', notes, program, bank, drums, cc, bends)
        subprocess.run(
            [
                'fluidsynth',
                '-ni',
                '-q',
                '-R',
                '0',
                '-C',
                '0',
                '-g',
                '0.6',
                '-r',
                str(SR),
                '-o',
                'synth.polyphony=256',
                '-o',
                'synth.midi-bank-select=gs',
                '-T',
                'wav',
                '-O',
                'float',
                '-F',
                d + '/a.wav',
                sf,
                d + '/a.mid',
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            _, x = wavfile.read(d + '/a.wav')
    n = min(length, len(x))
    out[:n] = x[:n]
    return out


# ---------- filters and effects ----------
def biquad(kind, f, q=0.707, gain=0.0):
    a = 10 ** (gain / 40)
    w = 2 * np.pi * min(f, SR * 0.49) / SR
    c, s = np.cos(w), np.sin(w)
    al = s / (2 * q)
    if kind == 'lp':
        b, d = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'hp':
        b, d = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'peak':
        b, d = [1 + al * a, -2 * c, 1 - al * a], [1 + al / a, -2 * c, 1 - al / a]
    elif kind == 'low':
        r = 2 * np.sqrt(a) * al
        b = [a * ((a + 1) - (a - 1) * c + r), 2 * a * ((a - 1) - (a + 1) * c), a * ((a + 1) - (a - 1) * c - r)]
        d = [(a + 1) + (a - 1) * c + r, -2 * ((a - 1) + (a + 1) * c), (a + 1) + (a - 1) * c - r]
    else:
        r = 2 * np.sqrt(a) * al
        b = [a * ((a + 1) + (a - 1) * c + r), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - r)]
        d = [(a + 1) - (a - 1) * c + r, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - r]
    return np.array([[b[0] / d[0], b[1] / d[0], b[2] / d[0], 1, d[1] / d[0], d[2] / d[0]]])


def eq(x, *bands):
    """bands: (kind, frequency, q, gain)"""
    sos = np.vstack([biquad(k, f, q, g) for k, f, q, g in bands])
    return signal.sosfilt(sos, x, axis=0).astype(np.float32)


def lp(x, f, q=0.707):
    return eq(x, ('lp', f, q, 0))


def hp(x, f, q=0.707):
    return eq(x, ('hp', f, q, 0))


def smooth_env(x, attack, release):
    """envelope of a mono signal, in blocks of 32 samples: quick up, slow down"""
    B = 32
    n = len(x) // B
    e = np.abs(x[: n * B]).reshape(n, B).max(1)
    e = maximum_filter1d(e, max(1, int(attack * SR / B) | 1))
    a = np.exp(-B / (release * SR))
    r = signal.lfilter([1 - a], [1, -a], e)
    e = np.maximum(e * 0.6 + r * 0.4, r)
    return np.interp(np.arange(len(x)), np.arange(n) * B + B / 2, e).astype(np.float32)


def comp(x, thresh, ratio, attack=0.005, release=0.12, makeup=0.0, mix=1.0):
    e = 20 * np.log10(smooth_env(x.mean(1) if x.ndim == 2 else x, attack, release) + 1e-7)
    g = 10 ** ((-np.maximum(0, e - thresh) * (1 - 1 / ratio) + makeup) / 20)
    y = x * (g[:, None] if x.ndim == 2 else g)
    return (y * mix + x * (1 - mix)).astype(np.float32)


def limiter(x, ceiling=0.89, look=0.004, release=0.09):
    n = int(look * SR) | 1
    peak = np.maximum(np.abs(x).max(1), 1e-9)
    need = np.minimum(1, ceiling / maximum_filter1d(peak, 2 * n + 1))
    a = np.exp(-1 / (release * SR))
    # the gain falls at once and comes back slowly
    r = 1 - signal.lfilter([1 - a], [1, -a], 1 - need)
    g = uniform_filter1d(np.minimum(need, r), n)
    return (x * np.minimum(g, 1)[:, None]).astype(np.float32)


_rooms = {}


def room(seconds, dark=5200, pre=0.012, seed=1):
    """a room as an impulse response: a few early echoes, then noise that dies away, the high tones first"""
    key = (seconds, dark, pre, seed)
    if key not in _rooms:
        r = np.random.default_rng(seed)
        n = int(seconds * 1.25 * SR)
        t = np.arange(n) / SR
        x = r.standard_normal((n, 2)).astype(np.float32)
        bright = lp(x, dark) * np.exp(-6.9 * t / (seconds * 0.6))[:, None]
        body = lp(x, dark * 0.28) * np.exp(-6.9 * t / seconds)[:, None] * 1.5
        ir = bright + body
        ir[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]
        for _ in range(9):
            i = int(r.uniform(0.004, 0.05) * SR)
            ir[i] += r.uniform(-1, 1, 2) * 5
        ir = hp(np.vstack([np.zeros((int(pre * SR), 2), np.float32), ir]), 180)
        _rooms[key] = (ir / np.sqrt((ir**2).sum(0).mean())).astype(np.float32)
    return _rooms[key]


def reverb(x, seconds=1.5, **k):
    ir = room(seconds, **k)
    return np.stack([signal.oaconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1).astype(np.float32)


def echo(x, sixteenths, feedback=0.38, tone=3200, taps=6):
    """a ping-pong delay in time with the music"""
    d = round(sixteenths * S16)
    out = np.zeros_like(x)
    m = lp(hp(x.mean(1), 260), tone)
    for i in range(1, taps + 1):
        if i * d >= len(x):
            break
        out[i * d :, (i + 1) % 2] += m[: len(x) - i * d] * feedback**i * 1.0
        out[i * d :, i % 2] += m[: len(x) - i * d] * feedback**i * 0.35
        m = lp(m, tone)
    return out


def amp(x, drive=6.0, tight=130, bite=2.5, dark=4600):
    """a small valve amplifier and its cabinet"""
    m = x.mean(1) if x.ndim == 2 else x
    m = eq(m, ('hp', tight, 0.8, 0), ('peak', 850, 0.7, 5), ('high', 3000, 0.7, 3))
    m = m / (np.sqrt(np.mean(m**2)) + 1e-9) * 0.1
    up = signal.resample_poly(m, 2, 1)
    y = np.tanh(up * drive * 2.2 + 0.12) - np.tanh(0.12)
    y = np.tanh(y * 1.4)
    y = signal.resample_poly(y, 1, 2)[: len(m)]
    return eq(
        y,
        ('hp', 85, 0.8, 0),
        ('peak', 130, 1.1, 2),
        ('peak', 420, 1.0, -3.5),
        ('peak', 2700, 1.1, bite),
        ('lp', dark, 0.8, 0),
        ('lp', dark * 1.15, 0.7, 0),
    )


def pan(m, p):
    """p: -1 left .. 1 right"""
    a = (p + 1) * np.pi / 4
    m = m.mean(1) if m.ndim == 2 else m
    return np.stack([m * np.cos(a), m * np.sin(a)], 1).astype(np.float32) * 1.19


# ---------- loudness ----------
def loudness(x):
    """integrated loudness (ITU-R BS.1770 with its gates), in LUFS"""
    k = eq(x, ('high', 1500, 0.707, 4.0), ('hp', 38, 0.5, 0))
    B = int(0.4 * SR)
    n = len(k) // (B // 4) - 3
    if n < 1:
        return -99.0
    p = np.add.reduceat((k**2).sum(1), np.arange(0, (n + 3) * (B // 4), B // 4))[: n + 3]
    b = (p[:-3] + p[1:-2] + p[2:-1] + p[3:]) / B
    l = -0.691 + 10 * np.log10(b + 1e-12)
    g = b[l > -70]
    if not len(g):
        return -99.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10
    g = b[(l > -70) & (l > rel)]
    return float(-0.691 + 10 * np.log10(g.mean()))


def level(x, target):
    """bring a track to a loudness, measured where it plays"""
    l = loudness(x)
    return x if l < -80 else (x * 10 ** ((target - l) / 20)).astype(np.float32)


# ---------- chip voices ----------
_waves = {}


def pulse_table(duty, harmonics):
    key = (duty, harmonics)
    if key not in _waves:
        p = np.arange(2048) / 2048
        w = sum(np.sin(np.pi * h * duty) / h * np.cos(2 * np.pi * h * (p - duty / 2)) for h in range(1, harmonics + 1)) * 2 / np.pi
        _waves[key] = np.append(w, w[0]).astype(np.float32)
    return _waves[key]


def chip(notes, length, duty=0.25, vib=0.0, glide=0.0, attack=0.003, release=0.05, sustain=0.75, decay=0.12, tri=False, wide=0.0):
    out = np.zeros(length + SR, np.float32)
    last = None
    for t, d, k, v in notes:
        a = max(0, int(round(t * S16)))
        n = int(d * S16) + int(release * SR)
        if a >= length or n < 8:
            continue
        i = np.arange(n) / SR
        f = 440 * 2 ** ((k - 69) / 12)
        ff = np.full(n, f)
        if glide and last and abs(last[1] - a) < 0.03 * SR:
            ff = f * 2 ** ((last[0] - k) / 12 * np.exp(-i / glide))
        if vib:
            ff = ff * 2 ** (vib / 12 * np.sin(2 * np.pi * 5.4 * i) * np.clip((i - 0.16) / 0.25, 0, 1))
        ph = np.cumsum(ff) / SR + wide
        if tri:
            w = pulse_table(0.5, max(1, min(12, int(9000 / f))))
            y = signal.sosfilt(biquad('lp', min(9000, f * 2.2)), np.interp(ph % 1 * 2048, np.arange(2049), w))
        else:
            y = np.interp(ph % 1 * 2048, np.arange(2049), pulse_table(duty, max(2, min(60, int(13000 / f)))))
        env = np.minimum(1, i / attack) * (sustain + (1 - sustain) * np.exp(-i / decay))
        off = int(d * S16)
        env[off:] *= np.exp(-(i[off:] - i[off]) / (release / 3)) if off < n else 1
        out[a : a + n] += (y * env * v).astype(np.float32)[: len(out) - a]
        last = (k, a + off)
    return out[:length]


def pad(chords, length, bright=1100, seed=3):
    """soft detuned saws under everything"""
    r = np.random.default_rng(seed)
    out = np.zeros((length + SR, 2), np.float32)
    for t, d, ch in chords:
        a, n = int(t * S16), int(d * S16) + int(0.5 * SR)
        i = np.arange(n) / SR
        env = np.minimum(1, i / 0.35) * np.minimum(1, np.maximum(0, (n / SR - i) / 0.5))
        for k in [x + (12 if x < 52 else 0) for x in SHAPES[ch][1:5]]:
            for c in (0, 1):
                f = 440 * 2 ** ((k - 69 + r.uniform(-0.07, 0.07)) / 12)
                h = min(24, int(6000 / f))
                y = sum(np.sin(2 * np.pi * f * m * i + r.uniform(0, 6.28)) / m**1.25 for m in range(1, h + 1))
                e = min(len(out), a + n)
                out[a:e, c] += (y * env).astype(np.float32)[: e - a] * 0.1
    return lp(hp(out[:length], 190), bright)


# ---------- patterns ----------
HIT = {'.': 0, 'o': 0.42, 'x': 0.72, 'X': 0.94}
KIT = {'K': 36, 'S': 38, 'R': 37, 'H': 42, 'P': 44, 'O': 46, 'D': 51, 'B': 53, 'C': 49, 'T': 54, 'G': 39, '1': 50, '2': 47, '3': 43, '4': 41}
# two bars each, in eighths; a sixteenth later than a step is written with the small letter lines (k, s, h)
GROOVES = {
    'none': {},
    'hats': {'P': 'x.x.x.x.x.x.x.x.'},
    'half': {'K': 'X..x....X.x..x..', 'S': '....X.......X...', 'H': 'x.o.x.o.x.o.x.o.', 'O': '..............x.'},
    'half2': {'K': 'X.....x.X..x....', 'S': '....X.......X...', 'H': 'xoxoxoxoxoxoxoxo', 's': '...........o....'},
    'lofi': {'K': 'X..x..x.X.....x.', 'R': '....x.......x...', 'H': 'x.xox.xox.xox.xo'},
    'drive': {'K': 'X...x..xX...x...', 'S': '..X...X...X...X.', 'H': 'xoxoxoxoxoxoxoxo'},
    'drive2': {'K': 'X..xx...X..xx.x.', 'S': '..X...X...X...X.', 'D': 'xoxoxoxoxoxoxoxo', 'B': 'x...x...x...x...'},
    'four': {'K': 'X.X.X.X.X.X.X.X.', 'S': '..X...X...X...X.', 'O': '.x.x.x.x.x.x.x.x'},
    'gallop': {'K': 'X.x.X.x.X.x.X.xx', 'k': '...o...o...o...o', 'S': '..X...X...X...X.', 'H': 'x.x.x.x.x.x.x.x.'},
    'toms': {'K': 'X...X...X...X...', '3': '..x..x.x..x..x..', '4': 'x..x....x..x....', '2': '......x.......xx', 'P': 'x.x.x.x.x.x.x.x.'},
    'train': {'K': 'X...X...X...X...', 'S': 'oxXooxXooxXooxXo', 's': 'oo.ooo.ooo.ooo.o', 'P': '.x.x.x.x.x.x.x.x'},
}
FILLS = {  # the last bar before something new, in sixteenths
    'snare': {'S': 'x.x.x.x.xoxoXxXx', 'K': 'X...X...X...X...'},
    'toms': {'1': 'XxX.............', '2': '....XxX.........', '3': '........XxX.....', '4': '............XxXX', 'K': 'X...X...X...X...'},
    'short': {'K': 'X...x...........', 'S': '....X.....x.XxXx', 'H': 'x.x.x.x.........'},
    'stop': {'K': 'X...............', 'S': 'X...............', 'C': 'X...............'},
    'lift': {'S': 'o.o.o.o.x.x.X.X.', 'T': 'x.x.x.x.x.x.x.x.', 'K': 'X.......X.......'},
}
STRUMS = {  # one bar in eighths: D down, U up, d and u lighter, x a muted stroke
    'long': 'D.......',
    'slow': 'D...d...',
    'pop': 'D.dU.uDU',
    'folk': 'D..uD.dU',
    'rock': 'D.D.DUDU',
    'push': 'D..D..Du',
    'chop': 'D.xuD.xu',
    'run': 'DudUDudU',
}
PICKS = {  # one bar in eighths: which string, counted from the lowest one that sounds; one more note may ring along (3+5)
    'roll': [0, 2, 3, 4, 5, 4, 3, 2],
    'travis': [0, 4, 2, 3, 1, 4, 2, 3],
    'fall': [0, 5, 4, 3, 2, 3, 4, 5],
    'broad': [0, 2, 4, 2, 5, 2, 4, 2],
    'six': [0, 2, 3, 4, 2, 3, 4, 5],
    'harp': [0, 1, 2, 3, 4, 5, 4, 3],
}
CHUGS = {  # palm-muted power chords, one bar in eighths; X rings, x is muted
    'eighths': 'xxxxxxxx',
    'gallop': 'X.xxX.xx',
    'gaps': 'X..x..X.',
    'accents': 'XxxXxxXx',
    'open': 'X.......',
    'half': 'X...X.x.',
}
ARPS = {  # chip arpeggio in sixteenths: which tone of the chord
    'up': [0, 1, 2, 3],
    'updown': [0, 1, 2, 3, 2, 1],
    'jump': [0, 2, 1, 3],
    'octaves': [0, 3, 0, 2, 0, 3, 1, 2],
    'slow': [0, None, 1, None, 2, None, 3, None],
}
VOICES = ('chip', 'soft', 'od', 'clean', 'steel', 'bell', 'twin')


def parse_melody(text):
    """'E5:3 G5:1 | r:2 A5:2 ...' lengths in eighths -> [(start, length, key)] in sixteenths, and the length in eighths of each bar"""
    out, t, bars = [], 0.0, []
    for bar in text.split('|'):
        n = 0.0
        for w in bar.split():
            name, d = w.split(':')
            d = float(d)
            if name != 'r':
                out.append((t * 2, d * 2, midi(name)))
            t += d
            n += d
        bars.append(n)
    return out, bars


def chords_of(section):
    """[(start, length, chord)] in sixteenths; a word is two bars, 'C/D' gives each one bar"""
    out, t = [], 0
    for w in section['chords'].split():
        parts = w.split('/')
        for c in parts:
            n = 32 / len(parts)
            out.append((t, n, c))
            t += n
    return out


def sweeten(x, notes, chords, depth=12.0, warm=3.0):
    """The electric guitars of the sound fonts ring with a loud fifth overtone, two octaves and a third above the note: over E minor that is
    a G sharp. Where that tone does not belong to the chord it is turned down while its note sounds, and the note itself comes forward."""
    n, hop = 8192, 2048
    m = x if x.ndim == 2 else x[:, None]
    f, t, z = signal.stft(m.T, SR, nperseg=n, noverlap=n - hop)
    gain = np.ones(z.shape[1:], np.float32)
    low = 10 ** (-depth / 20)
    starts = [c[0] for c in chords]
    for a, d, k, _ in notes:
        h = 440 * 2 ** ((k - 69) / 12)
        for part in (5, 10):
            q = h * part
            if q > 6000:
                continue
            i, j = np.searchsorted(f, [q * 0.972, q * 1.028])
            i, j = max(0, i - 1), j + 1
            u, v = np.searchsorted(t, [a * S16 / SR - 0.05, (a + d) * S16 / SR + 0.25])
            for w in range(u, min(v + 1, len(t))):
                c = chords[max(0, bisect.bisect_right(starts, t[w] * SR / S16 + 0.5) - 1)][2]
                if round(12 * np.log2(q / 440) + 69) % 12 not in tones(c):
                    gain[i:j, w] = low
    gain = uniform_filter1d(gain, 3, axis=1)
    _, y = signal.istft(z * gain, SR, nperseg=n, noverlap=n - hop)
    y = y.T[: len(m)].astype(np.float32)
    y = np.pad(y, ((0, len(m) - len(y)), (0, 0)))
    y = eq(y, ('low', 420, 0.7, warm), ('high', 2600, 0.7, -2.0))
    return y if x.ndim == 2 else y[:, 0]


def diatonic(k, steps, scale=(0, 2, 4, 6, 7, 9, 11)):
    """move a key by scale steps (E minor / G major by default)"""
    ks = [x for x in range(20, 110) if x % 12 in scale]
    i = min(range(len(ks)), key=lambda j: abs(ks[j] - k))
    return ks[i + steps]


# ---------- from the sheet to notes ----------
class Song:
    def __init__(self, sheet, seed=0):
        self.sheet = sheet
        self.r = np.random.default_rng(seed + 11)
        self.sections = sheet['sections']
        self.bars = 16 * len(self.sections)
        self.length = self.bars * BAR
        self.tracks = {}

    def near(self, ms=4.0):
        return float(np.clip(self.r.normal(0, ms), -2.2 * ms, 2.2 * ms)) / 1000 * SR / S16

    def put(self, name, *note):
        self.tracks.setdefault(name, []).append(note)

    def arrange(self):
        for i, s in enumerate(self.sections):
            t0 = i * 256
            e = s.get('energy', 0.6)
            cs = chords_of(s)
            nxt = self.sections[i + 1] if i + 1 < len(self.sections) else None
            self.drums(t0, s, e, i, nxt)
            self.bass(t0, cs, s, e)
            for g in s.get('guitars', []):
                self.guitar(t0, cs, g, e)
            if s.get('arp'):
                self.arp(t0, cs, s['arp'], e)
            if s.get('pad', True):
                for t, n, c in cs:
                    self.put('pad', t0 + t, n, c)
            for m in [s['lead']] if isinstance(s.get('lead'), dict) else s.get('lead') or []:
                self.lead(t0, m, e, s)
        return self.tracks

    # the bass is the motor of the site: eighths on the root from the first bar to the last, always the same stroke
    def bass(self, t0, cs, s, e):
        for t, n, c in cs:
            k = BASS[ROOT[c]]
            for q in range(int(n // 2)):
                v = (0.86, 0.7, 0.78, 0.7)[q % 4]
                self.put('bass', t0 + t + 2 * q + self.near(1.5), 1.82, k, v + self.r.normal(0, 0.015))
        self.put('bass_energy', t0, 256, e)

    def drums(self, t0, s, e, index, nxt):
        g = GROOVES[s.get('drums', 'half')]
        fill = FILLS.get(s.get('fill'))
        lift = 0.84 + 0.2 * e
        for half in range(8):
            if s.get('enter') and half < s['enter']:
                continue
            for line, steps in g.items():
                late = 1 if line.islower() else 0
                for i, c in enumerate(steps):
                    if not HIT[c]:
                        continue
                    t = half * 32 + i * 2 + late
                    if fill and t >= 240:
                        continue
                    if half == 3 and i >= 14 and line in 'SK' and s.get('drums') not in ('none', 'hats'):
                        continue  # a small breath in the middle
                    self.put('drums', t0 + t + self.near(2.5), 1.6, KIT[line.upper()], min(1, HIT[c] * lift * self.r.uniform(0.93, 1.05)))
        if fill:
            for line, steps in fill.items():
                for i, c in enumerate(steps):
                    if HIT[c]:
                        self.put('drums', t0 + 240 + i + self.near(2), 1.5, KIT[line], min(1, HIT[c] * lift * (0.86 + 0.012 * i)))
        elif s.get('drums') not in ('none', 'hats', None):
            small = (((13, 38), (14, 47), (15, 43)), ((12, 38), (14, 38), (15, 38)), ((13, 47), (14, 45), (15, 41)), ((14, 38), (15, 47)))
            for i, k in small[(index * 7 + self.sheet.get('kit', 0) // 8) % 4]:
                self.put('drums', t0 + 240 + i, 1.5, k, 0.42 * lift)
        if s.get('enter') and s.get('drums') not in (
            'none',
            'hats',
            None,
        ):  # a pick-up into the first beat, and a cymbal on it when he hits hard enough
            at, soft = t0 + 32 * s['enter'], 0.6 if s['drums'] == 'lofi' else 1.0
            for i, k, v in ((-4, 38, 0.42), (-3, 38, 0.34), (-2, 47, 0.62), (-1, 43, 0.72)):
                self.put('drums', at + i + self.near(2), 1.5, k, v * lift * soft)
            if soft == 1:
                self.put('drums', at, 8, 49, 0.55 * lift)
        if s.get('crash', index > 0 and s.get('drums') not in ('none', 'hats', 'lofi')):
            self.put('drums', t0, 8, 49, 0.62 * lift)
        if s.get('drums') not in ('none', 'hats', 'lofi') and e > 0.6:
            self.put('drums', t0 + 128, 8, 57, 0.46 * lift)

    def guitar(self, t0, cs, g, e):
        kind, pat, inst = g['type'], g.get('pat'), g.get('inst')
        name = {'strum': inst or 'steel', 'pick': inst or 'clean', 'chug': 'chug'}[kind]
        for take in ('a', 'b') if kind in ('strum', 'chug') else ('a',):  # played twice, one for each ear
            for t, n, c in cs:
                shape = SHAPES[c]
                for bar in range(int(n // 16)):
                    b = t0 + t + 16 * bar
                    if kind == 'strum':
                        self.strum(f'{name}_{take}', b, STRUMS[pat or 'pop'], shape, e)
                    elif kind == 'pick':
                        for i, w in enumerate(PICKS[pat or 'roll']):
                            k = shape[min(w, len(shape) - 1)]
                            self.put(
                                f'pick_{name}',
                                b + 2 * i + self.near(3),
                                5 if w else 9,
                                k,
                                (0.74 if w == 0 else 0.6 + 0.08 * (i % 4 == 0)) + self.r.normal(0, 0.03),
                            )
                    else:
                        root = shape[0]
                        for i, x in enumerate(CHUGS[pat or 'accents']):
                            if x == '.':
                                continue
                            ring = x == 'X'
                            rest = CHUGS[pat or 'accents'][i + 1 :]
                            d = 2 * (1 + len(rest) - len(rest.lstrip('.'))) - 0.3 if ring else 1.2
                            for j, k in enumerate((root, root + 7, root + 12)):
                                self.put(
                                    f"{'power' if ring else 'mute'}_{take}",
                                    b + 2 * i + 0.03 * j + self.near(3),
                                    d,
                                    k,
                                    (0.86 if ring else 0.7) + self.r.normal(0, 0.03),
                                )

    def strum(self, track, b, pat, shape, e):
        hits = [i for i, c in enumerate(pat) if c != '.'] + [8]
        for h, i in enumerate(hits[:-1]):
            c = pat[i]
            v = {'D': 0.82, 'U': 0.7, 'd': 0.6, 'u': 0.52, 'x': 0.42}[c] * (0.88 + 0.16 * e)
            d = (hits[h + 1] - i) * 2
            strings = shape if c in 'Dd' else shape[-4:][::-1] if c in 'Uu' else shape[1:4]
            spread = (0.012 if c in 'DU' else 0.008) * SR / S16 / 1.0
            at = b + 2 * i + self.near(3.5)
            for j, k in enumerate(strings):
                self.put(
                    track,
                    at + j * spread * self.r.uniform(0.8, 1.2) * 0.72,
                    0.5 if c == 'x' else d + 0.4,
                    k,
                    max(0.1, v * (1 - 0.035 * j) + self.r.normal(0, 0.025)),
                )

    def arp(self, t0, cs, a, e):
        pat = ARPS[a if isinstance(a, str) else a['pat']]
        for t, n, c in cs:
            ks = [x + 12 for x in SHAPES[c][-4:]]
            while len(ks) < 4:
                ks.append(ks[0] + 12)
            for i in range(int(n)):
                w = pat[i % len(pat)]
                if w is not None:
                    self.put('arp', t0 + t + i, 0.9, ks[w % len(ks)], 0.62 + 0.2 * (i % 4 == 0) + 0.1 * e)

    def lead(self, t0, m, e, s):
        """a melody of 4, 8 or 16 bars is repeated to fill the 16; 'then' may name another one for the second half"""
        voice, up = m.get('voice', 'chip'), 12 * m.get('oct', 0)
        names = [m['mel']] + ([m['then']] if m.get('then') else [])
        t = 16 * m.get('from', 0)
        turn = 0
        while t < 256:
            notes, bars = parse_melody(self.sheet['melodies'][names[min(turn, len(names) - 1)] if len(names) > 1 else names[0]])
            size = 16 * len(bars)
            for a, d, k in notes:
                if t + a >= 256:
                    break
                v = 0.78 + 0.1 * (a % 8 == 0) + self.r.normal(0, 0.02)
                self.put(f'lead_{voice}', t0 + t + a + self.near(2.5 if voice in ('chip', 'soft', 'twin') else 5), d * 0.94, k + up, v)
                if m.get('harm') and (turn or not m.get('harm_later')):
                    self.put(
                        f"harm_{'soft' if voice in ('chip', 'soft', 'twin') else voice}",
                        t0 + t + a + self.near(4),
                        d * 0.94,
                        diatonic(k + up, m['harm']),
                        v * 0.7,
                    )
            t += size
            turn += 1

    # ---------- from notes to sound ----------
    def stems(self, tail=3.0):
        T, L = self.tracks, self.length + int(tail * SR)
        jobs = {}
        ex = ThreadPoolExecutor(3)
        run = lambda key, *a, **k: jobs.__setitem__(key, ex.submit(*a, **k))
        if T.get('drums'):
            run('drums', play, T['drums'], self.sheet.get('kit', 16), L, bank=0, drums=True)
        run('bass_f', play, T['bass'], 33, L)
        run('bass_p', play, T['bass'], 34, L)
        prog = {'steel': (25, 0), 'twelve': (25, 8), 'nylon': (24, 0), 'clean': (27, 0), 'jazz': (26, 0), 'funk': (28, 8)}
        for k in T:
            base = k.split('_')
            if base[-1] in 'ab' and base[0] in prog:
                run(k, play, T[k], prog[base[0]][0], L, bank=prog[base[0]][1], sf=FLUID if base[-1] == 'a' or base[0] == 'twelve' else MUSE)
            elif base[0] == 'pick':
                run(k, play, T[k], prog[base[1]][0], L, bank=prog[base[1]][1])
            elif base[0] == 'mute':
                run(k, play, T[k], 28, L)
            elif base[0] == 'power':
                run(k, play, T[k], 29, L)
            elif base[0] in ('lead', 'harm') and base[1] in ('od', 'clean', 'steel', 'bell'):
                pr = {'od': 29, 'clean': 27, 'steel': 25, 'bell': 10}[base[1]]
                cc = [(t + min(2.5, d * 0.4), 1, 46 if base[1] == 'od' else 0) for t, d, _, _ in T[k] if d >= 4] + [
                    (t - 0.05, 1, 0) for t, _, _, _ in T[k]
                ]
                run(k, play, T[k], pr, L, cc=cc)
        got = {k: f.result() for k, f in jobs.items()}
        ex.shutdown()
        chords = [(i * 256 + t, n, c) for i, sec in enumerate(self.sections) for t, n, c in chords_of(sec)]
        for k in got:  # the electric ones: jazz, clean, funk, strummed, picked or singing
            if any(w in ('clean', 'jazz', 'funk') for w in k.split('_')):
                got[k] = sweeten(got[k], T[k], chords)
        out = {}
        # drums: the kit, a deeper kick under it, a little of the room they stand in
        if 'drums' in got:
            d = got.pop('drums')
            kick = np.zeros(L, np.float32)
            i = np.arange(int(0.26 * SR)) / SR
            thump = np.sin(2 * np.pi * (47 * i + 62 * 0.028 * (1 - np.exp(-i / 0.028)))) * np.exp(-i / 0.085)
            snap = lp(np.random.default_rng(5).standard_normal(int(0.16 * SR)).astype(np.float32), 7500) * np.exp(
                -np.arange(int(0.16 * SR)) / SR / 0.045
            )
            body = np.sin(2 * np.pi * 188 * i[: len(snap)]) * np.exp(-i[: len(snap)] / 0.05)
            hits = np.zeros(L, np.float32)
            for t, _, k, v in T['drums']:
                a = int(t * S16)
                if k == 36 and a + len(thump) < L and a >= 0:
                    kick[a : a + len(thump)] += thump * v
                if k == 38 and v > 0.5 and a + len(snap) < L:
                    hits[a : a + len(snap)] += (snap * 0.5 + body * 0.8) * v * (0.2 if self.sheet.get('kit') == 40 else 1)  # brushes stay brushes
            d = eq(d, ('low', 90, 0.7, 1.5), ('peak', 380, 1.0, -3), ('peak', 4500, 0.8, 1.5), ('high', 7500, 0.7, -4.0))
            d = d / (np.abs(d).max() + 1e-9) * 0.7
            wet = hp(reverb(d + hits[:, None] * 0.25, 0.7, dark=6500, seed=4), 240)
            mixd = d + kick[:, None] * 0.42 + hits[:, None] * 0.24 + wet * 0.13
            out['drums'] = level(comp(mixd, -14, 3, 0.012, 0.09, 2, mix=0.55), -17.5)
        # bass: finger and pick together, a sine below, some dirt so that small speakers can tell its notes
        b = got.pop('bass_f').mean(1) * 0.7 + got.pop('bass_p').mean(1) * 0.75
        sub = np.zeros(L, np.float32)
        for t, dn, k, v in T['bass']:
            a, n = max(0, int(t * S16)), int(dn * S16)
            i = np.arange(n) / SR
            f = 440 * 2 ** ((k - 69) / 12)
            sub[a : a + n] += (np.sin(2 * np.pi * f * i) * np.minimum(1, i / 0.006) * np.minimum(1, (n / SR - i) / 0.012) * v).astype(np.float32)
        b = b / (np.sqrt(np.mean(b**2)) + 1e-9) * 0.12
        sub = sub / (np.sqrt(np.mean(sub**2)) + 1e-9) * 0.1
        dirt = eq(np.tanh(b * 7), ('hp', 330, 0.7, 0), ('peak', 412, 5, -13), ('peak', 550, 5, -11), ('peak', 825, 5, -9), ('lp', 2400, 0.7, 0))
        dirt = dirt / (np.sqrt(np.mean(dirt**2)) + 1e-9) * 0.045
        en = np.zeros(L, np.float32)
        for t, n, e in T['bass_energy']:
            en[int(t * S16) :] = e
        en = (
            np.convolve(np.pad(en, (2205, 2205), 'edge')[::1], np.ones(4411) / 4411, 'valid').astype(np.float32)[:L]
            if L < 4e6
            else uniform_filter1d(en, 8820)
        )
        # the fifth overtone of a low E is a G sharp, that of an A a C sharp: against minor chords they are turned down
        b = comp(
            eq(
                b,
                ('hp', 34, 0.7, 0),
                ('peak', 118, 0.7, 4.5),
                ('peak', 206, 3.2, -13),
                ('peak', 275, 3.2, -12),
                ('peak', 412, 4, -7),
                ('peak', 550, 4, -7),
                ('peak', 900, 1.0, 1.5),
            ),
            -20,
            4,
            0.01,
            0.12,
            0,
        )
        x = b + sub * 0.55 + dirt * (0.25 + 0.6 * en)
        x = np.tanh(x * 1.5) / 1.5 * (0.84 + 0.2 * en)
        out['bass'] = level(np.stack([x, x], 1), -17.6)
        # guitars
        dry = lambda k: got.pop(k)
        for k in sorted(list(got)):
            if k not in got:
                continue
            base = k.split('_')
            if base[0] in prog and base[-1] == 'a':
                l, r = dry(k), dry(k[:-1] + 'b') if k[:-1] + 'b' in got else None
                g = pan(l, -0.72) + (pan(r, 0.72) if r is not None else 0)
                bright = base[0] in ('steel', 'twelve', 'nylon')
                g = eq(
                    g,
                    ('hp', 125 if bright else 140, 0.8, 0),
                    ('peak', 240, 0.9, -3),
                    ('peak', 2400, 0.8, 1.5),
                    ('high', 6500, 0.7, 3.0 if bright else 1.0),
                )
                g = comp(g / (np.abs(g).max() + 1e-9) * 0.7, -22, 3, 0.004, 0.14, 4)
                out['strum'] = out.get('strum', 0) + level(g + reverb(g, 1.2, seed=7) * 0.12, -20.5)
            elif base[0] == 'pick':
                g = dry(k)
                g = eq(g, ('hp', 110, 0.8, 0), ('peak', 260, 0.9, -2), ('peak', 3000, 0.8, 2), ('high', 7000, 0.7, 2))
                g = comp(g / (np.abs(g).max() + 1e-9) * 0.7, -24, 3, 0.004, 0.2, 5)
                g = pan(g, -0.28) * 0.75 + np.roll(pan(g, 0.55), int(0.013 * SR), 0) * 0.45
                out['pick'] = out.get('pick', 0) + level(g + echo(g, 6, 0.33) * 0.32 + reverb(g, 1.7, seed=8) * 0.2, -21.5)
        for kind, drive, target in (('mute', 5.0, -22.5), ('power', 7.5, -21.5)):
            if kind + '_a' in got:
                l, r = amp(dry(kind + '_a'), drive, 120), amp(dry(kind + '_b'), drive * 0.9, 135, 3.2, 5000)
                out[kind] = level(pan(l, -0.85) + pan(r, 0.85), target)
        # leads
        for k in [x for x in T if x.split('_')[0] in ('lead', 'harm')]:
            part, voice = k.split('_')
            low = -4.5 if part == 'harm' else 0
            side = 0.34 if part == 'harm' else 0
            if voice in ('chip', 'twin'):
                m = chip(T[k], L, 0.25, vib=0.22, glide=0.018, sustain=0.7)
                g = np.stack([m, m], 1)
                if voice == 'twin':
                    g = pan(m, -0.4) * 0.8 + pan(chip([(t, d, n + 0.07, v) for t, d, n, v in T[k]], L, 0.5, vib=0.18, sustain=0.6), 0.4) * 0.7
                g = eq(g, ('hp', 220, 0.7, 0), ('peak', 1500, 0.8, -2.0), ('lp', 7200, 0.7, 0))
            elif voice == 'soft':
                # two of them, a hair apart, and quieter towards the top, where the ear is sharpest: alone it would whistle
                calm = [(t, d, n, v * (1 - 0.035 * max(0, n - 81))) for t, d, n, v in T[k]]
                sing = dict(duty=0.5, vib=0.16, tri=True, attack=0.012, release=0.12, sustain=0.85)
                g = (
                    pan(chip(calm, L, **sing), side - 0.22) * 0.8
                    + pan(chip([(t, d, n + 0.06, v) for t, d, n, v in calm], L, **sing), side + 0.22) * 0.6
                )
            else:
                g = got.pop(k)
                if voice == 'od':
                    g = pan(amp(g, 4.2, 180, 2.0, 5200), 0.12)
                else:
                    g = eq(g, ('hp', 170, 0.7, 0), ('peak', 2500, 0.8, 2.5), ('high', 7000, 0.7, 2))
            g = comp(g / (np.abs(g).max() + 1e-9) * 0.6, -20, 2.5, 0.005, 0.15, 2)
            g = g + echo(g, 6, 0.4, 3600) * 0.42 + reverb(g, 1.8, seed=9) * 0.2
            if side and voice != 'soft':
                g = g * np.array([0.7, 1.15], np.float32)
            out[k] = level(g, -20.0 + low)
        if T.get('arp'):
            m = chip(T['arp'], L, 0.125, attack=0.002, release=0.03, sustain=0.3, decay=0.05)
            lfo = 0.5 + 0.5 * np.sin(2 * np.pi * np.arange(L) / (SR * 11.4))
            m = eq(m, ('hp', 420, 0.7, 0), ('lp', 5200, 0.7, 0))
            g = np.stack([m * (0.55 + 0.4 * lfo), m * (0.95 - 0.4 * lfo)], 1).astype(np.float32)
            out['arp'] = level(g + echo(g, 3, 0.45, 3000) * 0.5 + reverb(g, 1.6, seed=10) * 0.25, -27.5)
        if T.get('pad'):
            out['pad'] = level(pad(T['pad'], L), -28.5)
        return out

    def mix(self, stems, gains=None):
        """gains: dB on top of the levels above"""
        L = self.length + int(3.0 * SR)
        duck = np.ones(L, np.float32)
        i = np.arange(int(0.17 * SR)) / SR
        dip = 1 - 0.34 * np.exp(-i / 0.055)
        for t, _, k, v in self.tracks.get('drums', []):
            a = int(t * S16)
            if k == 36 and v > 0.5 and 0 <= a < L - len(dip):
                duck[a : a + len(dip)] = np.minimum(duck[a : a + len(dip)], dip)
        x = np.zeros((L, 2), np.float32)
        for k, s in stems.items():
            g = 10 ** (((gains or {}).get(k.split('_')[0], 0) + self.sheet.get('gains', {}).get(k.split('_')[0], 0)) / 20)
            x += s * g * (duck[:, None] if k in ('bass', 'pad', 'strum', 'power') else 1)
        return x


def master(x, target=-16.0):
    x = eq(x, ('hp', 28, 0.7, 0), ('peak', 320, 0.8, -1.0))
    x = x * 10 ** ((-18 - loudness(x)) / 20)
    x = comp(x, -17, 1.9, 0.02, 0.18, 1.0)
    x = np.tanh(x * 1.25) / 1.25
    for _ in range(2):
        x = limiter(x * 10 ** ((target - loudness(x)) / 20), 0.87)
    return x


def make(sheet, seed=0, gains=None):
    s = Song(sheet, seed)
    s.arrange()
    st = s.stems()
    return s, st, s.mix(st, gains)


def save(path, x):
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
