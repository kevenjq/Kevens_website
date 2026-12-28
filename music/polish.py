"""A last, gentle correction: where a section is brighter, darker or boomier than comfortable, it is led back to the edge of the comfortable range.
polish.py <stem> ...   out/x.npy -> out/x.p.npy"""

import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ears
import engine as E
import numpy as np

N, FADE = 16 * E.BAR, int(0.12 * E.SR)
edge = lambda v, lo, hi: lo - v if v < lo else hi - v if v > hi else 0.0
for stem in sys.argv[1:]:
    x = np.load(f'{HERE}/out/{stem}.npy')
    s = runpy.run_path(f'{HERE}/songs/{stem}.py')['SONG']
    r = ears.report(x, s, show=False)
    y = np.zeros_like(x)
    told = []
    for i, o in enumerate(r):
        a, b = max(0, i * N - FADE), len(x) if i == len(r) - 1 else (i + 1) * N
        pres = float(np.clip(1.25 * edge(o['pres'], -3.2, 2.8), -3, 2.5))
        low = float(np.clip(edge(o['low'], -3, 3.0), -2, 2))
        z = x[max(0, a - E.SR // 2) : b]
        if abs(pres) > 0.15 or abs(low) > 0.15:
            z = E.eq(z, ('peak', 3000, 0.55, pres), ('low', 110, 0.7, low))
            told.append(f"{i}: presence {o['pres']:+.1f} {pres:+.1f}, low {o['low']:+.1f} {low:+.1f}")
        z = z[a - max(0, a - E.SR // 2) :]
        w = np.ones(len(z), np.float32)
        if i:
            w[:FADE] = np.linspace(0, 1, FADE)
        if i < len(r) - 1:
            w[-FADE:] = 1 - np.linspace(0, 1, FADE)  # the next one fades in over the same samples
        y[a:b] += z * w[:, None]
    np.save(f'{HERE}/out/{stem}.p.npy', y)
    r2 = ears.report(y, s, show=False)
    print(
        f"{stem}: loudness {E.loudness(x):.1f} -> {E.loudness(y):.1f}, peak {np.abs(y).max():.2f}, presence {min(o['pres'] for o in r):+.1f}..{max(o['pres'] for o in r):+.1f} -> {min(o['pres'] for o in r2):+.1f}..{max(o['pres'] for o in r2):+.1f} | "
        + '; '.join(told)
    )
