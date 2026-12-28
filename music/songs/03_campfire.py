# Campfire: A minor at home. Steel, nylon and twelve strings, brushes, a soft voice, and a music box that answers it.
# Verse: two notes to get there, then a sigh, short and long in 3 + 5 ("E A | B-A").
# Chorus: a slow hymn, three bars of tune and one bar of air, and in the air the music box sings the verse.
# Bridge: up through the chord like a picking hand, then the sigh on a very long note.
SONG = {
    'name': 'Campfire',
    'kit': 40,
    'gains': {'pick': 2, 'lead': 1, 'drums': -0.8, 'bass': -0.5, 'pad': 2},
    'melodies': {
        # the verse
        'A': 'r:4 E5:2 A5:2 | B5:3 A5:5 | r:4 E5:2 G5:2 | A5:3 G5:5 | r:4 F5:2 A5:2 | C6:3 B5:3 A5:2 | G5:3 E5:5 | r:8',
        'A2': 'r:4 E5:2 A5:2 | B5:3 A5:5 | r:4 E5:2 G5:2 | A5:3 G5:5 | r:4 F5:2 A5:2 | B5:3 D6:5 | C6:3 B5:5 | A5:6 r:2',
        # a second voice that speaks only while the first one holds its breath
        'hum': 'r:8 | r:4 C5:2 D5:2 | E5:4 r:4 | r:4 B4:2 D5:2 | C5:4 r:4 | r:8 | r:4 C5:2 E5:2 | F5:3 E5:5',
        'hum2': 'r:8 | r:4 C5:2 D5:2 | E5:4 r:4 | r:4 B4:2 D5:2 | C5:4 r:4 | r:4 B4:2 D5:2 | E5:8 | C5:6 r:2',
        # the chorus, a second voice below it, and the verse as its echo
        'B': 'C6:4 A5:4 | C6:3 D6:5 | E6:8 | r:8 | B5:4 G5:4 | A5:3 C6:5 | B5:8 | r:8',
        'B2': 'C6:4 A5:4 | C6:3 D6:5 | E6:8 | r:8 | D6:4 B5:4 | C6:3 B5:5 | A5:8 | r:8',
        'low': 'A5:4 F5:4 | A5:8 | C6:8 | r:8 | G5:4 E5:4 | E5:3 A5:5 | G5:8 | r:8',
        'low2': 'A5:4 F5:4 | A5:8 | C6:8 | r:8 | B5:4 G5:4 | A5:3 G5:5 | E5:8 | r:8',
        'reply': 'r:8 | r:8 | r:4 E5:2 G5:2 | A5:3 G5:5 | r:8 | r:8 | r:4 E5:2 G5:2 | A5:3 G5:5',
        'reply2': 'r:8 | r:8 | r:4 E5:2 G5:2 | A5:3 G5:5 | r:8 | r:8 | r:4 E5:2 A5:2 | B5:3 A5:5',
        # the same echo upside down: it takes the last note of the chorus and lets it fall through the chord
        'mirror': 'r:8 | r:8 | r:4 C6:2 G5:2 | E5:3 G5:5 | r:8 | r:8 | r:4 B5:2 G5:2 | E5:3 G5:5',
        'mirror2': 'r:8 | r:8 | r:4 C6:2 G5:2 | E5:3 G5:5 | r:8 | r:8 | r:4 A5:2 E5:2 | C5:3 E5:5',
        # the bridge, and the music box coming down while the tune holds its long note
        'C': 'D5:2 F5:2 A5:2 D6:2 | C6:8 | C5:2 E5:2 A5:2 C6:2 | B5:8 | B4:2 E5:2 G#5:2 B5:2 | A5:8 | F5:2 A5:2 D6:2 C6:2 | B5:6 r:2',
        'C2': 'D5:2 F5:2 A5:2 D6:2 | C6:8 | C5:2 E5:2 A5:2 C6:2 | B5:8 | B4:2 E5:2 G#5:2 B5:2 | A5:8 | E6:2 D6:2 C6:2 B5:2 | A5:6 r:2',
        'spark': 'r:8 | r:4 A5:2 F5:2 | r:8 | r:4 G5:2 E5:2 | r:8 | r:4 E5:2 C5:2 | r:8 | r:4 G#5:2 E5:2',
        'spark2': 'r:8 | r:4 A5:2 F5:2 | r:8 | r:4 G5:2 E5:2 | r:8 | r:4 E5:2 C5:2 | r:8 | r:4 E5:2 C5:2',
        # the lick of the steel guitar on two strings, then two bars of nothing but strumming
        'lick': 'C5:3 B4:1 C5:4 | B4:3 A4:5 | r:8 | r:8 | B4:3 A4:1 B4:4 | A4:3 G4:5 | r:8 | r:8',
        'lick_low': 'E4:8 | D4:3 C4:5 | r:8 | r:8 | G4:8 | E4:8 | r:8 | r:8',
        # four bars of picking, then the last word
        'farewell': 'r:8 | r:8 | r:8 | r:8 | r:4 E5:2 A5:2 | B5:3 A5:5 | r:4 E5:2 G5:2 | A5:3 G5:5',
    },
    'sections': [
        # 0 only the guitar; one inner string sighs too (Am to Am7, Em to Em7)
        {'chords': 'Am Am7 Em Em7 Am Am7 Em Em7', 'drums': 'none', 'energy': 0.2,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'steel'}]},
        # 1 the guitar goes on, a voice joins it, the brushes come in halfway
        {'chords': 'Am Em F C Am Em F/G Em/Am', 'drums': 'lofi', 'enter': 4, 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'six', 'inst': 'steel'}],
         'lead': {'mel': 'A', 'then': 'A2', 'voice': 'soft'}},
        # 2 the chorus; the first time the music box answers only in the second half
        {'chords': 'F C Em/Am Em F C G/Em Am', 'drums': 'half', 'crash': False, 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'soft'}, {'mel': 'reply2', 'voice': 'bell', 'from': 8}]},
        # 3 guitars among themselves, and the brushes shuffle along
        {'chords': 'Am Am7 Em Em7 Am Am7 Em Em7', 'drums': 'train', 'crash': False, 'energy': 0.42,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': [{'mel': 'lick', 'voice': 'steel'}, {'mel': 'lick_low', 'voice': 'steel'}]},
        # 4 the verse in the music box, the soft voice hums in its pauses
        {'chords': 'Am Em F C Am Em F/G Em/Am', 'drums': 'lofi', 'energy': 0.45,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'bell'}, {'mel': 'hum', 'then': 'hum2', 'voice': 'soft'}]},
        # 5 the chorus for a voice and a guitar, answered every time
        {'chords': 'F C Em/Am Em F C G/Em Am', 'drums': 'half', 'energy': 0.6, 'fill': 'short',
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'soft'}, {'mel': 'B', 'then': 'B2', 'voice': 'steel', 'oct': -1}, {'mel': 'reply', 'then': 'reply2', 'voice': 'bell'}]},
        # 6 the fire burns low, twelve strings and the stars
        {'chords': 'Am7 Am7 Em9 Em9 Am7 Am7 Em7 Em7', 'drums': 'none', 'energy': 0.2,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'twelve'}], 'arp': 'slow'},
        # 7 the steel guitar tells something
        {'chords': 'Dm Am/Em E/Am Dm/E Dm Am/Em E/Am E/Am', 'drums': 'lofi', 'enter': 4, 'energy': 0.35,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': {'mel': 'C', 'then': 'C2', 'voice': 'steel', 'oct': -1}},
        # 8 and the others know the story too
        {'chords': 'Dm Am/Em E/Am Dm/E Dm Am/Em E/Am E/Am', 'drums': 'half', 'crash': False, 'energy': 0.5, 'fill': 'lift',
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'steel'}, {'type': 'strum', 'pat': 'slow', 'inst': 'nylon'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'spark', 'then': 'spark2', 'voice': 'bell'}]},
        # 9 the chorus with the shuffle under it; the echo of the music box falls this time
        {'chords': 'F C Em/Am Em F C G/Em Am', 'drums': 'train', 'energy': 0.75, 'fill': 'short',
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'soft'}, {'mel': 'mirror', 'then': 'mirror2', 'voice': 'bell'}]},
        # 10 the verse in another light: halfway the same tune stands over F, C and Dm, and this time the steel guitar begins and the voice joins in
        {'chords': 'Am Em F C F/Am C Dm/G Em/Am', 'drums': 'half', 'crash': False, 'energy': 0.62, 'fill': 'snare',
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'nylon'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'steel', 'oct': -1}, {'mel': 'A2', 'voice': 'soft', 'from': 8}]},
        # 11 the chorus once more, wide, on twelve strings: everybody sings, the voice, the guitar, a second voice below, and the music box answers
        {'chords': 'F C Em/Am Em F C G/Em Am', 'drums': 'half2', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'twelve'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'soft'}, {'mel': 'B', 'then': 'B2', 'voice': 'steel', 'oct': -1}, {'mel': 'low', 'then': 'low2', 'voice': 'soft'}, {'mel': 'reply', 'then': 'reply2', 'voice': 'bell'}]},
        # 12 good night; the guitar has the last word
        {'chords': 'Am Em F C Am Am7 Am Em', 'drums': 'none', 'energy': 0.3,
         'guitars': [{'type': 'pick', 'pat': 'travis', 'inst': 'nylon'}],
         'lead': {'mel': 'A', 'then': 'farewell', 'voice': 'steel', 'oct': -1}},
    ],
}
