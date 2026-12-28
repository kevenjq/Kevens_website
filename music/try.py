"""Play a song or some of its sections: try.py songs/x.py out.wav [2,5,6]"""

import os
import runpy
import sys
import time

os.environ['BAND_TMP'] = os.path.dirname(os.path.abspath(__file__)) + '/tmp'
os.makedirs(os.environ['BAND_TMP'], exist_ok=True)
import engine as E
import ears
import numpy as np

s = dict(runpy.run_path(sys.argv[1])['SONG'])
if len(sys.argv) > 3:
    s['sections'] = [s['sections'][int(i)] for i in sys.argv[3].split(',')]
t = time.time()
so, st, x = E.make(s)
m = E.master(x)
E.save(sys.argv[2], m)
print(f"{so.length / E.SR:.0f} s of music in {time.time() - t:.0f} s, loudness {E.loudness(m):.1f}, peak {np.abs(m).max():.2f}")
ears.report(m, s)
