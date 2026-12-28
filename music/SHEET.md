# How to write a song for the band

One hour of original background music for a portfolio site, a playful world of robots built from construction-kit parts. The wish: a real band with
bass, guitar and drums, Em and Am on the guitar, a constant bass, and the mood of an adventure game's menu: melodic, warm, a little heroic, a little wistful,
with a chip lead. It plays quietly behind a page for a long time: memorable, never annoying. ORIGINAL ONLY: never quote or imitate a tune you know.

Everything is at 168 beats a minute in 4/4 (with the half-time grooves it feels like a calm 84). A song is a Python file `songs/NN_name.py` with one dict `SONG`.
It has exactly 13 sections of 16 bars (22.86 s each, about 5 minutes).

```python
SONG = {
    'name': 'Title screen',
    'kit': 16,  # drum kit: 0 standard, 8 room, 16 power, 24 electronic, 40 brushes, 32 jazz
    'melodies': {  # as many as you like. Notes with their length in EIGHTHS, r is a rest, | ends a bar. Every bar adds up to 8.
        'A': 'E5:3 G5:1 B5:2 A5:2 | G5:3 E5:1 D5:4 | ... 8 bars',  # 2, 4, 8 or 16 bars; shorter ones are repeated to fill the 16
    },
    'sections': [
        {
            'chords': 'Em Em Am Am Em Em C D',  # eight words of two bars each; 'C/D' gives each one bar
            'drums': 'half',  # none hats half half2 lofi drive drive2 four gallop toms train
            'fill': 'short',  # what the last bar does: snare toms short stop lift, or leave it out for a small roll
            'enter': 0,  # drums join after this many 2-bar steps (0..7)
            'crash': True,  # a cymbal on the first beat (default: yes, except in the first section and with quiet grooves)
            'energy': 0.6,  # 0.2 quiet .. 1.0 full: drives drums, strumming and the bite of the bass
            'guitars': [
                {
                    'type': 'strum',
                    'pat': 'pop',
                    'inst': 'steel',
                },  # pat: long slow pop folk rock push chop run; inst: steel twelve nylon clean jazz funk
                {'type': 'pick', 'pat': 'roll', 'inst': 'clean'},  # pat: roll travis fall broad six harp; inst: clean steel nylon jazz twelve
                {'type': 'chug', 'pat': 'accents'},
            ],  # distorted power chords. pat: eighths gallop gaps accents open half
            'lead': {
                'mel': 'A',
                'voice': 'chip',
                'then': 'B',
                'oct': 0,
                'harm': 2,
                'harm_later': True,
                'from': 0,
            },  # or a list of such parts (a second voice, a riff)
            # voice: chip (pulse wave), twin (two pulse waves), soft (triangle, gentle), bell (music box), od (overdriven guitar), clean, steel (guitars)
            # then: another melody for the repeats; harm: a second voice so many scale steps above (2 = a third) or below (-5 = a sixth); harm_later: only in the repeat; from: starts at this bar
            'arp': 'up',  # quiet chip arpeggio in sixteenths: up updown jump octaves slow, or leave it out
            'pad': True,
        },  # soft synth chords underneath (default on)
    ],
}
```
Chords: Em Am C D G F E Dm Bm B7 Em7 Am7 Cadd9 Asus2 Dsus2 Dsus4 Em9 Fmaj7 (open guitar shapes). The BASS is not yours to write: it plays the root in steady eighths from the first bar to the last bar of the hour. That is the wish.

## What makes it good
- At least 60% of all bars are Em or Am (Em7, Em9, Am7 count). The other chords are the spice. The home key is E minor or A minor. Use F only when A minor is home, B7 and D only when E minor is home.
- A melody lives from a short idea (one or two bars) that comes back changed: same rhythm on other notes, a different ending, answered by a rest. Write 8-bar melodies as question (4 bars) and answer (4 bars). Sing them. Leave air: at least one bar in four ends with a long note or a rest.
- Notes on beats 1 and 3 belong to the chord under them, mostly. Mostly steps and small leaps; one bigger leap to the top note, then come down by steps. The top note comes once or twice, not all the time.
- Range: chip, twin, soft, bell: B4 to E6. od, clean, steel as a melody: E4 to C6. Riffs may go down to E3. Notes from E minor (E F# G A B C D); in A minor F instead of F# where F is the chord; G# only over E, D# only over B7.
- Fast runs are the exception: eighths are the fastest note, most are 2, 3, 4 or 6 long. The band already moves a lot.
- Not every section has a lead: 3 or 4 of the 13 breathe (picking, riff, drums and bass alone). Never the same melody more than twice in a row. When it comes back, something is new: another voice, an octave, a second voice, other drums.
- Shape of a song: it starts smaller than it ends up (energy 0.2 to 0.4), grows, has a real drop around the middle, its strongest part near the end, and a last section that lets go (energy 0.3 to 0.5) because the next song starts quietly too. Neighbouring sections differ in something you hear at once.
- Guitars are in every section. Real strummed or picked Em and Am should be the first thing one remembers after the melody.
- Not more than one busy layer at a time: when the lead sings, the picking or the arpeggio steps back.

## Tools (run them in the folder music/)
- `python3 lint.py songs/NN_name.py` checks bars, ranges, chord notes, share of Em and Am, shape, likeness to the other songs. It must end with "ready".
- `python3 try.py songs/NN_name.py out/NN.wav 2,6` plays sections 2 and 6 and measures them (about 25 s of computing for two sections).
