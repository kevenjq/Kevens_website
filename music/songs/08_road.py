# Long road: open air, a twelve-string, a tune one can whistle while walking.
# V = the whistle tune: four phrases in one rhythm, a dotted step and a long note; the second and the fourth rhyme.
# K = the chorus: one long note per chord, then a third down, a fifth up and a sigh that already holds the next long note.
#     First out into C D Bm, then home to Am and Em, where the same notes mean something else.
#     The first leap to the B falls back (B A), the second one goes one step further (B C) and rests on the B: the top of the tune.
# W = the hill: four times the same way up, each time from one note higher (A B C D), the last two with quicker steps, then the view from the top.
# L = the walk: a lick for the open strings, first on Em, then on Am.
SONG = {
    'name': 'Long road',
    'kit': 8,
    'gains': {'strum': -0.5, 'pad': 4, 'power': -2, 'lead': 0.5, 'harm': 0.5},
    'melodies': {
        # verse
        'V': 'E5:3 D5:1 E5:2 G5:2 | B5:6 A5:2 | A5:3 B5:1 A5:2 G5:2 | E5:6 r:2 | E5:3 D5:1 E5:2 G5:2 | C6:6 B5:2 | A5:3 B5:1 A5:2 F#5:2 | E5:6 r:2',
        'V2': 'E5:3 D5:1 E5:2 G5:2 | B5:6 A5:2 | A5:3 B5:1 A5:2 G5:2 | E5:6 r:2 | G5:3 F#5:1 G5:4 | A5:3 G5:1 A5:4 | B5:3 A5:1 G5:2 F#5:2 | E5:6 r:2',
        # chorus: K goes out, K2 comes home; K3 is for the last time: while the guitar walks down (K2) it climbs, and the two open like a fan
        'K': 'G5:8 | E5:2 B5:3 A5:3 | A5:8 | F#5:2 B5:3 C6:3 | B5:8 | A5:2 F#5:3 D5:3 | G5:5 F#5:3 | E5:8',
        'K2': 'E5:8 | C5:2 G5:3 F#5:3 | G5:8 | E5:2 B5:3 A5:3 | C6:5 B5:3 | A5:5 F#5:3 | G5:5 F#5:3 | E5:8',
        'K3': 'E5:8 | C5:2 G5:3 F#5:3 | G5:8 | E5:2 B5:3 A5:3 | C6:5 D6:3 | E6:5 D6:3 | D6:5 B5:3 | E6:8',
        # the second voice of the chorus, a third below
        'H': 'E5:8 | C5:2 G5:3 F#5:3 | F#5:8 | D5:2 F#5:3 A5:3 | F#5:8 | F#5:2 D5:3 B4:3 | E5:5 D5:3 | B4:8',
        'H2': 'C5:8 | A4:2 E5:3 D5:3 | E5:8 | B4:2 G5:3 F#5:3 | E5:5 G5:3 | F#5:5 D5:3 | E5:5 D5:3 | B4:8',
        # the first half once more, alone
        'K1': 'G5:8 | E5:2 B5:3 A5:3 | A5:8 | F#5:2 B5:3 C6:3 | B5:8 | A5:2 F#5:3 D5:3 | G5:5 F#5:3 | E5:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        # bridge
        'W': 'A4:4 B4:2 C5:2 | E5:6 D5:2 | B4:4 D5:2 E5:2 | G5:6 E5:2 | C5:2 D5:2 E5:4 | A5:6 G5:2 | D5:2 E5:2 F#5:4 | A5:8',
        'W2': 'C6:4 B5:2 A5:2 | E5:6 r:2 | B5:4 A5:2 G5:2 | E5:6 F#5:2 | G5:4 A5:4 | C6:8 | B5:4 A5:4 | B5:8',
        # the walk
        'L': 'B4:1 D5:1 E5:2 B4:2 A4:2 | G4:1 B4:1 A4:2 E4:4 | B4:1 D5:1 E5:2 G5:2 E5:2 | D5:1 B4:1 A4:2 B4:4 | E5:1 G5:1 A5:2 E5:2 D5:2 | C5:1 E5:1 D5:2 A4:4 | E5:1 G5:1 A5:2 G5:2 E5:2 | D5:1 E5:1 D5:2 A4:4',
        'L2': 'B4:1 D5:1 E5:2 B4:2 A4:2 | G4:1 B4:1 A4:2 E4:4 | B4:1 D5:1 E5:2 G5:2 E5:2 | D5:1 B4:1 A4:2 B4:4 | E5:1 G5:1 A5:2 E5:2 D5:2 | C5:1 E5:1 D5:2 A4:4 | B4:1 D#5:1 F#5:2 A5:2 F#5:2 | D#5:1 F#5:1 A5:2 B5:4',
        # the whistle: a hint of the chorus at dawn, left open on the low B; in the evening its last words, home on the E
        'T': 'G5:8 | E5:2 B5:3 A5:3 | G5:5 E5:3 | B4:8 | r:8 | r:8 | r:8 | r:8',
        'Z': 'E5:8 | C5:2 G5:3 F#5:3 | G5:5 F#5:3 | E5:8 | r:8 | r:8 | r:8 | r:8',
    },
    'sections': [
        # 0 dawn: wide chords on twelve strings, and somebody whistles far away
        {'chords': 'Em Em Am Am Em Em Am Am', 'drums': 'none', 'energy': 0.22,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'twelve'}],
         'lead': {'mel': 'T', 'voice': 'soft', 'from': 8}},
        # 1 one guitar tells it
        {'chords': 'Em Am C D/Em Em Am Em/D Em', 'drums': 'lofi', 'energy': 0.38,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'nylon'}],
         'lead': {'mel': 'V', 'then': 'V2', 'voice': 'steel'}},
        # 2 company
        {'chords': 'Em Am C D/Em Em Am Em/D Em', 'drums': 'half', 'fill': 'short', 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'twelve'}],
         'lead': {'mel': 'V', 'then': 'V2', 'voice': 'soft', 'harm': 2, 'harm_later': True}},
        # 3 walking
        {'chords': 'Em Em Am Am Em Em Am B7', 'drums': 'train', 'fill': 'snare', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'twelve'}],
         'lead': {'mel': 'L', 'then': 'L2', 'voice': 'steel'}},
        # 4 the view opens; the steel guitar walks along an octave below the chip
        {'chords': 'Cadd9 D Bm Em Am Em Cadd9/D Em', 'drums': 'half2', 'fill': 'short', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}],
         'lead': [{'mel': 'K', 'then': 'K2', 'voice': 'chip'}, {'mel': 'K', 'then': 'K2', 'voice': 'steel', 'oct': -1}]},
        # 5 a rest at the roadside
        {'chords': 'Em Em Am Am Em Em Am Em', 'drums': 'lofi', 'crash': False, 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'twelve'}, {'type': 'strum', 'pat': 'long', 'inst': 'steel'}]},
        # 6 night, one guitar on the hill
        {'chords': 'Am Em Am D Am Em C Em', 'drums': 'none', 'energy': 0.25, 'fill': 'lift',
         'guitars': [{'type': 'pick', 'pat': 'harp', 'inst': 'nylon'}],
         'lead': {'mel': 'W', 'then': 'W2', 'voice': 'steel'}},
        # 7 the big guitar takes the same way up
        {'chords': 'Am Em Am D Am Em C B7', 'drums': 'toms', 'fill': 'snare', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'slow', 'inst': 'twelve'}],
         'lead': {'mel': 'W', 'then': 'W2', 'voice': 'od'}},
        # 8 and sings the chorus
        {'chords': 'Cadd9 D Bm Em Am Em Cadd9/D Em', 'drums': 'half2', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}, {'type': 'strum', 'pat': 'push', 'inst': 'steel'}],
         'lead': [{'mel': 'K', 'then': 'K2', 'voice': 'od'}, {'mel': 'K', 'then': 'K2', 'voice': 'bell'}, {'mel': 'H2', 'voice': 'soft', 'from': 8}]},
        # 9 walking faster
        {'chords': 'Em Em Am Am Em Em Am Am', 'drums': 'train', 'fill': 'short', 'energy': 0.65,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'gaps'}]},
        # 10 the first tune again, in thirds
        {'chords': 'Em Am C D/Em Em Am Em/D Em', 'drums': 'drive', 'fill': 'toms', 'energy': 0.75,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'twelve'}],
         'lead': [{'mel': 'V', 'then': 'V2', 'voice': 'od'}, {'mel': 'V', 'then': 'V2', 'voice': 'steel', 'harm': -5}]},
        # 11 everybody
        {'chords': 'Cadd9 D Bm Em Am Em Cadd9/D Em', 'drums': 'drive2', 'fill': 'stop', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'twelve'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'K', 'then': 'K3', 'voice': 'twin'}, {'mel': 'K', 'then': 'K2', 'voice': 'od'}, {'mel': 'H', 'then': 'H2', 'voice': 'soft'}]},
        # 12 the road goes on without us
        {'chords': 'Cadd9 D Bm Em Am Em Em Em', 'drums': 'none', 'crash': False, 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'steel'}],
         'lead': [{'mel': 'K1', 'voice': 'steel'}, {'mel': 'Z', 'voice': 'soft', 'from': 8}]},
    ],
}
