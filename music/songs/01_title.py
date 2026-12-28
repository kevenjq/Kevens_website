# Title screen, E minor. The theme is one small call that climbs a step each time (G B A, A C B, B D C).
# Twice it falls home to the low E; the third time it lands on the high one. The start asks with two calls, the end gives the answer.
# When the theme is repeated, the third call takes a run-up (G A | B D C D | E): the plain call first, then the same one alive.
SONG = {
    'name': 'Title screen',
    'kit': 16,
    'gains': {'pad': 5, 'lead': 1.2, 'drums': -0.5, 'strum': 0.5},
    'melodies': {
        # the theme; A stays open on F sharp, A2 takes the run-up and goes the one step further, home
        'A': 'G5:3 B5:3 A5:2 | E5:6 r:2 | A5:3 C6:3 B5:2 | E5:6 r:2 | B5:3 D6:3 C6:2 | E6:6 r:2 | D6:2 B5:2 A5:2 G5:2 | F#5:6 r:2',
        'A2': 'G5:3 B5:3 A5:2 | E5:6 r:2 | A5:3 C6:3 B5:2 | E5:4 r:2 G5:1 A5:1 | B5:3 D6:3 C6:1 D6:1 | E6:6 r:2 | D6:2 B5:2 A5:2 F#5:2 | E5:6 r:2',
        # and once, at the very top of the song, home is the high E
        'A3': 'G5:3 B5:3 A5:2 | E5:6 r:2 | A5:3 C6:3 B5:2 | E5:4 r:2 G5:1 A5:1 | B5:3 D6:3 C6:1 D6:1 | E6:6 r:2 | D6:2 B5:2 A5:2 D6:2 | E6:6 r:2',
        # the second thought is a sigh: on every chord the melody leans on the ninth, looks up and lets go
        'B': 'B5:2 C6:4 B5:2 | A5:4 E5:4 | F#5:2 G5:4 F#5:2 | E5:6 r:2 | D6:2 E6:4 D6:2 | C6:4 G5:4 | A5:3 B5:3 D6:2 | A5:6 r:2',
        'B2': 'B5:2 C6:4 B5:2 | A5:4 E5:4 | F#5:2 G5:4 F#5:2 | E5:6 r:2 | D6:2 E6:4 D6:2 | C6:4 A5:4 | F#5:2 G5:4 F#5:2 | E5:6 r:2',
        # the bridge, for the guitar: the three steps of the call begun from another one (a step down, a fourth down, a third up)
        'C': 'F#5:4 E5:2 B4:2 | D5:6 r:2 | E5:4 D5:2 A4:2 | C5:6 r:2 | D5:4 C5:2 G4:2 | B4:6 r:2 | C5:2 D5:2 E5:2 G5:2 | F#5:6 r:2',
        'C2': 'F#5:4 E5:2 B4:2 | D5:6 r:2 | E5:4 D5:2 A4:2 | C5:6 r:2 | D5:4 C5:2 G4:2 | B4:6 r:2 | E5:2 F#5:2 G5:2 A5:2 | B5:6 r:2',
        # the riff starts on three open strings, E A D; later the guitar answers the theme with its first notes
        'riff': 'E4:1 A4:1 D5:1 B4:3 G4:2 | A4:6 r:2 | E4:1 A4:1 D5:1 E5:3 D5:2 | B4:6 r:2 | E4:1 A4:1 D5:1 B4:3 G4:2 | A4:6 r:2 | E4:1 G4:1 C5:1 E5:3 D5:2 | A4:6 r:2',
        'reply': 'r:8 | r:1 E4:1 A4:1 D5:1 B4:4 | r:8 | r:1 E4:1 A4:1 D5:1 C5:4 | r:8 | r:1 G4:1 C5:1 D5:1 E5:4 | r:8 | r:1 A4:1 D5:1 E5:1 F#5:4',
        'reply2': 'r:8 | r:1 E4:1 A4:1 D5:1 B4:4 | r:8 | r:1 E4:1 A4:1 D5:1 C5:4 | r:8 | r:1 G4:1 C5:1 D5:1 E5:4 | r:8 | r:1 B4:1 D5:1 E5:1 G5:4',
        'call': 'r:8 | r:8 | r:8 | r:8 | G5:3 B5:3 A5:2 | E5:6 r:2 | r:8 | r:8 | A5:3 C6:3 B5:2 | E5:6 r:2 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        # the whole theme, one note a bar; before each landing one small step, so that it sings and does not strike like a clock
        'slow': 'G5:8 | B5:8 | A5:6 G5:2 | E5:8 | A5:8 | C6:8 | B5:6 G5:2 | E5:8 | B5:8 | D6:8 | C6:6 D6:2 | E6:8 | D6:8 | B5:8 | A5:6 G5:2 | F#5:8',
        'rise': 'C5:8 | E5:8 | D5:8 | F#5:8',
        'end': 'B5:3 D6:3 C6:1 D6:1 | E6:6 r:2 | r:8 | r:8 | D6:2 B5:2 A5:2 F#5:2 | E5:6 r:2 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        'bye': 'G5:3 B5:3 A5:2 | E5:6 r:2 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
    },
    'sections': [
        # 0 a guitar, Em and Am, and the bass; after four bars the drummer joins and a small voice asks twice
        {'chords': 'Em Am Em Am Am Em Em Am', 'drums': 'half', 'enter': 2, 'fill': 'toms', 'energy': 0.42,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': {'mel': 'call', 'voice': 'soft'}},
        # 1 the theme, and the whole band with it
        {'chords': 'Em Am G/C D Em Am G/C D/Em', 'drums': 'drive', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}],
         'lead': {'mel': 'A', 'voice': 'chip', 'then': 'A2'}},
        # 2 the second thought: one guitar picks, another one sings it an octave lower; the second time the small voice joins in above
        {'chords': 'Am Em C D Am Em C/D Em', 'drums': 'half', 'crash': False, 'fill': 'short', 'energy': 0.5,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}, {'type': 'strum', 'pat': 'slow', 'inst': 'steel'}],
         'lead': [{'mel': 'B', 'voice': 'clean', 'then': 'B2', 'oct': -1}, {'mel': 'B2', 'voice': 'soft', 'from': 8}]},
        # 3 the theme again, two chip voices, and the amplifier is switched on
        {'chords': 'Em Am G/C D Em Am G/C D/Em', 'drums': 'drive2', 'fill': 'toms', 'energy': 0.82,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'strum', 'pat': 'slow', 'inst': 'nylon'}, {'type': 'chug', 'pat': 'open'}],
         'lead': {'mel': 'A', 'voice': 'twin', 'then': 'A2'}},
        # 4 only the band: the open string riff
        {'chords': 'Em/Am Am/Em Em/Am C/D Em/Am Am/Em Em/Am C/D', 'drums': 'half2', 'fill': 'snare', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'steel'}],
         'lead': {'mel': 'riff', 'voice': 'steel', 'harm': 2, 'harm_later': True}},
        # 5 the second thought at full speed
        {'chords': 'Am Em C D Am Em C/D Em', 'drums': 'drive', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'chug', 'pat': 'gaps'}],
         'fill': 'stop', 'lead': {'mel': 'B', 'voice': 'chip', 'then': 'B2', 'harm': -5, 'harm_later': True}},
        # 6 the drop: the whole theme on a music box, one note a bar
        {'chords': 'Em Am Am Em G C D/Em Am/D', 'drums': 'none', 'crash': False, 'energy': 0.22,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'steel'}],
         'lead': {'mel': 'slow', 'voice': 'bell'}},
        # 7 the guitar tells its part
        {'chords': 'Em9/Em7 Am7 Em7 C/D Em9/Em7 Am7 Em7 C/B7', 'drums': 'lofi', 'energy': 0.4,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': {'mel': 'C', 'voice': 'steel', 'then': 'C2'}},
        # 8 it gathers; nobody sings, only the last four bars climb towards the first note of the theme
        {'chords': 'Em Em Am Am Em Em C D', 'drums': 'toms', 'fill': 'lift', 'energy': 0.62,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}, {'type': 'chug', 'pat': 'half'}], 'arp': 'up',
         'lead': {'mel': 'rise', 'voice': 'od', 'from': 12}},
        # 9 the theme again, and now the guitar replies
        {'chords': 'Em Am G/C D Em Am G/C D/Em', 'drums': 'drive2', 'fill': 'toms', 'energy': 0.9,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'A', 'voice': 'chip', 'then': 'A2'}, {'mel': 'reply', 'voice': 'steel', 'then': 'reply2'}]},
        # 10 the second thought as wide as it gets: half time, only strumming, and a guitar an octave below the chip
        {'chords': 'Am Em C D Am Em C/D Em', 'drums': 'half', 'fill': 'snare', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': [{'mel': 'B', 'voice': 'chip', 'then': 'B2'}, {'mel': 'B', 'voice': 'od', 'then': 'B2', 'oct': -1}]},
        # 11 the theme with everybody running: two chip voices, a second singer, the guitar below
        {'chords': 'Em Am G/C D Em Am G/C D/Em', 'drums': 'gallop', 'fill': 'stop', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'gallop'}],
         'lead': [{'mel': 'A', 'voice': 'twin', 'then': 'A3', 'harm': -5}, {'mel': 'A', 'voice': 'od', 'then': 'A3', 'oct': -1}]},
        # 12 the answer, and home; the music box has the last word, which is the first
        {'chords': 'G/C Em D/Em Am Em Am Em Em', 'drums': 'none', 'crash': False, 'energy': 0.32,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': [{'mel': 'end', 'voice': 'soft'}, {'mel': 'bye', 'voice': 'bell', 'from': 8}]},
    ],
}
