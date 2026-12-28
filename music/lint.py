"""Reads a song sheet and says what is wrong with it: lint.py songs/x.py [more songs]"""

import glob
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import engine as E

HOME = ('Em', 'Am', 'Em7', 'Am7', 'Em9')
SCALE = {4, 6, 7, 9, 11, 0, 2}
LIMIT = {'chip': (59, 88), 'twin': (59, 88), 'soft': (59, 88), 'bell': (64, 91), 'od': (40, 84), 'clean': (40, 84), 'steel': (40, 84)}


def shapes(sheet):
    """the melodies as steps and lengths, in pieces of six notes"""
    out = set()
    for text in sheet['melodies'].values():
        n, _ = E.parse_melody(text)
        for i in range(len(n) - 6):
            w = n[i : i + 7]
            out.add(tuple((b[2] - a[2], round((b[0] - a[0]) / 2, 1)) for a, b in zip(w, w[1:])))
    return out


def check(path, others=()):
    bad, note = [], []
    s = runpy.run_path(path)['SONG']
    if len(s['sections']) != 13:
        bad.append(f"{len(s['sections'])} sections, not 13")
    used = {}
    for name, text in s['melodies'].items():
        try:
            notes, bars = E.parse_melody(text)
        except Exception as e:
            bad.append(f'melody {name}: cannot read it ({e})')
            continue
        for i, b in enumerate(bars):
            if abs(b - 8) > 1e-6:
                bad.append(f'melody {name}, bar {i + 1}: {b:g} eighths, not 8')
        if len(bars) not in (2, 4, 8, 16):
            bad.append(f'melody {name}: {len(bars)} bars (2, 4, 8 or 16)')
        if any(d < 2 for _, d, _ in notes):
            bad.append(f'melody {name}: a note shorter than an eighth')
        if len(bars) >= 8:
            leaps = [abs(b[2] - a[2]) for a, b in zip(notes, notes[1:])]
            if max(leaps) > 12:
                bad.append(f'melody {name}: a leap of {max(leaps)} semitones')
            wide = sum(x > 7 for x in leaps)
            if wide > 4:
                bad.append(f'melody {name}: {wide} leaps wider than a fifth')
            if sum(x <= 2 for x in leaps) < 0.45 * len(leaps):
                note.append(f'melody {name}: only {100 * sum(x <= 2 for x in leaps) // len(leaps)}% of its moves are steps')
            sum(d for _, d, _ in notes) / (16 * len(bars))
            quiet = sum(
                1 for b in text.split('|') if any((w.startswith('r:') and float(w[2:]) >= 2) or float(w.split(':')[1]) >= 4 for w in b.split())
            )
            if quiet < len(bars) / 4:
                bad.append(f'melody {name}: no room to breathe ({quiet} of {len(bars)} bars have a long note or a rest)')
            if len(notes) / len(bars) > 5.2:
                bad.append(f'melody {name}: {len(notes) / len(bars):.1f} notes a bar is too busy for the background')
            run = max(sum(1 for _ in g) for g in _runs([k for _, _, k in notes]))
            if run > 4:
                note.append(f'melody {name}: the same note {run} times in a row')
    home = total = 0
    row = []
    for i, x in enumerate(s['sections']):
        w = f'section {i}'
        words = x['chords'].split()
        if len(words) != 8:
            bad.append(f'{w}: {len(words)} chord words, not 8')
        for t, n, c in E.chords_of(x):
            if c not in E.SHAPES:
                bad.append(f'{w}: unknown chord {c}')
                continue
            total += n
            home += n * (c in HOME)
        if x.get('drums', 'half') not in E.GROOVES:
            bad.append(f"{w}: unknown drums {x['drums']}")
        if x.get('fill') and x['fill'] not in E.FILLS:
            bad.append(f"{w}: unknown fill {x['fill']}")
        if x.get('arp') and x['arp'] not in E.ARPS:
            bad.append(f"{w}: unknown arp {x['arp']}")
        if not x.get('guitars'):
            bad.append(f'{w}: no guitar')
        for g in x.get('guitars', []):
            box = {'strum': E.STRUMS, 'pick': E.PICKS, 'chug': E.CHUGS}.get(g.get('type'))
            if box is None or (g.get('pat') and g['pat'] not in box):
                bad.append(f'{w}: unknown guitar part {g}')
            if g.get('type') != 'chug' and g.get('inst', 'steel') not in ('steel', 'twelve', 'nylon', 'clean', 'jazz', 'funk'):
                bad.append(f"{w}: unknown guitar {g.get('inst')}")
        leads = [x['lead']] if isinstance(x.get('lead'), dict) else x.get('lead') or []
        row.append(tuple(m['mel'] for m in leads))
        for m in leads:
            if m.get('voice', 'chip') not in E.VOICES:
                bad.append(f"{w}: unknown voice {m.get('voice')}")
                continue
            for q in (m['mel'], m.get('then')):
                if q and q not in s['melodies']:
                    bad.append(f'{w}: there is no melody {q}')
            if any(q and q not in s['melodies'] for q in (m['mel'], m.get('then'))):
                continue
            used[m['mel']] = used.get(m['mel'], 0) + 1
            lo, hi = LIMIT[m.get('voice', 'chip')]
            cs = E.chords_of(x)
            names = [m['mel']] + ([m['then']] if m.get('then') else [])
            t, turn, on, all_, odd = 16 * m.get('from', 0), 0, 0, 0, []
            while t < 256:
                n, bars = E.parse_melody(s['melodies'][names[min(turn, len(names) - 1)]])
                for a, d, k in n:
                    if t + a >= 256:
                        break
                    k += 12 * m.get('oct', 0)
                    c = next(c for u, z, c in cs if u <= t + a < u + z)
                    if not lo <= k <= hi:
                        odd.append(f'{k} out of range')
                    if k % 12 not in SCALE and not (k % 12 == 5 and c in ('F', 'Fmaj7', 'Dm', 'Am', 'Am7', 'C')) and k % 12 not in E.tones(c):
                        odd.append(f'a strange note over {c} in bar {int((t + a) // 16) + 1}')
                    if a % 8 == 0 or d >= 8:
                        all_ += 1
                        on += k % 12 in E.tones(c)
                        near = min(min((k - q) % 12, (q - k) % 12) for q in E.tones(c))
                        if k % 12 not in E.tones(c) and d >= 8 and near == 1:
                            odd.append(f'a long note half a step beside {c} in bar {int((t + a) // 16) + 1}')
                t += 16 * len(bars)
                turn += 1
            if all_ and on / all_ < 0.6 and len(s['melodies'][m['mel']].split('|')) >= 4:
                bad.append(f"{w}: only {100 * on // all_}% of the strong notes of {m['mel']} belong to the chords")
            for q in sorted(set(odd))[:3]:
                bad.append(f"{w}, melody {m['mel']}: {q}")
    if total and home / total < 0.6:
        bad.append(f'only {100 * home / total:.0f}% of the bars are Em or Am, 60 at least')
    e = [x.get('energy', 0.6) for x in s['sections']]
    if e[0] > 0.45:
        bad.append('it starts too loud (energy of the first section above 0.45)')
    if e[-1] > 0.55:
        bad.append('it does not let go at the end (energy of the last section above 0.55)')
    if len(e) == 13 and (min(e[4:10]) > 0.45 or max(e[8:]) < 0.8):
        bad.append('no real drop in the middle, or no strong part near the end')
    if sum(1 for r in row if not r) < 2:
        note.append('hardly a section without a melody')
    for i in range(len(row) - 2):
        if row[i] and row[i] == row[i + 1] == row[i + 2]:
            bad.append(f'the same melody in sections {i} to {i + 2}')
    for i in range(len(s['sections']) - 1):
        a, b = s['sections'][i], s['sections'][i + 1]
        if all(a.get(k) == b.get(k) for k in ('drums', 'guitars', 'lead', 'arp')):
            bad.append(f'sections {i} and {i + 1} sound the same')
    mine = shapes(s)
    for o in others:
        if os.path.abspath(o) == os.path.abspath(path):
            continue
        both = mine & shapes(runpy.run_path(o)['SONG'])
        if len(both) > max(3, 0.05 * len(mine)):
            bad.append(f'{len(both)} phrases are the same as in {os.path.basename(o)}')
    for q in s['melodies']:
        if q not in used and not any(
            (m.get('then') == q) for x in s['sections'] for m in ([x['lead']] if isinstance(x.get('lead'), dict) else x.get('lead') or [])
        ):
            note.append(f'melody {q} is never played')
    print(
        f"{os.path.basename(path)}: {s['name']}, Em and Am {100 * home / max(total, 1):.0f}%, energy {' '.join(f'{x:.1f}' for x in e)}, melodies {used}"
    )
    for b in bad:
        print('  WRONG ', b)
    for n in note:
        print('  look at', n)
    print('  ready' if not bad else f'  {len(bad)} things to put right')
    return not bad


def _runs(l):
    i = 0
    while i < len(l):
        j = i
        while j < len(l) and l[j] == l[i]:
            j += 1
        yield range(i, j)
        i = j


if __name__ == '__main__':
    everyone = [f for f in glob.glob(HERE + '/songs/[0-9]*.py')]
    ok = all([check(p, everyone) for p in sys.argv[1:]])
    sys.exit(0 if ok else 1)
