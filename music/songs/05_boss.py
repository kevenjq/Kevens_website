# Boss door. A long corridor, a door that knocks from the inside, and somebody small who goes in anyway.
#   A  the verse: a top note and two knocks on the low E (B, E, E), then a turn; the top note walks up B, D, C, E
#   D  the storm: two steps up, a sigh down (C to B, D to C), then twice as fast (E to D, A to G) into the F# of the B7.
#      The first time the wave breaks and falls all the way back, the second time it climbs on to the high B
#   C  the chorus: three stairs (C, D, E minor), each one a step higher; the second time a B7 makes us wait for the high E (C, D, D sharp, E)
#   R  the riff: the verse turned round, two knocks and then the top note (E E B, E E A, E E G); the fourth time it knocks louder (E E D)
SONG = {
    'name': 'Boss door',
    'kit': 16,
    'gains': {'power': -3, 'mute': -1, 'lead': -1, 'pad': 4, 'pick': 1.5},   # heavy, not aggressive: the tune stays in front of the wall
    'melodies': {
        'A': 'B4:3 E4:3 E4:2 | G4:3 F#4:1 E4:4 | B4:3 E4:3 E4:2 | D5:3 C5:1 B4:4 | C5:3 E4:3 E4:2 | A4:3 B4:1 C5:4 | B4:4 A4:4 | F#4:6 r:2',
        'A2': 'B4:3 E4:3 E4:2 | G4:3 F#4:1 E4:4 | B4:3 E4:3 E4:2 | D5:3 C5:1 B4:4 | E5:3 C5:3 A4:2 | B4:3 A4:1 F#4:4 | G4:3 F#4:1 E4:4 | r:8',
        'D': 'E4:2 G4:2 C5:3 B4:1 | B4:6 r:2 | E4:2 G4:2 D5:3 C5:1 | C5:6 r:2 | A4:2 C5:2 E5:3 D5:1 | C5:2 E5:2 A5:3 G5:1 | F#5:4 D#5:2 B4:2 | F#4:6 r:2',
        'D2': 'E4:2 G4:2 C5:3 B4:1 | B4:6 r:2 | E4:2 G4:2 D5:3 C5:1 | C5:6 r:2 | A4:2 C5:2 E5:3 D5:1 | C5:2 E5:2 A5:3 G5:1 | F#5:3 D#5:1 F#5:2 A5:2 | B5:6 r:2',
        'C': 'E5:2 G5:2 C6:4 | B5:3 A5:1 G5:4 | F#5:2 A5:2 D6:4 | C6:3 B5:1 A5:4 | G5:2 B5:2 E6:4 | D6:3 B5:1 G5:4 | A5:3 G5:1 F#5:2 D5:2 | E5:6 r:2',
        'C2': 'E5:2 G5:2 C6:4 | B5:3 A5:1 G5:4 | F#5:2 A5:2 D6:4 | C6:3 B5:1 A5:4 | F#5:2 B5:2 D#6:4 | B5:3 A5:1 B5:2 D#6:2 | E6:8 | r:8',
        # the second hero, a third or a fourth below the chorus and above the storm
        'Ch': 'C5:2 E5:2 G5:4 | G5:3 F#5:1 E5:4 | D5:2 F#5:2 A5:4 | A5:3 G5:1 F#5:4 | E5:2 G5:2 B5:4 | B5:3 G5:1 E5:4 | F#5:3 E5:1 D5:2 B4:2 | B4:6 r:2',
        'Ch2': 'C5:2 E5:2 G5:4 | G5:3 F#5:1 E5:4 | D5:2 F#5:2 A5:4 | A5:3 G5:1 F#5:4 | D#5:2 F#5:2 B5:4 | F#5:3 D#5:1 F#5:2 B5:2 | B5:8 | r:8',
        'Dh': 'G4:2 B4:2 E5:3 D5:1 | D5:6 r:2 | G4:2 C5:2 G5:3 E5:1 | E5:6 r:2 | C5:2 E5:2 A5:3 G5:1 | E5:2 A5:2 C6:3 B5:1 | B5:3 A5:1 B5:2 D#6:2 | D#6:6 r:2',
        'R': 'E4:1 E4:1 B4:2 E4:1 E4:1 A4:2 | E4:1 E4:1 G4:2 F#4:2 D4:2 | E4:1 E4:1 B4:2 E4:1 E4:1 A4:2 | G4:2 D4:2 E4:4 | '
             'E4:1 E4:1 B4:2 E4:1 E4:1 A4:2 | E4:1 E4:1 G4:2 F#4:2 D4:2 | E4:1 E4:1 D5:2 E4:1 E4:1 B4:2 | A4:2 G4:2 E4:4',
        # the duel: the door plays two bars of the riff, the small one answers higher and higher
        'door': 'E4:1 E4:1 B4:2 E4:1 E4:1 A4:2 | G4:2 D4:2 E4:4 | r:8 | r:8',
        'hero': 'r:8 | r:8 | E5:1 E5:1 B5:2 E5:1 E5:1 C6:2 | B5:2 A5:2 E5:4 | r:8 | r:8 | E5:1 E5:1 C6:2 E5:1 E5:1 D6:2 | C6:2 B5:2 A5:4',
        'hero2': 'r:8 | r:8 | E5:1 E5:1 B5:2 E5:1 E5:1 D6:2 | B5:2 A5:2 G5:4 | r:8 | r:8 | F#5:1 F#5:1 B5:2 F#5:1 F#5:1 D#6:2 | B5:8',
        'home': 'B4:3 E4:3 E4:2 | G4:3 F#4:1 E4:4 | r:8 | r:8 | C5:3 E4:3 E4:2 | A4:3 G4:1 E4:4 | r:8 | r:8 | B4:3 E4:3 E4:2 | D5:3 C5:1 B4:4 | r:8 | r:8 | A4:3 E4:3 E4:2 | G4:3 F#4:1 E4:4 | r:8 | r:8',
    },
    'sections': [
        # 0 the corridor; after four bars something begins to thump in the dark
        {'chords': 'Em Em Am Am Em Em Am B7', 'drums': 'toms', 'enter': 2, 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'clean'}]},
        # 1 the door knocks
        {'chords': 'Em Em Em Em Am Am Em Em', 'drums': 'toms', 'energy': 0.5, 'fill': 'short',
         'guitars': [{'type': 'chug', 'pat': 'half'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': [{'mel': 'R', 'voice': 'od'}, {'mel': 'R', 'voice': 'soft'}]},
        # 2 the first verse, heavy and slow, on a clean guitar, so that the storm has somewhere to grow: the power chords strike with the two knocks of the tune
        {'chords': 'Em Em C B7 Em Em Am/B7 Em', 'drums': 'half2', 'energy': 0.58, 'fill': 'snare',
         'guitars': [{'type': 'chug', 'pat': 'gaps'}, {'type': 'strum', 'pat': 'slow', 'inst': 'steel'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'clean'}, {'mel': 'A', 'then': 'A2', 'voice': 'soft'}]},
        # 3 the storm comes up
        {'chords': 'Em C Am B7 Em C Am B7', 'drums': 'gallop', 'energy': 0.7, 'fill': 'toms',
         'guitars': [{'type': 'chug', 'pat': 'gallop'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': [{'mel': 'D', 'then': 'D2', 'voice': 'od'}, {'mel': 'D', 'then': 'D2', 'voice': 'soft'}]},
        # 4 the chorus; the small one sings it alone, the guitar joins at the second stair
        {'chords': 'C D Em D/Em Am7 D B7 Em', 'drums': 'drive', 'energy': 0.85, 'fill': 'short',
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'chip'}, {'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'C2', 'voice': 'od', 'oct': -1, 'from': 8}]},
        # 5 footsteps: no melody and no distortion, only toms and picking
        {'chords': 'Em Em Am Am Em Em Am Em', 'drums': 'toms', 'energy': 0.55, 'fill': 'toms',
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'steel'}]},
        # 6 the second verse, the small one sings it, then both
        {'chords': 'Em Em C B7 Em Em Am/B7 Em', 'drums': 'gallop', 'energy': 0.7, 'fill': 'stop',
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'twin', 'oct': 1}, {'mel': 'A2', 'voice': 'od', 'from': 8}]},
        # 7 alone: picking and bass
        {'chords': 'Em Em Am Am Em Em Am B7', 'drums': 'none', 'energy': 0.2, 'fill': 'lift', 'pad': False,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'steel'}]},
        # 8 it storms back; for the last climb there are two of them
        {'chords': 'Em C Am B7 Em C Am B7', 'drums': 'toms', 'energy': 0.75, 'fill': 'toms',
         'guitars': [{'type': 'chug', 'pat': 'accents'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': [{'mel': 'D', 'then': 'D2', 'voice': 'od'}, {'mel': 'D', 'then': 'D2', 'voice': 'soft'}, {'mel': 'Dh', 'voice': 'chip', 'from': 8}]},
        # 9 the chorus again, on horseback
        {'chords': 'C D Em D/Em Am7 D B7 Em', 'drums': 'gallop', 'energy': 0.9, 'fill': 'short',
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'od', 'oct': -1}]},
        # 10 the duel: the door asks, the small one answers
        {'chords': 'Em Em Am Am Em Em Am B7', 'drums': 'half2', 'energy': 0.7, 'fill': 'snare',
         'guitars': [{'type': 'chug', 'pat': 'half'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': [{'mel': 'door', 'voice': 'od'}, {'mel': 'door', 'voice': 'soft'}, {'mel': 'hero', 'then': 'hero2', 'voice': 'chip'}]},
        # 11 the last chorus: the door is open, and the third stair is G major for once
        {'chords': 'C D G D/Em Am7 D B7 Em', 'drums': 'drive2', 'energy': 1.0, 'fill': 'toms',
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'half'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'Ch', 'then': 'Ch2', 'voice': 'od'}]},
        # 12 the way home, at an easy pace
        {'chords': 'Em Em Am Am Em Em Am Em', 'drums': 'half', 'crash': False, 'energy': 0.38,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'steel'}],
         'lead': [{'mel': 'home', 'voice': 'clean'}, {'mel': 'home', 'voice': 'soft'}]},
    ],
}
