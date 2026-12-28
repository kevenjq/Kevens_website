"""From song sheets to the pieces the page loads.
hour.py song <songs/x.py> <seed>       plays one song and stores it (out/x.npy), brought to its loudness
hour.py join <order.txt>               lays the songs one after the other, each over the last echo of the one before
hour.py cut <folder> [kbit]            cuts the hour into pieces of 16 bars that overlap a little, as mp3
"""

import hashlib
import json
import os
import runpy
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('BAND_TMP', HERE + '/tmp')
sys.path.insert(0, HERE)
import engine as E
import numpy as np

PIECE = 16 * E.BAR  # samples
LEAD, OVER = int(0.35 * E.SR), int(0.12 * E.SR)
stem = lambda p: os.path.basename(p)[:-3]


def song(path, seed):
    """plays it, unless this very sheet has been played by this very band before"""
    key = hashlib.sha256(b'|'.join([open(path, 'rb').read(), open(HERE + '/engine.py', 'rb').read(), str(seed).encode()])).hexdigest()
    out = f'{HERE}/out/{stem(path)}'
    if os.path.exists(out + '.npy') and os.path.exists(out + '.key') and open(out + '.key').read() == key:
        return print(stem(path), 'is recorded already')
    s = dict(runpy.run_path(path)['SONG'])
    so, st, x = E.make(s, int(seed))
    m = E.master(x, s.get('loudness', -16.0))
    np.save(out + '.npy', m)
    open(out + '.key', 'w').write(key)
    print(f"{s['name']}: {so.length / E.SR:.1f} s, loudness {E.loudness(m):.1f}, peak {np.abs(m).max():.2f}")


def join(order):
    files = [l.strip() for l in open(order) if l.strip()]
    sheets = [runpy.run_path(f'{HERE}/songs/{f}')['SONG'] for f in files]
    total = sum(len(s['sections']) for s in sheets) * PIECE
    hour = np.lib.format.open_memmap(f'{HERE}/out/hour.npy', 'w+', np.float32, (total, 2))
    at, songs = 0, []
    for f, s in zip(files, sheets):
        x = np.load(f'{HERE}/out/{f[:-3]}' + ('.p.npy' if os.path.exists(f'{HERE}/out/{f[:-3]}.p.npy') else '.npy'))  # polished, if it is
        n = min(len(x), total - at)
        hour[at : at + n] += x[:n]
        if n < len(x):  # the last echo runs into the beginning: the hour is a ring
            hour[: len(x) - n] += x[n:]
        at += len(s['sections']) * PIECE
        songs.append({'name': s['name'], 'pieces': len(s['sections'])})
    hour.flush()
    json.dump(songs, open(f'{HERE}/out/songs.json', 'w'), indent=1)
    print(f'{len(files)} songs, {total / E.SR / 60:.2f} minutes, {total // PIECE} pieces, peak {np.abs(hour).max():.2f}')


def cut(folder, kbit='96'):
    os.makedirs(folder, exist_ok=True)
    hour = np.load(f'{HERE}/out/hour.npy', mmap_mode='r')
    total = len(hour)

    def one(i):
        a, b = i * PIECE - LEAD, (i + 1) * PIECE + OVER
        x = np.asarray(hour[np.arange(a, b) % total])
        pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
        subprocess.run(
            [
                'ffmpeg',
                '-hide_banner',
                '-loglevel',
                'error',
                '-y',
                '-f',
                's16le',
                '-ar',
                str(E.SR),
                '-ac',
                '2',
                '-i',
                '-',
                '-c:a',
                'libmp3lame',
                '-b:a',
                kbit + 'k',
                '-joint_stereo',
                '1',
                '-compression_level',
                '0',
                '-map_metadata',
                '-1',
                '-id3v2_version',
                '0',
                f'{folder}/{i + 1:03d}.mp3',
            ],
            input=pcm,
            check=True,
        )

    with ThreadPoolExecutor(3) as ex:
        list(ex.map(one, range(total // PIECE)))
    size = sum(os.path.getsize(f'{folder}/{f}') for f in os.listdir(folder) if f.endswith('.mp3'))
    print(f'{total // PIECE} pieces, {size / 1e6:.1f} MB')


if __name__ == '__main__':
    {'song': song, 'join': join, 'cut': cut}[sys.argv[1]](*sys.argv[2:])
