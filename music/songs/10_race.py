# Race. A minor, the fastest feeling of the hour, and still a tune to whistle.
# Verse: two beeps of a horn, a gap in which the snare falls, then a run down the steps.
# Chorus: every jump goes a step higher (C, D, E) while the bass walks down (A, G, F, E); in the air one long note, then bounce, bounce, landed.
SONG = {
    'name': 'Race',
    'kit': 16,
    'gains': {'lead': 0, 'harm': -0.5, 'pad': 3, 'drums': -1},
    'melodies': {
        # the riff in octaves and fifths, once on A and once on E
        'R': 'A3:1 A4:2 E4:1 G4:2 A4:2 | A3:1 A4:2 E4:1 C4:4 | E3:1 E4:2 B3:1 D4:2 E4:2 | E3:1 E4:2 B3:1 G3:4',
        # the riff with a sung answer, and with a second answer that climbs first
        'R2': 'A3:1 A4:2 E4:1 G4:2 A4:2 | C5:3 B4:1 G4:4 | E3:1 E4:2 B3:1 D4:2 E4:2 | G4:3 A4:1 E4:4',
        'R3': 'A3:1 A4:2 E4:1 G4:2 A4:2 | A4:3 B4:1 C5:4 | E3:1 E4:2 B3:1 D4:2 E4:2 | B4:3 A4:1 G4:4',
        # verse: beep beep. The second one climbs into the chorus over E major
        'A': 'A5:1 A5:1 r:2 C6:2 B5:2 | A5:2 G5:2 E5:4 | G5:1 G5:1 r:2 B5:2 A5:2 | G5:2 A5:2 B5:4 | A5:1 A5:1 r:2 C6:2 B5:2 | A5:2 B5:2 C6:4 | D6:2 C6:2 B5:2 G5:2 | A5:6 r:2',
        'A2': 'A5:1 A5:1 r:2 C6:2 B5:2 | A5:2 G5:2 E5:4 | G5:1 G5:1 r:2 B5:2 A5:2 | G5:2 A5:2 B5:4 | A5:1 A5:1 r:2 C6:2 D6:2 | C6:2 B5:2 A5:4 | D5:2 G5:2 B5:2 D6:2 | B5:4 G#5:2 r:2',
        # chorus: three jumps, each one higher
        'B': 'E5:3 A5:1 C6:4 | B5:1 r:1 G5:1 r:1 A5:2 r:2 | D5:3 G5:1 D6:4 | C6:1 r:1 A5:1 r:1 B5:2 r:2 | E5:3 A5:1 E6:4 | D6:1 r:1 B5:1 r:1 C6:2 r:2 | B5:3 C6:1 B5:2 G5:2 | A5:6 r:2',
        'B2': 'E5:3 A5:1 C6:4 | B5:1 r:1 G5:1 r:1 A5:2 r:2 | D5:3 G5:1 D6:4 | C6:1 r:1 A5:1 r:1 B5:2 r:2 | E5:3 A5:1 E6:4 | D6:2 C6:2 B5:2 A5:2 | G#5:3 A5:1 B5:4 | A5:6 r:2',
        # the second voice of the chorus, below it
        'H': 'C5:3 E5:1 A5:4 | G5:1 r:1 E5:1 r:1 E5:2 r:2 | B4:3 D5:1 B5:4 | A5:1 r:1 E5:1 r:1 G5:2 r:2 | C5:3 E5:1 C6:4 | B5:1 r:1 G5:1 r:1 A5:2 r:2 | G5:3 A5:1 G5:2 E5:2 | E5:6 r:2',
        'H2': 'C5:3 E5:1 A5:4 | G5:1 r:1 E5:1 r:1 E5:2 r:2 | B4:3 D5:1 B5:4 | A5:1 r:1 E5:1 r:1 G5:2 r:2 | C5:3 E5:1 C6:4 | B5:2 A5:2 G5:2 E5:2 | E5:3 E5:1 G#5:4 | E5:6 r:2',
        # the guitar in the last lap: it holds while the tune moves and runs while the tune lands
        'K': 'A4:8 | E4:4 r:1 E4:1 G4:1 A4:1 | B4:8 | G4:4 r:1 G4:1 A4:1 B4:1 | C5:8 | A4:4 r:1 A4:1 B4:1 C5:1 | B4:4 E5:4 | C5:4 A4:2 r:2',
        # dip and leap: the same curve twice, a step lower, then only its first half, twice as fast, and a landing; the second time it leaps up again
        'D': 'C6:2 A5:2 E6:3 D6:1 | C6:2 A5:2 B5:4 | B5:2 G5:2 D6:3 C6:1 | B5:2 G5:2 A5:4 | A5:2 F5:2 C6:3 A5:1 | G5:2 E5:2 C6:3 G5:1 | B5:2 A5:2 G5:4 | A5:6 r:2',
        'D2': 'C6:2 A5:2 E6:3 D6:1 | C6:2 A5:2 B5:4 | B5:2 G5:2 D6:3 C6:1 | B5:2 G5:2 A5:4 | A5:2 F5:2 C6:3 A5:1 | C6:2 G5:2 E6:3 D6:1 | B5:2 D6:2 B5:4 | A5:6 r:2',
        # the guitar solo: long notes
        'C': 'E5:8 | D5:2 C5:2 A4:4 | B4:8 | G4:2 A4:2 B4:4 | C5:6 B4:2 | A4:4 E5:4 | D5:3 C5:1 B4:4 | A4:6 r:2',
        'C2': 'E5:4 G5:2 A5:2 | C6:8 | B5:4 G5:2 E5:2 | D5:2 E5:2 B4:4 | A4:2 C5:2 F5:4 | E5:6 r:2 | G5:3 D5:1 B4:4 | A4:6 r:2',
        # pit stop: the horn from far away
        'P': 'A5:1 A5:1 r:2 C6:4 | r:8 | G5:1 G5:1 r:2 B5:4 | r:8 | A5:1 A5:1 r:2 C6:4 | B5:2 A5:2 E5:4 | r:8 | r:8',
        # before the start: only the jumps, no landing
        'T': 'E5:3 A5:1 C6:4 | r:8 | E5:3 G5:1 B5:4 | r:8 | E5:3 A5:1 C6:4 | r:8 | D5:3 G5:1 D6:4 | r:8',
        'T2': 'E5:3 A5:1 C6:4 | r:8 | D5:3 G5:1 D6:4 | r:8 | E5:3 G#5:1 B5:4 | E5:3 G#5:1 B5:4 | G#5:3 B5:1 D6:4 | E6:4 r:4',
        # neck and neck: horn and guitar take turns, then run side by side into the last lap
        'Q': 'A5:1 A5:1 r:2 C6:2 B5:2 | A5:2 G5:2 E5:4 | r:8 | r:8 | A5:1 A5:1 r:2 C6:2 D6:2 | C6:2 B5:2 A5:4 | r:8 | r:8 | A5:1 A5:1 r:2 E6:2 D6:2 | C6:4 r:4 | G5:1 G5:1 r:2 B5:2 D6:2 | B5:4 r:4 | C6:2 A5:2 E6:3 D6:1 | C6:2 A5:2 C6:4 | D6:2 C6:2 B5:2 G5:2 | B5:6 r:2',
        'W': 'r:8 | r:8 | E4:1 E5:2 B4:1 D5:2 B4:2 | G4:2 A4:2 B4:4 | r:8 | r:8 | G4:1 G5:2 D5:1 E5:2 D5:2 | B4:2 C5:2 D5:4 | r:8 | r:4 A4:1 C5:1 E5:2 | r:8 | r:4 G4:1 B4:1 E5:2 | A4:4 C5:4 | A4:4 E5:4 | G5:2 E5:2 D5:2 B4:2 | G#4:6 r:2',
    },
    'sections': [
        # 0 on the grid; halfway the engines start and the riff gets its octave
        {'chords': 'Am Em Am Em Am Em Am Em', 'drums': 'drive', 'enter': 4, 'fill': 'lift', 'energy': 0.4,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}],
         'lead': [{'mel': 'R', 'voice': 'clean', 'from': 4}, {'mel': 'R', 'voice': 'clean', 'oct': 1, 'from': 8}]},
        # 1 go
        {'chords': 'Am Em Am Em Am Em Am Em', 'drums': 'drive2', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'chug', 'pat': 'eighths'}],
         'lead': {'mel': 'R', 'voice': 'od', 'then': 'R2', 'oct': 1}},
        # 2 verse
        {'chords': 'Am Em Am G/Am Am Em Am G/E', 'drums': 'drive', 'fill': 'short', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'steel'}],
         'lead': {'mel': 'A', 'voice': 'chip', 'then': 'A2'}},
        # 3 chorus: only here the strumming hand never stops
        {'chords': 'Am G Fmaj7 Em/Am Am G Fmaj7 E/Am', 'drums': 'drive2', 'fill': 'toms', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': {'mel': 'B', 'voice': 'chip', 'then': 'B2'}},
        # 4 the riff on two guitars, an octave apart, and the drummer takes half the speed: a moment to breathe
        {'chords': 'Am Em Am Em Am Em Am Em', 'drums': 'half2', 'energy': 0.65,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'clean'}],
         'lead': {'mel': 'R2', 'voice': 'od', 'then': 'R3', 'oct': 1, 'harm': -7}},
        # 5 dip and leap
        {'chords': 'Am/Em G/Am Fmaj7/C Em/Am Am/Em G/Am Fmaj7/C Em/Am', 'drums': 'train', 'fill': 'stop', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}],
         'lead': {'mel': 'D', 'voice': 'twin', 'then': 'D2'}},
        # 6 pit stop
        {'chords': 'Am7 Em7 Fmaj7 Am7 Am7 Em7 Fmaj7 Em7', 'drums': 'hats', 'energy': 0.25,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'clean'}],
         'lead': {'mel': 'P', 'voice': 'soft'}},
        # 7 back on the track
        {'chords': 'Am Em Am G Am G E E', 'drums': 'toms', 'fill': 'snare', 'energy': 0.55,
         'guitars': [{'type': 'chug', 'pat': 'accents'}, {'type': 'strum', 'pat': 'slow', 'inst': 'steel'}], 'arp': 'slow',
         'lead': {'mel': 'T', 'voice': 'chip', 'then': 'T2'}},
        # 8 chorus with two voices and the big guitars
        {'chords': 'Am G Fmaj7 Em/Am Am G Fmaj7 E/Am', 'drums': 'drive2', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'B', 'voice': 'twin', 'then': 'B2'}, {'mel': 'B', 'voice': 'chip', 'then': 'B2'}, {'mel': 'H', 'voice': 'soft', 'then': 'H2'}]},
        # 9 guitar solo: long notes, wide road, half speed; it takes a breath before the finish
        {'chords': 'Am Em Fmaj7 G/Am Am Em F/Fmaj7 G/Am', 'drums': 'half', 'fill': 'lift', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'clean'}],
         'lead': [{'mel': 'C', 'voice': 'od', 'then': 'C2'}, {'mel': 'C', 'voice': 'soft', 'then': 'C2'}]},
        # 10 neck and neck
        {'chords': 'Am Em Am G Am Em Fmaj7 G/E', 'drums': 'drive', 'fill': 'snare', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}],
         'lead': [{'mel': 'Q', 'voice': 'chip'}, {'mel': 'W', 'voice': 'od'}]},
        # 11 last lap: twin and chip side by side, the guitar in the gaps
        {'chords': 'Am G Fmaj7 Em/Am Am G Fmaj7 E/Am', 'drums': 'gallop', 'fill': 'toms', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'gallop'}],
         'lead': [{'mel': 'B', 'voice': 'twin', 'then': 'B2'}, {'mel': 'B', 'voice': 'chip', 'then': 'B2'}, {'mel': 'K', 'voice': 'od'}]},
        # 12 slowing down, waving
        {'chords': 'Am Em Am G/Am Am7 Em7 Fmaj7 Am7', 'drums': 'half', 'energy': 0.4,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': {'mel': 'A', 'voice': 'soft', 'then': 'P'}},
    ],
}
