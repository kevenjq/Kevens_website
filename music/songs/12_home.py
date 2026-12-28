# Home again: the way back. A minor and E minor share one note, the E, and that note is home.
# home  = the theme: the picked chord as a swing (A C A over Am, G B G over Em) that falls back to the same E, then two small steps.
#         The third time it does not fall but finds the high E, and comes down by steps. The first time through it is not there yet and stays on the B (out).
# again = the chorus: the falling third with which one is called in for dinner (G E over Em, C A over Am). The band strikes first, the call comes after it;
#         four bars in E minor, the same four bars a fourth higher in A minor.
# road  = the train: a bar of wheels (2 2 1 1 2), a bar of whistle. The wheels start higher each time, the whistles climb G A B, the last one is home.
#         When it comes again it goes faster: two bars of wheels without a whistle, and the whistle stays open on the B.
#         Then the whole tune a fourth higher in A minor, and there it arrives.
# steps = the guitar's answer: down to the fifth, up the chord, and it ends with the call.
# The end: the power chords go first, then the chip (theme, half of it, only the call), then the drums, the strumming, the music box. Picking and bass stay.
# The last chord is Am, so that the first Em of the title screen is the one that comes home.
SONG = {
    'name': 'Home again',
    'kit': 8,
    'gains': {'strum': 0.5, 'pick': 1, 'pad': 2, 'power': -2, 'mute': -1, 'lead': 0.3, 'harm': 0.5},
    'melodies': {
        'home': 'A5:2 C6:1 A5:1 E5:4 | G5:2 A5:4 r:2 | G5:2 B5:1 G5:1 E5:4 | F#5:2 G5:4 r:2 | '
                'A5:2 C6:1 D6:1 E6:4 | D6:2 C6:4 r:2 | B5:2 A5:1 F#5:1 G5:4 | E5:6 r:2',
        'out': 'A5:2 C6:1 A5:1 E5:4 | G5:2 A5:4 r:2 | G5:2 B5:1 G5:1 E5:4 | F#5:2 G5:4 r:2 | '
               'A5:2 C6:1 D6:1 E6:4 | D6:2 C6:4 r:2 | B5:2 A5:1 F#5:1 G5:4 | B5:6 r:2',
        # the same, answered from across the valley a little more than a bar later
        'echo': 'r:8 | r:2 A5:2 C6:1 A5:1 E5:2 | r:8 | r:2 G5:2 B5:1 G5:1 E5:2 | '
                'r:8 | r:2 A5:2 C6:1 D6:1 E6:2 | r:8 | r:2 B5:2 A5:1 F#5:1 G5:2',
        # the low half first, so that the second call comes from nearer by
        'again': 'r:2 G5:2 E5:4 | r:2 A5:2 F#5:4 | r:2 B5:2 G5:2 F#5:2 | E5:6 r:2 | '
                 'r:2 C6:2 A5:4 | r:2 D6:2 B5:4 | r:2 E6:2 C6:2 B5:2 | A5:6 r:2',
        # the big guitar a third below, only the last time
        'again_low': 'r:2 E5:2 C5:4 | r:2 F#5:2 D5:4 | r:2 G5:2 E5:2 D5:2 | B4:6 r:2 | '
                     'r:2 A5:2 F5:4 | r:2 B5:2 G5:4 | r:2 C6:2 A5:2 G5:2 | E5:6 r:2',
        'steps': 'r:8 | r:8 | r:8 | E4:1 B3:1 E4:1 F#4:1 G4:2 E4:2 | r:8 | r:8 | r:8 | A4:1 E4:1 A4:1 B4:1 C5:2 A4:2',
        'road': 'B4:2 G4:2 A4:1 G4:1 E4:2 | G4:6 r:2 | D5:2 B4:2 C5:1 B4:1 G4:2 | A4:6 r:2 | '
                'E5:2 C5:2 D5:1 C5:1 G4:2 | B4:6 r:2 | C5:2 A4:2 B4:1 A4:1 G4:2 | E4:6 r:2',
        'road2': 'B4:2 G4:2 A4:1 G4:1 E4:2 | G4:6 r:2 | D5:2 B4:2 C5:1 B4:1 G4:2 | A4:6 r:2 | '
                 'E5:2 C5:2 D5:1 C5:1 G4:2 | D5:2 B4:2 C5:1 B4:1 G4:2 | A4:2 B4:2 C5:4 | B4:6 r:2',
        'road_am': 'E5:2 C5:2 D5:1 C5:1 A4:2 | C5:6 r:2 | G5:2 E5:2 F5:1 E5:1 C5:2 | D5:6 r:2 | '
                   'A5:2 F5:2 G5:1 F5:1 C5:2 | E5:6 r:2 | F5:2 D5:2 E5:1 D5:1 C5:2 | A4:6 r:2',
        'road_am2': 'E5:2 C5:2 D5:1 C5:1 A4:2 | C5:6 r:2 | G5:2 E5:2 F5:1 E5:1 C5:2 | D5:6 r:2 | '
                    'A5:2 F5:2 G5:1 F5:1 C5:2 | G5:2 E5:2 F5:1 E5:1 C5:2 | F5:4 E5:2 D5:2 | A4:6 r:2',
        # the call from far away, before the way begins and when it is over
        'far': 'r:8 | r:8 | r:2 C6:2 A5:4 | r:8 | r:8 | r:8 | r:2 G5:2 E5:4 | r:8 | '
               'r:8 | r:8 | r:2 E6:2 C6:4 | r:8 | r:8 | r:8 | r:2 B5:2 G5:4 | r:8',
        'near': 'r:8 | r:8 | r:2 E6:2 C6:4 | r:8 | r:8 | r:8 | r:2 B5:2 G5:4 | r:8 | '
                'r:8 | r:8 | r:2 C6:2 A5:4 | r:8 | r:8 | r:8 | r:2 G5:2 E5:4 | r:8',
        # the chip takes its leave: the theme, then only its swing, then only the call
        'farewell': 'A5:2 C6:1 A5:1 E5:4 | G5:2 A5:4 r:2 | G5:2 B5:1 G5:1 E5:4 | F#5:2 G5:4 r:2 | '
                    'A5:2 C6:1 D6:1 E6:4 | D6:2 C6:4 r:2 | B5:2 A5:1 F#5:1 G5:4 | E5:6 r:2 | '
                    'A5:2 C6:1 A5:1 E5:4 | r:8 | G5:2 B5:1 G5:1 E5:4 | r:8 | r:2 C6:2 A5:4 | r:8 | r:2 G5:2 E5:4 | r:8',
    },
    'sections': [
        # 0 dusk, somewhere far from home; halfway the drummer picks up his bag
        {'chords': 'Am Am Em Em Am Am Em Em', 'drums': 'lofi', 'enter': 4, 'energy': 0.27,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': {'mel': 'far', 'voice': 'bell'}},
        # 1 the first steps
        {'chords': 'Am Em Am Em Am Em C G/Em', 'drums': 'lofi', 'energy': 0.4,
         'guitars': [{'type': 'pick', 'pat': 'roll', 'inst': 'clean'}],
         'lead': {'mel': 'out', 'then': 'home', 'voice': 'soft'}},
        # 2 the band falls in
        {'chords': 'Am C/G Am Em Fmaj7/Am C/G C G/Em', 'drums': 'half', 'fill': 'short', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}],
         'lead': {'mel': 'out', 'then': 'home', 'voice': 'chip', 'harm': -5, 'harm_later': True}},
        # 3 the call
        {'chords': 'C/D Em F/G Am C/D Em F/G Am', 'drums': 'half2', 'fill': 'snare', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'again', 'voice': 'twin', 'harm': -7, 'harm_later': True}, {'mel': 'steps', 'voice': 'clean'}]},
        # 4 on the train, a steel guitar at the window
        {'chords': 'Em G/D C/G Am/Em Em G/D C/G Am/Em', 'drums': 'train', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'nylon'}],
         'lead': {'mel': 'road', 'voice': 'steel', 'then': 'road2'}},
        # 5 the same tune a fourth higher on the big guitar, under it the engine in muted eighths, and now the train really runs
        {'chords': 'Am C/G F/C Dm/Am Am C/G F/C Dm/Am', 'drums': 'gallop', 'fill': 'short', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'eighths'}],
         'lead': [{'mel': 'road_am', 'voice': 'od', 'then': 'road_am2'}, {'mel': 'road_am', 'voice': 'soft', 'then': 'road_am2'}]},
        # 6 night, a music box and its echo
        {'chords': 'Am Em Am Em Am Em Am Em', 'drums': 'none', 'energy': 0.25,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'steel'}],
         'lead': [{'mel': 'out', 'then': 'home', 'voice': 'bell'}, {'mel': 'echo', 'voice': 'soft'}]},
        # 7 the last mile; halfway the drummer falls in
        {'chords': 'Am Em Am Em Am Em F G', 'drums': 'half', 'enter': 4, 'crash': False, 'fill': 'snare', 'energy': 0.5,
         'guitars': [{'type': 'chug', 'pat': 'eighths'}, {'type': 'pick', 'pat': 'six', 'inst': 'clean'}], 'arp': 'slow'},
        # 8 the first lights: the theme with everything
        {'chords': 'Am Em C G/Em Fmaj7/Am C/G Am Em', 'drums': 'drive', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}, {'type': 'chug', 'pat': 'half'}],
         'lead': {'mel': 'out', 'then': 'home', 'voice': 'twin', 'harm': -5, 'harm_later': True}},
        # 9 at the door; strumming and power chords knock together (3 3 2)
        {'chords': 'C/D Em F/G Am C/D Em F/G Am', 'drums': 'drive2', 'fill': 'short', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'again', 'voice': 'chip', 'harm': -7}, {'mel': 'again_low', 'voice': 'od', 'from': 8}, {'mel': 'steps', 'voice': 'clean', 'oct': 1}]},
        # 10 the big guitars have gone; the chip says goodbye, and at the end the drummer
        {'chords': 'Am Em Am Em Am Em Am Em', 'drums': 'half', 'fill': 'stop', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}, {'type': 'pick', 'pat': 'roll', 'inst': 'clean'}],
         'lead': {'mel': 'farewell', 'voice': 'chip'}},
        # 11 the last strums and the music box
        {'chords': 'Am Am Em Em Am Am Em Em', 'drums': 'none', 'energy': 0.35,
         'guitars': [{'type': 'strum', 'pat': 'long', 'inst': 'steel'}, {'type': 'pick', 'pat': 'roll', 'inst': 'clean'}],
         'lead': {'mel': 'near', 'voice': 'bell'}},
        # 12 picking and bass, the lamp stays on. One string goes G A, then D E: the small steps of the theme stay in the guitar
        {'chords': 'Am7/Am Am7/Am Em7/Em Em7/Em Am7/Am Am7/Am Em7/Em Am', 'drums': 'none', 'energy': 0.2, 'pad': False,
         'guitars': [{'type': 'pick', 'pat': 'roll', 'inst': 'clean'}]},
    ],
}
