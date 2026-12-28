# Snow level. E minor, cold and clear, then the sun comes out.
# The idea: a bell strikes the same high note again and again while the floor under it moves (step down, big leap up, small fall).
# The soft voice answers with two quick steps and a landing on the coldest note of the chord (F sharp over Em9, D over Cadd9).
SONG = {
    'name': 'Snow level',
    'kit': 40,
    'gains': {'lead': -0.5, 'harm': -1, 'pick': 1.5, 'pad': 2},
    'melodies': {
        # the bell theme, eight bars, and its second half with a longer climb
        'A': 'G5:2 F#5:2 D6:4 | B5:6 r:2 | G5:2 E5:2 D6:4 | G5:6 r:2 | A5:2 G5:2 E6:4 | C6:4 B5:2 A5:2 | G5:2 F#5:2 B5:4 | E5:6 r:2',
        'A2': 'G5:2 F#5:2 D6:4 | B5:6 A5:2 | G5:2 E5:2 D6:4 | E6:6 r:2 | C6:2 B5:2 A5:4 | G5:2 A5:2 C6:4 | B5:2 F#5:2 G5:4 | E5:6 r:2',
        # the same theme at half speed: the frozen lake; a bell answers from the other shore at the old speed
        'lake': 'G5:4 F#5:4 | D6:8 | B5:8 | r:8 | G5:4 E5:4 | D6:8 | G5:8 | r:8 | A5:4 G5:4 | E6:8 | C6:8 | B5:4 A5:4 | G5:4 F#5:4 | B5:8 | E5:8 | r:8',
        'shore': 'r:8 | r:8 | r:8 | G5:2 F#5:2 D6:4 | r:8 | r:8 | r:8 | G5:2 E5:2 D6:4 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | G5:2 F#5:2 B5:4',
        # the first and the last glints
        'glint': 'G5:2 F#5:2 D6:4 | B5:6 r:2 | r:8 | r:8 | G5:2 E5:2 D6:4 | G5:6 r:2 | r:8 | r:8',
        'last': 'G5:2 F#5:2 D6:4 | B5:6 r:2 | r:8 | r:8 | G5:2 F#5:2 B5:4 | E5:8 | r:8 | r:8',
        # a slow line under the bell
        'under': 'B4:8 | E5:4 F#5:4 | E5:8 | D5:4 C5:4 | C5:8 | E5:4 G5:4 | B4:4 D5:4 | B4:6 r:2',
        'under2': 'B4:8 | E5:8 | C5:4 E5:4 | G5:6 r:2 | E5:4 C5:4 | E5:4 G5:4 | D5:4 B4:4 | B4:6 r:2',
        # the high soft voice
        'C': 'r:4 G5:2 B5:2 | F#5:6 r:2 | r:4 G5:2 C6:2 | D6:6 r:2 | r:4 A5:2 B5:2 | E6:4 D6:2 C6:2 | B5:4 A5:2 G5:2 | E5:6 r:2',
        'C2': 'r:4 G5:2 B5:2 | F#5:6 r:2 | r:4 G5:2 C6:2 | D6:4 E6:4 | C6:6 B5:2 | A5:4 G5:4 | F#5:4 B5:4 | E5:6 r:2',
        # the same tune low on the steel guitar when the ice melts; its end climbs towards the chorus
        'C3': 'r:4 G4:2 B4:2 | F#4:6 r:2 | r:4 G4:2 C5:2 | D5:4 E5:4 | C5:6 B4:2 | A4:4 G4:4 | F#4:4 A4:4 | D5:6 r:2',
        # the chorus: four wide bars (long and short, short and long), then two waves of quarters that roll into a long note;
        # the second wave tumbles in thirds (B G A F#): the first time it swings back up to the B, the second time it comes home to the E
        'B': 'E6:6 D6:2 | D6:2 B5:6 | C6:6 A5:2 | A5:2 G5:6 | A5:2 B5:2 C6:2 E6:2 | D6:6 r:2 | B5:2 G5:2 A5:2 F#5:2 | B5:6 r:2',
        'B2': 'E6:6 D6:2 | D6:2 B5:6 | C6:6 A5:2 | A5:2 G5:6 | A5:2 B5:2 C6:2 E6:2 | D6:6 r:2 | B5:2 G5:2 A5:2 F#5:2 | E5:6 r:2',
        'B3': 'E6:6 D6:2 | D6:2 B5:6 | C6:6 A5:2 | A5:2 G5:6 | A5:2 B5:2 C6:2 E6:2 | D6:6 r:2 | E6:4 B5:4 | E5:6 r:2',
        'sparks': 'r:4 G5:2 D6:2 | r:4 B5:2 G5:2 | r:4 G5:2 E5:2 | r:4 B5:2 D6:2 | r:8 | r:4 A5:2 F#5:2 | r:8 | r:4 G5:2 B5:2',
        # the guitar by the fire
        'D': 'B4:3 D5:3 E5:2 | G5:6 r:2 | F#5:3 E5:3 D5:2 | A4:6 r:2 | C5:3 A4:3 C5:2 | E5:6 D5:2 | B4:3 A4:3 G4:2 | E4:6 r:2',
        'D2': 'B4:3 D5:3 E5:2 | G5:6 r:2 | F#5:3 A5:3 F#5:2 | D5:6 r:2 | C5:3 D5:3 E5:2 | G5:6 E5:2 | B4:3 A4:3 G4:2 | E4:6 r:2',
        # crystals: stacked fifths on the three cold chords
        'ice': 'E4:2 B4:2 F#5:4 | E5:2 B4:6 | A4:2 E5:2 B5:4 | A5:2 E5:6 | E4:2 B4:2 F#5:4 | G5:2 F#5:2 B4:4 | C4:2 G4:2 D5:4 | E5:2 D5:2 G4:4',
    },
    'sections': [
        # 0 first flakes
        {'chords': 'Em9 Em9 Asus2 Asus2 Em9 Em9 Cadd9 Am7', 'drums': 'none', 'energy': 0.2,
         'guitars': [{'type': 'pick', 'pat': 'harp', 'inst': 'nylon'}],
         'lead': {'mel': 'glint', 'voice': 'bell', 'from': 8}},
        # 1 the bell theme over slow strumming; halfway the brushes begin
        {'chords': 'Em9 Cadd9 Am7 Em9 Em9 Cadd9 Am7 Em7', 'drums': 'lofi', 'enter': 4, 'energy': 0.32,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'nylon'}],
         'lead': {'mel': 'A', 'voice': 'bell', 'then': 'A2'}},
        # 2 a voice answers
        {'chords': 'Em9 Cadd9 Asus2/Am7 Em9 Em9 Cadd9 Am7/Asus2 Em9', 'drums': 'lofi', 'fill': 'short', 'energy': 0.4,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': {'mel': 'C', 'voice': 'soft', 'then': 'C2'}},
        # 3 the chorus, still small: a steel guitar sings it an octave lower
        {'chords': 'Cadd9/G Am7/Em7 Am7/D Em9 Cadd9/G Am7/Em7 Am7/D Em7', 'drums': 'half', 'crash': False, 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'steel'}, {'type': 'pick', 'pat': 'broad', 'inst': 'nylon'}],
         'lead': [{'mel': 'B', 'voice': 'steel', 'then': 'B2', 'oct': -1}, {'mel': 'sparks', 'voice': 'bell'}]},
        # 4 crystals
        {'chords': 'Em9 Asus2 Em9 Cadd9 Em9 Asus2 Em9 Cadd9', 'drums': 'lofi', 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'harp', 'inst': 'nylon'}], 'arp': 'slow',
         'lead': {'mel': 'ice', 'voice': 'clean'}},
        # 5 bell and voice together, and a clean guitar walks an octave below the bell
        {'chords': 'Em9 Cadd9 Am7 Em9 Em9 Cadd9 Am7 Em7', 'drums': 'half', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': [{'mel': 'A', 'voice': 'bell', 'then': 'A2'}, {'mel': 'A', 'voice': 'clean', 'then': 'A2', 'oct': -1}, {'mel': 'under', 'voice': 'soft', 'then': 'under2'}]},
        # 6 the frozen lake
        {'chords': 'Em9 Em9 Cadd9 Cadd9 Am7 Am7/Asus2 Em9 Em9', 'drums': 'none', 'energy': 0.2,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'nylon'}],
         'lead': [{'mel': 'lake', 'voice': 'soft'}, {'mel': 'shore', 'voice': 'bell'}]},
        # 7 thaw: first only the strings, then drums and the voice's tune on the guitar
        {'chords': 'Asus2 Am7 Em9 Em7 Em9 Cadd9 Am7/Asus2 D', 'drums': 'half', 'enter': 4, 'crash': False, 'fill': 'lift', 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'clean'}, {'type': 'strum', 'pat': 'slow', 'inst': 'steel'}],
         'lead': {'mel': 'C3', 'voice': 'steel', 'from': 8}},
        # 8 the chorus in the sun, a bright chip and the soft voice, with a second one below
        {'chords': 'Cadd9/G Am7/Em7 Am7/D Em Cadd9/G Am7/Em7 Am7/D Em', 'drums': 'half2', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}], 'arp': 'slow',
         'lead': [{'mel': 'B', 'voice': 'chip', 'then': 'B2', 'harm': -5}, {'mel': 'B', 'voice': 'soft', 'then': 'B2'}]},
        # 9 the guitar by the fire
        {'chords': 'G D Am7 Em G D Am7 Em', 'drums': 'half', 'fill': 'short', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'twelve'}],
         'lead': {'mel': 'D', 'voice': 'steel', 'then': 'D2'}},
        # 10 the bell theme, running downhill
        {'chords': 'Em9 Cadd9 Am7 Em7 Em9 Cadd9 Am7 Em', 'drums': 'drive', 'fill': 'toms', 'energy': 0.8,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}], 'arp': 'up',
         'lead': [{'mel': 'A', 'voice': 'twin', 'then': 'A2'}, {'mel': 'A', 'voice': 'bell', 'then': 'A2'}]},
        # 11 everything shines
        {'chords': 'Cadd9/G Am7/Em7 Am7/D Em Cadd9/G Am7/Em7 Am7/D Em', 'drums': 'half2', 'fill': 'stop', 'energy': 0.9,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'strum', 'pat': 'push', 'inst': 'twelve'}],
         'lead': [{'mel': 'B', 'voice': 'twin', 'then': 'B3', 'harm': -5}, {'mel': 'sparks', 'voice': 'bell'}]},
        # 12 quiet again
        {'chords': 'Em9 Cadd9 Am7 Em9 Em9 Asus2 Em9 Em9', 'drums': 'none', 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'harp', 'inst': 'nylon'}],
         'lead': {'mel': 'A', 'voice': 'bell', 'then': 'last'}},
    ],
}
