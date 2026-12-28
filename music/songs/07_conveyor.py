# Conveyor: a belt that starts, runs, stands still for a moment and runs again.
# Every tune has its own step, and before most long notes there is a small tick, like a box handed over:
# A = verse, the gripper: a long note, then two ticks, one above and one below, and the box is held.
#     Twice slowly (G, A), twice at double speed (G, A), and once more from the top (B), the long way home.
# C = the bright side in G and D: the crane, an octave up in one lift, a tick, and down it comes.
# B = the belt stands still, a music box in A minor: twice up to the same high E, from A and from G, and down to C, then to B;
#     the answer comes from above, down through the chord and one step back up, over F and over E.
SONG = {
    'name': 'Conveyor',
    'kit': 24,
    'gains': {'strum': 0.5, 'pad': 4, 'arp': 1, 'mute': -2, 'power': -2, 'lead': 1, 'harm': 1},
    'melodies': {
        # verse
        'A': 'G5:6 F#5:1 D5:1 | E5:6 r:2 | A5:6 F#5:1 D5:1 | E5:6 r:2 | G5:2 F#5:1 D5:1 E5:4 | A5:2 G5:1 E5:1 F#5:4 | B5:6 A5:1 F#5:1 | G5:8',
        'A2': 'G5:6 F#5:1 D5:1 | E5:6 r:2 | A5:6 F#5:1 D5:1 | E5:6 r:2 | G5:2 F#5:1 D5:1 E5:4 | A5:2 G5:1 E5:1 F#5:4 | B5:6 A5:1 F#5:1 | E5:8',
        'A3': 'G5:6 F#5:1 D5:1 | E5:6 r:2 | r:8 | r:8 | G5:6 F#5:1 D5:1 | E5:8 | r:8 | r:8',
        # chorus, and the voice below it
        'C': 'D5:2 D6:5 B5:1 | A5:8 | E5:2 B5:5 F#5:1 | E5:6 r:2 | D5:2 D6:5 B5:1 | A5:4 D6:4 | C6:6 B5:2 | A5:8',
        'C2': 'D5:2 D6:5 B5:1 | A5:8 | E5:2 B5:5 F#5:1 | E5:6 r:2 | E5:2 E6:5 D6:1 | D6:4 C6:2 B5:2 | G5:4 A5:2 F#5:2 | E5:8',
        'Cl': 'B4:2 B5:5 G5:1 | F#5:8 | B4:2 G5:5 D5:1 | B4:6 r:2 | B4:2 B5:5 G5:1 | F#5:4 A5:4 | A5:6 G5:2 | E5:8',
        'Cl2': 'B4:2 B5:5 G5:1 | F#5:8 | B4:2 G5:5 D5:1 | B4:6 r:2 | C5:2 C6:5 B5:1 | A5:6 G5:2 | E5:4 F#5:2 D5:2 | B4:8',
        # bridge
        'B': 'A5:4 E6:4 | D6:2 C6:6 | G5:4 E6:4 | D6:2 B5:6 | C6:4 A5:2 F5:2 | A5:6 r:2 | B5:4 G#5:2 E5:2 | G#5:6 r:2',
        'B2': 'A5:4 E6:4 | D6:2 C6:6 | G5:4 E6:4 | D6:2 B5:6 | C6:4 A5:2 F5:2 | A5:6 r:2 | D6:4 B5:2 G5:2 | A5:8',
        'B3': 'A5:4 E6:4 | D6:2 C6:6 | G5:4 E6:4 | D6:2 B5:6 | C6:4 G5:2 E5:2 | F#5:2 A5:2 D6:4 | B5:4 A5:2 F#5:2 | B5:8',
        # guitar riffs: the wheels hop between the beats and every fourth bar click into place, first high, then low; the motor hiccups
        'wheels': 'r:1 B4:1 r:1 E5:1 r:1 D5:1 B4:2 | r:1 B4:1 r:1 E5:1 r:1 G5:1 E5:2 | r:1 C5:1 r:1 E5:1 r:1 D5:1 C5:2 | r:1 C5:1 r:1 E5:1 A5:4 | '
                  'r:1 B4:1 r:1 E5:1 r:1 D5:1 B4:2 | r:1 B4:1 r:1 E5:1 r:1 G5:1 E5:2 | r:1 C5:1 r:1 E5:1 r:1 D5:1 C5:2 | r:1 E5:1 r:1 D5:1 A4:4',
        'motor': 'D4:1 E4:3 G4:1 A4:3 | G4:1 E4:1 D4:1 E4:3 r:2 | D4:1 E4:3 G4:1 B4:3 | B4:1 G4:1 E4:1 G4:3 r:2 | G4:1 A4:3 C5:1 D5:3 | C5:1 A4:1 G4:1 A4:3 r:2 | G4:1 A4:3 C5:1 E5:3 | E5:1 C5:1 G4:1 A4:3 r:2',
    },
    'sections': [
        # 0 the lights go on, halfway the belt begins to run
        {'chords': 'Em Em Am Am Em Em Am Am', 'drums': 'four', 'enter': 4, 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'roll', 'inst': 'clean'}], 'arp': 'slow'},
        # 1 the wheels turn with it
        {'chords': 'Em Am Em Am Em Am Em Am', 'drums': 'four', 'crash': False, 'energy': 0.45,
         'guitars': [{'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': {'mel': 'wheels', 'voice': 'clean'}},
        # 2 the first boxes, carefully
        {'chords': 'Em Am Em/D Em Em Am Em/D Em', 'drums': 'lofi', 'fill': 'short', 'energy': 0.5,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'clean'}],
         'lead': {'mel': 'A', 'then': 'A2', 'voice': 'soft'}},
        # 3 the motor alone, heavy, at half speed
        {'chords': 'Em Em Am Am Em Em Am Am', 'drums': 'half2', 'fill': 'snare', 'energy': 0.62,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}, {'type': 'chug', 'pat': 'eighths'}],
         'lead': {'mel': 'motor', 'voice': 'od'}},
        # 4 more and more of them
        {'chords': 'Em Am Em/D G Em Am Em/D Em', 'drums': 'drive', 'fill': 'toms', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}],
         'lead': {'mel': 'A', 'then': 'A2', 'voice': 'chip', 'harm': 2, 'harm_later': True}},
        # 5 the bright side; at the end somebody pulls the plug
        {'chords': 'G/D Em G/D Am G/D Em C/D Em', 'drums': 'four', 'fill': 'stop', 'energy': 0.82,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}], 'arp': 'up',
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'soft'}]},
        # 6 the belt stands still
        {'chords': 'Am Em F E Am Em F G/Am', 'drums': 'lofi', 'enter': 4, 'crash': False, 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'nylon'}],
         'lead': {'mel': 'B', 'then': 'B2', 'voice': 'bell'}},
        # 7 somebody pushes
        {'chords': 'Am Em F E Am Em C/D B7', 'drums': 'toms', 'fill': 'snare', 'energy': 0.55,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'nylon'}], 'arp': 'slow',
         'lead': [{'mel': 'B', 'then': 'B3', 'voice': 'clean', 'oct': -1}, {'mel': 'B3', 'voice': 'soft', 'from': 8}]},
        # 8 it runs again, the guitar sings
        {'chords': 'Em Am Em/D G Em Am Em/D Em', 'drums': 'four', 'fill': 'toms', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'od', 'harm': -5, 'harm_later': True}, {'mel': 'A', 'then': 'A2', 'voice': 'chip'}]},
        # 9 the bright side in two voices, on twelve strings
        {'chords': 'G/D Em G/D Am G/D Em C/D Em', 'drums': 'drive2', 'fill': 'short', 'energy': 0.9,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}], 'arp': 'slow',
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'chip'}, {'mel': 'Cl', 'then': 'Cl2', 'voice': 'soft'}]},
        # 10 a look at the whole hall
        {'chords': 'Em Em Am Am Em Em Am D', 'drums': 'hats', 'fill': 'lift', 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'fall', 'inst': 'clean'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}], 'arp': 'updown'},
        # 11 everything rolls
        {'chords': 'G/D Em G/D Am G/D Em C/D Em', 'drums': 'four', 'fill': 'short', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}], 'arp': 'octaves',
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'od', 'oct': -1}, {'mel': 'Cl2', 'voice': 'soft', 'from': 8}]},
        # 12 the belt slows down, one small robot is still humming, and then somebody switches it off
        {'chords': 'Em Am Em/D Em Em Am Em Em', 'drums': 'lofi', 'fill': 'stop', 'energy': 0.35,
         'guitars': [{'type': 'pick', 'pat': 'roll', 'inst': 'clean'}],
         'lead': {'mel': 'A', 'then': 'A3', 'voice': 'chip'}},
    ],
}
