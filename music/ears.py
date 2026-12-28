"""What ears would notice, measured. ears.py <wav> <song.py>: balance of the tones, chords that really sound, width, dynamics."""

import runpy
import sys

import engine as E
import numpy as np
from scipy import signal
from scipy.io import wavfile

BANDS = [
    31.5,
    40,
    50,
    63,
    80,
    100,
    125,
    160,
    200,
    250,
    315,
    400,
    500,
    630,
    800,
    1000,
    1250,
    1600,
    2000,
    2500,
    3150,
    4000,
    5000,
    6300,
    8000,
    10000,
    12500,
    16000,
]
# third-octave levels of an average rock or pop mix: flat in the bass, two decibels an octave down to 4 kHz, then faster
IDEAL = [
    -10,
    -4.5,
    -1,
    0,
    0,
    0,
    -0.7,
    -1.4,
    -2,
    -2.7,
    -3.3,
    -4,
    -4.7,
    -5.3,
    -6,
    -6.7,
    -7.3,
    -8,
    -8.7,
    -9.5,
    -10.3,
    -11.3,
    -12.6,
    -14.2,
    -16,
    -18.6,
    -22,
    -28,
]


def bands(x):
    f, p = signal.welch(x.mean(1), E.SR, nperseg=16384)
    return np.array([10 * np.log10(p[(f >= b / 2 ** (1 / 6)) & (f < b * 2 ** (1 / 6))].sum() + 1e-15) for b in BANDS])


def chroma(x):
    """how much of the sound sits on each of the twelve notes: only peaks of the spectrum count, so drums hardly matter"""
    f, t, z = signal.stft(x.mean(1), E.SR, nperseg=16384, noverlap=8192)
    a = np.abs(z)
    peak = (a[1:-1] > a[:-2]) & (a[1:-1] > a[2:]) & (a[1:-1] > 5 * np.median(a, 0))
    c = np.zeros(12)
    for i in np.flatnonzero((f[1:-1] > 150) & (f[1:-1] < 1400)):
        k = 12 * np.log2(f[i + 1] / 440) + 69
        if abs(k - round(k)) < 0.35:
            c[int(round(k)) % 12] += (a[i + 1][peak[i]]).sum()
    return c / (c.sum() + 1e-12)


def report(x, sheet, show=True):
    out = []
    n = 16 * E.BAR
    for i, s in enumerate(sheet['sections']):
        y = x[i * n : (i + 1) * n]
        b = bands(y)
        d = b - np.array(IDEAL)
        d -= np.median(d[3:22])
        hits = []
        for t, dur, c in E.chords_of(s):
            z = y[int(t * E.S16) : int((t + dur) * E.S16)]
            ch = chroma(z)
            max(
                E.SHAPES,
                key=lambda k: (
                    ch[E.tones(k)].mean() - 0.35 * ch[[q for q in range(12) if q not in E.tones(k)]].mean() + 0.02 * (E.ROOT[k] == int(np.argmax(ch)))
                ),
            )
            inside = ch[E.tones(c)].sum()
            hits.append(inside)
        rms = np.sqrt(np.mean(y**2))
        lr = np.corrcoef(y[:, 0], y[:, 1])[0, 1]
        out.append(
            dict(
                section=i,
                loud=E.loudness(y),
                crest=20 * np.log10(np.abs(y).max() / rms),
                corr=lr,
                inside=float(np.mean(hits)),
                worst=float(np.min(hits)),
                low=float(d[2:7].mean()),
                mud=float(d[9:13].mean()),
                mid=float(d[13:19].mean()),
                pres=float(d[19:23].mean()),
                air=float(d[23:27].mean()),
                far=float(np.abs(d[2:27]).max()),
            )
        )
        if show:
            o = out[-1]
            print(
                f"  {i:2d} {s.get('drums', 'half'):7s} e{s.get('energy', 0.6):.2f} loud {o['loud']:6.1f} crest {o['crest']:4.1f} corr {o['corr']:.2f} chord tones {o['inside']:.2f} (min {o['worst']:.2f}) | off the ideal: low {o['low']:+.1f} mud {o['mud']:+.1f} mid {o['mid']:+.1f} presence {o['pres']:+.1f} air {o['air']:+.1f} worst band {o['far']:.1f}"
            )
    return out


if __name__ == '__main__':
    sr, x = wavfile.read(sys.argv[1])
    x = x.astype(np.float32) / 32768
    s = runpy.run_path(sys.argv[2])['SONG']
    report(x, s)
    b = bands(x) - np.array(IDEAL)
    b -= np.median(b[3:22])
    print('  whole:', ' '.join(f'{int(f)}:{v:+.0f}' for f, v in zip(BANDS, b)))
