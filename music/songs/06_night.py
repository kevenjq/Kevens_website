# Night shift. The lamps are on, everybody sleeps, one small robot sweeps the station and hums.
#   A  the round: two steps and a rest (E G, D E), a bar that rocks like a cradle, then the same two steps a fourth higher
#   C  the window: the same step opened to a fourth and held (E A, G C); the second time a third stair leads up to the high E
#   B  the stairs: the guitar comes in after the beat and goes down lamp by lamp, D minor, A minor; then all the way to the cellar
#      without stopping, F and one worry in E (G sharp); the second time it turns round there and climbs up to the high B
#   L  the lick: what the hands play while the broom rests
SONG = {
    'name': 'Night shift',
    'kit': 40,
    'gains': {'drums': -1, 'pad': 6.5, 'pick': 1},
    'melodies': {
        'A': 'E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | C5:2 G5:2 E5:2 G5:2 | A5:6 r:2 | A5:2 C6:4 r:2 | G5:2 A5:4 r:2 | G5:2 E5:2 D5:2 B4:2 | D5:6 r:2',
        'A2': 'E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | C5:2 G5:2 E5:2 G5:2 | A5:6 r:2 | A5:2 C6:4 r:2 | G5:2 B5:4 r:2 | A5:2 G5:2 D5:2 E5:2 | C5:6 r:2',
        'C': 'E5:2 A5:6 | G5:2 C6:6 | B5:3 A5:1 G5:2 D5:2 | E5:6 r:2 | E5:2 A5:6 | G5:2 C6:6 | D6:3 C6:1 A5:2 G5:2 | A5:6 r:2',
        'C2': 'E5:2 A5:6 | G5:2 C6:6 | B5:2 E6:6 | D6:3 B5:1 G5:4 | A5:2 C6:6 | G5:2 E5:6 | G5:3 E5:1 D5:2 B4:2 | A4:6 r:2',
        # everybody hums along, a third or a fourth below
        'Cl': 'C5:2 F5:6 | E5:2 A5:6 | G5:3 E5:1 E5:2 B4:2 | B4:6 r:2 | C5:2 E5:6 | E5:2 A5:6 | A5:3 A5:1 E5:2 D5:2 | E5:6 r:2',
        'Cl2': 'C5:2 F5:6 | E5:2 A5:6 | G5:2 C6:6 | B5:3 G5:1 E5:4 | E5:2 A5:6 | E5:2 C5:6 | E5:3 B4:1 B4:2 G4:2 | E4:6 r:2',
        'B': 'r:2 A5:2 F5:2 E5:2 | A5:6 r:2 | r:2 G5:2 E5:2 D5:2 | G5:6 r:2 | r:2 F5:2 E5:2 C5:2 | A4:4 C5:4 | D5:4 C5:2 B4:2 | G#4:6 r:2',
        'B2': 'r:2 A5:2 F5:2 E5:2 | A5:6 r:2 | r:2 G5:2 E5:2 D5:2 | G5:6 r:2 | r:2 F5:2 E5:2 C5:2 | A4:4 C5:4 | B4:2 E5:2 G#5:4 | B5:6 r:2',
        # the station clock: one stroke at the end of each phrase
        'clock': 'r:8 | r:6 D6:2 | r:8 | r:6 C6:2 | r:8 | r:6 A5:2 | r:8 | r:6 E6:2',
        # a tap that drips once at the end of each half
        'drops': 'r:8 | r:8 | r:8 | r:4 E6:2 D6:2 | r:8 | r:8 | r:8 | r:4 B5:2 G5:2',
        'drops2': 'r:8 | r:8 | r:8 | r:4 E6:2 D6:2 | r:8 | r:8 | r:8 | r:4 E6:2 C6:2',
        # the round as a real round: the music box comes in two bars later
        'round': 'r:8 | r:8 | E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | C5:2 G5:2 E5:2 G5:2 | A5:6 r:2 | G5:2 B5:4 r:2 | A5:2 B5:4 r:2 | G5:2 E5:2 D5:2 B4:2 | C5:6 r:2 | E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | C5:2 G5:2 E5:2 D5:2 | E5:6 r:2 | A5:2 C6:4 r:2 | G5:2 A5:4 r:2',
        'L': 'r:1 A3:1 C4:1 E4:1 D4:4 | E4:1 D4:1 C4:2 A3:4 | r:1 G3:1 B3:1 D4:1 E4:4 | D4:1 B3:1 G3:2 E3:4 | r:1 A3:1 C4:1 D4:1 G4:4 | E4:1 D4:1 C4:2 A3:4 | r:1 E4:1 D4:1 B3:1 G3:4 | r:8',
        'last': 'E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | r:8 | r:8 | A5:2 C6:4 r:2 | G5:2 A5:4 r:2 | r:8 | r:8 | E5:2 G5:4 r:2 | D5:2 E5:4 r:2 | r:8 | r:8 | r:8 | r:8 | A5:2 G5:2 D5:2 E5:2 | C5:6 r:2',
    },
    'sections': [
        # 0 the lights go out; after four bars a clock begins to tick
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7 Em7', 'drums': 'lofi', 'enter': 2, 'energy': 0.22,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'clean'}]},
        # 1 the first round, on the music box
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7/Em7 Am7', 'drums': 'lofi', 'energy': 0.35,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'jazz'}],
         'lead': {'mel': 'A', 'then': 'A2', 'voice': 'bell'}},
        # 2 the second round, humming; a tap drips
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7/Em7 Am7', 'drums': 'half', 'crash': False, 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'clean'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'soft'}, {'mel': 'drops', 'then': 'drops2', 'voice': 'bell'}]},
        # 3 the window; the music box joins for the third stair
        {'chords': 'Fmaj7 Em7 Am7 Am7 Fmaj7 C Am7 Em7/Am7', 'drums': 'half2', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'C2', 'voice': 'bell', 'from': 8}]},
        # 4 the broom rests, and so does the drummer: a lick on the steel guitar, played in octaves
        {'chords': 'Am7 Em7 Am7 Em7 Am7 Em7 Am7 Em7', 'drums': 'hats', 'energy': 0.45,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'nylon'}],
         'lead': [{'mel': 'L', 'voice': 'steel'}, {'mel': 'L', 'voice': 'steel', 'oct': 1}]},
        # 5 the stairs
        {'chords': 'Dm Am7 Fmaj7 E Dm Am7 Fmaj7 E', 'drums': 'lofi', 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'jazz'}, {'type': 'strum', 'pat': 'long', 'inst': 'nylon'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'clean'}, {'mel': 'clock', 'voice': 'bell'}]},
        # 6 the window again, sung by the guitar an octave lower
        {'chords': 'Fmaj7 Em7 Am7 Am7 Fmaj7 C Am7 Em7/Am7', 'drums': 'half', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'nylon'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'steel', 'oct': -1}]},
        # 7 nobody there: twelve strings and the bass; only one note in each chord moves (B to C, F sharp to E)
        {'chords': 'Asus2 Am7 Em9 Em7 Asus2 Am7 Em9 Em7', 'drums': 'none', 'energy': 0.2, 'pad': False,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'twelve'}]},
        # 8 the round once more, first without the drums
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7/Em7 Am7', 'drums': 'lofi', 'enter': 4, 'energy': 0.35,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'clean'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'soft'}]},
        # 9 the stairs, up to the roof
        {'chords': 'Dm Am7 Fmaj7 E Dm Am7 Fmaj7 E', 'drums': 'half', 'crash': False, 'energy': 0.55, 'fill': 'lift',
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'jazz'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'clean'}, {'mel': 'clock', 'voice': 'bell'}], 'arp': 'slow'},
        # 10 the whole town from above
        {'chords': 'Fmaj7 Em7 Am7 Am7 Fmaj7 C Am7 Em7/Am7', 'drums': 'half2', 'energy': 0.8,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'twin'}, {'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'Cl', 'then': 'Cl2', 'voice': 'clean'}], 'arp': 'slow'},
        # 11 down again, the round as a round
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7/Em7 Am7', 'drums': 'lofi', 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'jazz'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'soft', 'oct': -1}, {'mel': 'round', 'voice': 'bell'}]},
        # 12 first light; the clock ticks on, and the guitar of the beginning is back
        {'chords': 'Am7 Am7 Fmaj7 Em7 Am7 Am7 Fmaj7/Em7 Am7', 'drums': 'lofi', 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'clean'}],
         'lead': {'mel': 'last', 'voice': 'bell'}},
    ],
}
