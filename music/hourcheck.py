"""Every piece as the browser will get it: length, loudness, peaks, and whether each one really continues the one before. hourcheck.py <folder> <songs.json>"""

import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import engine as E
import numpy as np

SR, PIECE = E.SR, 16 * E.BAR
LEAD, OVER = int(0.35 * SR), int(0.12 * SR)
folder, songs = sys.argv[1], json.load(open(sys.argv[2]))
files = sorted(f for f in os.listdir(folder) if f.endswith('.mp3'))
n = sum(s['pieces'] for s in songs)


def load(f):
    r = subprocess.run(
        ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', f'{folder}/{f}', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2)


def facts(i):
    x = load(files[i])
    body = x[LEAD : LEAD + PIECE]
    m = np.sqrt(np.convolve(body.mean(1) ** 2, np.ones(2205) / 2205, 'same')[::2205])
    return (
        len(x),
        E.loudness(body),
        float(np.abs(x).max()),
        float(m.min()),
        x[: LEAD + OVER + 4000].mean(1).copy(),
        x[PIECE - 4000 :].mean(1).copy(),
        os.path.getsize(f'{folder}/{files[i]}'),
    )


with ThreadPoolExecutor(3) as ex:
    F = list(ex.map(facts, range(len(files))))
bad = []
want = LEAD + PIECE + OVER
if files != [f'{i + 1:03d}.mp3' for i in range(n)]:
    bad.append(f'{len(files)} files for {n} pieces')
for i, f in enumerate(F):
    if abs(f[0] - want) > 1200:
        bad.append(f'{files[i]}: {f[0]} samples instead of {want}')
    if not -21 < f[1] < -12.5:
        bad.append(f'{files[i]}: loudness {f[1]:.1f}')
    if f[2] > 0.99:
        bad.append(f'{files[i]}: peak {f[2]:.2f}')
    if f[3] < 0.001:
        bad.append(f'{files[i]}: it falls silent')
    if f[6] > 330000:
        bad.append(f'{files[i]}: {f[6]} bytes')
worst = 1
for i in range(len(F)):
    a, b = F[i][5], F[(i + 1) % len(F)][4]  # a begins at PIECE - 4000 of its own file, b at 0 of the next: the same moment is PIECE in a
    x, y = a[4000 : 4000 + LEAD + OVER - 600], b[: LEAD + OVER - 600]
    best = max(range(-8, 9), key=lambda s: float(np.dot(a[4000 + s : 4000 + s + len(y)][: len(y)], y)))
    x = a[4000 + best : 4000 + best + len(y)]
    c = float(np.dot(x, y) / np.sqrt(np.dot(x, x) * np.dot(y, y) + 1e-12))
    worst = min(worst, c)
    if c < 0.9 or best:
        bad.append(f'seam {files[i]} > {files[(i + 1) % len(F)]}: likeness {c:.3f}, shifted by {best}')
L = [f[1] for f in F]
print(
    f'{len(files)} pieces, {sum(f[6] for f in F) / 1e6:.1f} MB, {n * PIECE / SR / 60:.2f} minutes; loudness {min(L):.1f} to {max(L):.1f}, median {np.median(L):.1f}; highest peak {max(f[2] for f in F):.2f}; worst seam likeness {worst:.3f}'
)
print('\n'.join(bad) or 'nothing wrong')
