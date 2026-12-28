# First floor, A minor. A talk between the chip voice and a guitar: the same hops, but the question ends on a step up (A B)
# and the answer on a step down (B A). First only the answers are heard, then both; later they change places, and at last they sing together.
SONG = {
    'name': 'First floor',
    'kit': 8,
    'gains': {'pad': 5, 'lead': 1.2, 'drums': -0.5},
    'melodies': {
        # the question (chip) and the answer (guitar)
        'Q': 'E5:1 A5:2 G5:1 C6:2 A5:2 | B5:6 r:2 | r:8 | r:8 | G5:1 C6:2 B5:1 E6:2 C6:2 | D6:6 r:2 | r:8 | r:8',
        'R': 'r:8 | r:8 | E4:1 A4:2 G4:1 C5:2 B4:2 | A4:6 r:2 | r:8 | r:8 | B4:1 E5:2 D5:1 G5:2 F#5:2 | E5:6 r:2',
        'R2': 'r:8 | r:8 | E4:1 A4:2 G4:1 C5:2 B4:2 | A4:6 r:2 | r:8 | r:8 | B4:1 E5:2 D5:1 E5:2 G#5:2 | A5:6 r:2',
        # the answer in the small voice, for the time when they change places
        'S': 'r:8 | r:8 | E5:1 A5:2 G5:1 C6:2 B5:2 | A5:6 r:2 | r:8 | r:8 | B4:1 E5:2 D5:1 G5:2 F#5:2 | E5:6 r:2',
        'S2': 'r:8 | r:8 | E5:1 A5:2 G5:1 C6:2 B5:2 | A5:6 r:2 | r:8 | r:8 | B4:1 E5:2 D5:1 E5:2 G#5:2 | A5:6 r:2',
        # the whole tune in one voice: hop up, hop up, higher, and then down the stairs in one run (2 1 2 1 2, no more hops)
        'T': 'E5:1 A5:2 G5:1 C6:2 A5:2 | B5:6 r:2 | E5:1 A5:2 G5:1 C6:2 B5:2 | A5:6 r:2 | G5:1 C6:2 B5:1 E6:2 C6:2 | D6:6 r:2 | E6:2 D6:1 B5:2 A5:1 G5:2 | E5:6 r:2',
        'T2': 'E5:1 A5:2 G5:1 C6:2 A5:2 | B5:6 r:2 | E5:1 A5:2 G5:1 C6:2 B5:2 | A5:6 r:2 | G5:1 C6:2 B5:1 E6:2 C6:2 | D6:6 r:2 | E6:2 D6:1 B5:2 A5:1 G#5:2 | A5:6 r:2',
        # the same for a second singer below
        'U': 'G4:1 C5:2 B4:1 E5:2 C5:2 | D5:6 r:2 | G4:1 C5:2 B4:1 E5:2 D5:2 | C5:6 r:2 | B4:1 E5:2 D5:1 G5:2 E5:2 | G5:6 r:2 | G5:2 F#5:1 D5:2 C5:1 B4:2 | C5:6 r:2',
        'U2': 'G4:1 C5:2 B4:1 E5:2 C5:2 | D5:6 r:2 | G4:1 C5:2 B4:1 E5:2 D5:2 | C5:6 r:2 | B4:1 E5:2 D5:1 G5:2 E5:2 | G5:6 r:2 | B5:3 G#5:2 F#5:1 E5:2 | E5:6 r:2',
        # what the guitar throws in while the chip holds its long notes: the last two notes, quicker
        'W': 'r:8 | r:2 G4:1 A4:1 B4:4 | r:8 | r:2 C5:1 B4:1 A4:4 | r:8 | r:2 B4:1 C5:1 D5:4 | r:8 | r:2 C5:1 A4:1 E4:4',
        # and later: the guitar hops along right behind it
        'H': 'r:8 | B3:1 E4:2 D4:1 G4:2 B4:2 | r:8 | E4:1 A4:2 G4:1 C5:2 A4:2 | r:8 | D4:1 G4:2 F#4:1 B4:2 D5:2 | r:8 | E4:1 A4:2 G4:1 C5:2 E5:2',
        # the chorus: up the stairs in thirds, then a slide down the rail
        'B': 'A5:3 C6:5 | B5:3 D6:5 | E6:5 D6:1 C6:2 | B5:6 r:2 | A5:3 C6:5 | B5:3 D6:5 | C6:3 E6:5 | D6:6 r:2',
        'B2': 'A5:3 C6:5 | B5:3 D6:5 | E6:5 D6:1 C6:2 | B5:6 r:2 | A5:3 C6:5 | B5:3 D6:5 | E6:3 D6:1 B5:2 G#5:2 | A5:6 r:2',
        'V2': 'F5:3 A5:5 | G5:3 B5:5 | C6:5 B5:1 A5:2 | G5:6 r:2 | F5:3 A5:5 | G5:3 B5:5 | G#5:3 B5:1 G#5:2 E5:2 | E5:6 r:2',
        # the riff keeps one foot on the low string
        'riff': 'A3:1 E4:2 A3:1 D4:2 C4:2 | E4:6 r:2 | E3:1 B3:2 E3:1 A3:2 G3:2 | B3:6 r:2 | F3:1 C4:2 F3:1 A3:2 C4:2 | G3:1 D4:2 G3:1 B3:2 D4:2 | A3:1 E4:2 A3:1 G4:2 E4:2 | A4:6 r:2',
        # the drop is one large quiet room: look up twice (the second time from a step higher, and further), look down twice
        'C': 'E5:6 G5:2 | C6:6 r:2 | F5:6 A5:2 | E6:6 r:2 | D6:4 C6:4 | G5:6 r:2 | B5:4 A5:4 | D5:6 r:2',
        'C2': 'E5:6 G5:2 | C6:6 r:2 | F5:6 A5:2 | E6:6 r:2 | D6:6 C6:2 | B5:6 r:2 | A5:6 r:2 | r:8',
        # the end: one more question, and this time the answer takes its time
        'Qend': 'E5:1 A5:2 G5:1 C6:2 A5:2 | B5:6 r:2 | r:8 | r:8 | G5:1 C6:2 B5:1 E6:2 C6:2 | D6:6 r:2 | r:8 | r:8 | E5:1 A5:2 G5:1 C6:2 A5:2 | B5:6 r:2 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        'Rend': 'r:8 | r:8 | E4:1 A4:2 G4:1 C5:2 B4:2 | A4:6 r:2 | r:8 | r:8 | B4:1 E5:2 D5:1 G5:2 F#5:2 | E5:6 r:2 | r:8 | r:8 | r:8 | r:8 | E4:1 A4:2 G4:1 C5:2 B4:2 | A4:6 r:2 | r:8 | r:8',
    },
    'sections': [
        # 0 the answers, before anybody has asked; the drummer is there from the first bar
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G Em/Am', 'drums': 'lofi', 'energy': 0.32,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': {'mel': 'R', 'voice': 'steel'}},
        # 1 question and answer
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G E/Am', 'drums': 'half', 'crash': False, 'energy': 0.45,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'nylon'}],
         'lead': [{'mel': 'Q', 'voice': 'chip'}, {'mel': 'R', 'voice': 'steel', 'then': 'R2'}]},
        # 2 the chorus, on tiptoe
        {'chords': 'F/G Am/Em F/G Am/G F/G Am/Em F/G E/Am', 'drums': 'half2', 'fill': 'short', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': {'mel': 'B', 'voice': 'soft', 'then': 'B2'}},
        # 3 off we go: the chip has learnt the whole tune, the guitar comments
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G E/Am', 'drums': 'four', 'fill': 'toms', 'energy': 0.72,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}],
         'lead': [{'mel': 'T', 'voice': 'chip', 'then': 'T2'}, {'mel': 'W', 'voice': 'steel'}]},
        # 4 chorus: a straight beat and two acoustic guitars, no distortion yet
        {'chords': 'F/G Am/Em F/G Am/G F/G Am/Em F/G E/Am', 'drums': 'drive', 'fill': 'stop', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': [{'mel': 'B', 'voice': 'chip', 'then': 'B2'}, {'mel': 'V2', 'voice': 'soft', 'from': 8}]},
        # 5 the drop, straight after the chorus
        {'chords': 'Am7 Fmaj7 C G Am7 Fmaj7 Em Am', 'drums': 'none', 'crash': False, 'energy': 0.22,
         'guitars': [{'type': 'pick', 'pat': 'fall', 'inst': 'nylon'}],
         'lead': {'mel': 'C', 'voice': 'bell', 'then': 'C2'}},
        # 6 they change places: the guitar asks, the small voice answers
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G E/Am', 'drums': 'lofi', 'energy': 0.42,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'nylon'}],
         'lead': [{'mel': 'Q', 'voice': 'steel', 'oct': -1}, {'mel': 'S', 'voice': 'soft', 'then': 'S2'}]},
        # 7 the riff alone, and the band begins to move; in the repeat also an octave below
        {'chords': 'Am Em F/G Am Am Em F/G Am', 'drums': 'train', 'fill': 'short', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'twelve'}],
         'lead': [{'mel': 'riff', 'voice': 'steel', 'oct': 1}, {'mel': 'riff', 'voice': 'steel', 'from': 8}]},
        # 8 it gathers: drums at half speed, a chopping nylon guitar, and power chords that push (3 3 2)
        {'chords': 'Am Am Em Em Am Am F G', 'drums': 'half2', 'fill': 'lift', 'energy': 0.65,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'nylon'}, {'type': 'chug', 'pat': 'gaps'}], 'arp': 'jump'},
        # 9 the guitar runs after the chip
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G E/Am', 'drums': 'drive2', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}, {'type': 'strum', 'pat': 'slow', 'inst': 'nylon'}],
         'lead': [{'mel': 'T', 'voice': 'twin', 'then': 'T2'}, {'mel': 'H', 'voice': 'steel'}]},
        # 10 chorus, everybody, and now the power chords too
        {'chords': 'F/G Am/Em F/G Am/G F/G Am/Em F/G E/Am', 'drums': 'drive', 'fill': 'snare', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'B', 'voice': 'chip', 'then': 'B2'}, {'mel': 'B', 'voice': 'od', 'then': 'B2', 'oct': -1}]},
        # 11 both together, and the small voice stays beside the chip
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am C/G E/Am', 'drums': 'four', 'fill': 'short', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'strum', 'pat': 'chop', 'inst': 'nylon'}],
         'lead': [{'mel': 'T', 'voice': 'chip', 'then': 'T2'}, {'mel': 'T', 'voice': 'soft', 'then': 'T2'}, {'mel': 'U', 'voice': 'steel', 'then': 'U2'}]},
        # 12 one last question
        {'chords': 'Am/Em Am C/G Em/Am Am/Em Am Am Am', 'drums': 'hats', 'energy': 0.35,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': [{'mel': 'Qend', 'voice': 'soft'}, {'mel': 'Rend', 'voice': 'steel'}]},
    ],
}
