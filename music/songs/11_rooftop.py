# Rooftop: an anthem at sunset, and all of it is a staircase.
# verse  = three quick steps down to a long low note, and always the same little way back up (D E). The guitar answers with three steps up.
# climb  = the chorus: eight bars, eight steps, one whole scale from E to the E above. A landing (4) and three quick steps (1 1 2),
#          then a landing where one stops to look, one step back, and with a leap of a fourth on to the next.
# fall   = the guitar's answer: the same stairs down, one step a bar, E D C B A G F# E, each time leaning a fourth deeper first.
# In the last chorus one goes up while the other goes down: they start on the same E and end two octaves apart.
SONG = {
    'name': 'Rooftop',
    'kit': 16,
    'gains': {'drums': -0.5, 'strum': 0, 'pad': 4, 'power': -3, 'mute': -2.5, 'lead': 0.3, 'harm': 0.3},
    'melodies': {
        # verse: question (it stays open on F#) and answer (it comes to rest on E)
        'verse': 'r:1 G5:1 F#5:1 E5:1 B4:4 | r:1 D5:1 E5:2 r:4 | r:1 A5:1 G5:1 E5:1 C5:4 | r:1 D5:1 E5:2 r:4 | '
                 'r:1 G5:1 F#5:1 E5:1 B4:4 | r:1 D5:1 E5:2 r:4 | r:1 G5:1 E5:1 D5:1 C5:4 | r:1 E5:1 F#5:2 r:4',
        'verse_b': 'r:1 G5:1 F#5:1 E5:1 B4:4 | r:1 D5:1 E5:2 r:4 | r:1 A5:1 G5:1 E5:1 C5:4 | r:1 D5:1 E5:2 r:4 | '
                   'r:1 G5:1 A5:1 G5:1 E5:4 | r:1 A5:1 F#5:2 D5:4 | E5:6 r:2 | r:8',
        # what the other one says in the gaps of the verse, sixteen bars
        'licks': 'r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:4 E4:1 G4:1 A4:2 | r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:4 D4:1 E4:1 F#4:2 | '
                 'r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:4 E4:1 G4:1 A4:2 | r:8 | r:8 | r:4 B3:1 D4:1 E4:2 | G4:3 F#4:1 E4:4',
        # chorus
        'climb': 'E5:4 D5:1 B4:1 E5:2 | F#5:6 D5:2 | G5:4 E5:1 F#5:1 G5:2 | A5:6 r:2 | '
                 'B5:4 G5:1 A5:1 B5:2 | C6:6 A5:2 | D6:4 B5:1 C6:1 D6:2 | E6:6 r:2',
        'climb_once': 'E5:4 D5:1 B4:1 E5:2 | F#5:6 D5:2 | G5:4 E5:1 F#5:1 G5:2 | A5:6 r:2 | '
                      'B5:4 G5:1 A5:1 B5:2 | C6:6 A5:2 | D6:4 B5:1 C6:1 D6:2 | E6:6 r:2 | '
                      'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        'fall': 'E5:4 B4:3 C5:1 | D5:4 A4:3 B4:1 | C5:4 G4:2 A4:2 | B4:6 r:2 | '
                'A4:4 E4:3 F#4:1 | G4:4 E4:3 G4:1 | F#4:4 A4:2 F#4:2 | E4:6 r:2',
        # under the two landings of the second chorus
        'nod': 'r:8 | r:8 | r:8 | C5:3 B4:1 A4:4 | r:8 | r:8 | r:8 | G4:3 F#4:1 E4:4',
        # the stairs in slow motion before the first chorus: a voice on the landings, the guitar lifts it to the next one
        'landings': 'E5:6 r:2 | r:8 | F#5:6 r:2 | r:8 | G5:6 r:2 | r:8 | A5:6 r:2 | r:8 | '
                    'B5:6 r:2 | r:8 | C6:6 r:2 | r:8 | D6:6 r:2 | r:8 | D6:4 B5:1 C6:1 D6:2 | D6:6 r:2',
        'lifts': 'r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:4 B3:1 E4:1 F#4:2 | r:8 | r:4 D4:1 F#4:1 G4:2 | r:8 | r:4 E4:1 G4:1 A4:2 | '
                 'r:8 | r:4 G4:1 A4:1 B4:2 | r:8 | r:4 G4:1 B4:1 C5:2 | r:8 | r:4 A4:1 C5:1 D5:2 | r:8 | r:8',
        # the riff: down to the B, back up, and a nod. First on the clean guitar, then on the big one, which takes it up the stairs
        'riff': 'E4:3 B3:1 D4:1 E4:3 | G4:3 F#4:1 E4:4 | A4:3 E4:1 G4:1 A4:3 | C5:3 B4:1 A4:4 | '
                'E4:3 B3:1 D4:1 E4:3 | G4:3 F#4:1 E4:4 | A4:3 E4:1 G4:1 A4:3 | C5:3 B4:1 A4:4 | '
                'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8',
        'riff_up': 'E4:3 B3:1 D4:1 E4:3 | G4:3 F#4:1 E4:4 | A4:3 E4:1 G4:1 A4:3 | C5:3 B4:1 A4:4 | '
                   'C5:3 G4:1 B4:1 C5:3 | E5:3 D5:1 C5:4 | D5:3 A4:1 C5:1 D5:3 | F#5:4 r:4',
        # the bridge: two short ones and a long one, up in one bar and down in the next; then a line of four bars, then from the top
        # two long notes that turn and settle (C B G A, B A F# G), and home; sixteen bars in one arch
        'solo': 'C5:1 D5:1 E5:6 | D5:1 C5:1 A4:4 r:2 | D5:1 E5:1 G5:6 | F#5:1 E5:1 B4:4 r:2 | '
                'E5:1 D5:1 G5:4 E5:2 | C5:4 D5:2 E5:2 | F#5:1 E5:1 A5:4 F#5:2 | D5:6 r:2 | '
                'A5:1 B5:1 C6:6 | B5:2 G5:2 A5:4 | G5:1 A5:1 B5:6 | A5:2 F#5:2 G5:4 | '
                'E5:1 F#5:1 G5:4 A5:2 | G5:3 F#5:1 E5:4 | D#5:1 F#5:1 A5:6 | G5:1 F#5:1 D#5:6',
        # the last light: the verse with more and more air in it, and the guitar that has the last word
        'dusk': 'r:1 G5:1 F#5:1 E5:1 B4:4 | r:1 D5:1 E5:2 r:4 | r:8 | r:8 | r:1 A5:1 G5:1 E5:1 C5:4 | r:1 D5:1 E5:2 r:4 | r:8 | r:8 | '
                'r:1 G5:1 F#5:1 E5:1 B4:4 | r:8 | r:1 D5:1 E5:6 | r:8 | r:8 | r:8 | r:8 | r:8',
        'goodnight': 'r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:8 | r:8 | r:4 C4:1 D4:1 E4:2 | r:8 | r:8 | '
                     'r:8 | r:4 B3:1 D4:1 E4:2 | r:8 | r:4 E4:1 G4:1 A4:2 | r:8 | G4:3 F#4:1 E4:4 | r:8 | r:8',
    },
    'sections': [
        # 0 the stairwell: one steel guitar, two steps at a time; on its top string the first step, E to F#; halfway the drummer comes up too
        {'chords': 'Em Em9 Am Am7 Em Em9 Am Am7', 'drums': 'half', 'enter': 4, 'energy': 0.3,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}]},
        # 1 verse, half as fast
        {'chords': 'Em Am Em C/D Em Am C/D Em', 'drums': 'half', 'fill': 'short', 'energy': 0.45,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}],
         'lead': [{'mel': 'verse', 'then': 'verse_b', 'voice': 'soft'}, {'mel': 'licks', 'voice': 'clean'}]},
        # 2 up the stairs, two bars for each step
        {'chords': 'Em Em9 G Am Em C D D', 'drums': 'toms', 'fill': 'lift', 'energy': 0.6,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'steel'}],
         'lead': [{'mel': 'landings', 'voice': 'soft', 'harm': -5}, {'mel': 'lifts', 'voice': 'clean'}]},
        # 3 first chorus: the voice goes up, the guitar comes down
        {'chords': 'Em/D G/Am Em/C D/Em Em/D C/Em Am/Em D/Em', 'drums': 'drive', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'half'}],
         'lead': [{'mel': 'climb_once', 'voice': 'chip'}, {'mel': 'fall', 'voice': 'od', 'from': 8}]},
        # 4 the riff over a pushing strum (3 3 2); the power chords wait outside
        {'chords': 'Em Am Em Am Em Am C D', 'drums': 'half2', 'fill': 'short', 'energy': 0.65,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}],
         'lead': [{'mel': 'riff', 'voice': 'clean'}, {'mel': 'riff_up', 'voice': 'od', 'from': 8}]},
        # 5 right after that the sun goes down, one step a bar, on a clean guitar over twelve strings; the second time the first star comes out above it
        {'chords': 'Em/D C/Em Am/Em D/Em Em/G Am/G D/C D/Em', 'drums': 'none', 'energy': 0.25,
         'guitars': [{'type': 'pick', 'pat': 'harp', 'inst': 'twelve'}],
         'lead': [{'mel': 'fall', 'voice': 'clean'}, {'mel': 'fall', 'voice': 'bell', 'oct': 1, 'from': 8}]},
        # 6 second verse, at dusk, with the roles changed: the guitar tells it, the chip answers
        {'chords': 'Em Am G/Em C/D Em Am C/D Em', 'drums': 'half', 'crash': False, 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'nylon'}],
         'lead': [{'mel': 'verse', 'then': 'verse_b', 'voice': 'steel'}, {'mel': 'licks', 'voice': 'chip', 'oct': 1}]},
        # 7 lights come on
        {'chords': 'Em Em Am Am Em Em C D', 'drums': 'toms', 'enter': 4, 'crash': False, 'fill': 'snare', 'energy': 0.62,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'steel'}, {'type': 'chug', 'pat': 'eighths'}], 'arp': 'slow'},
        # 8 second chorus, twice up
        {'chords': 'Em/D G/Am Em/C D/Em Em/D G/Am Em/C D/Em', 'drums': 'drive2', 'fill': 'short', 'energy': 0.9,
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'climb', 'voice': 'twin', 'harm': -5, 'harm_later': True}, {'mel': 'nod', 'voice': 'od'}]},
        # 9 the bridge: the view, half as fast again, without the power chords
        {'chords': 'Am Em C D Am Em C B7', 'drums': 'half2', 'fill': 'lift', 'energy': 0.7,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'twelve'}],
         'lead': [{'mel': 'solo', 'voice': 'od'}, {'mel': 'solo', 'voice': 'soft'}]},
        # 10 the first chorus with the roles changed: now the guitar goes up and the chip comes down
        {'chords': 'Em/D G/Am Em/C D/Em Em/D C/Em Am/Em D/Em', 'drums': 'four', 'fill': 'toms', 'energy': 0.85,
         'guitars': [{'type': 'strum', 'pat': 'run', 'inst': 'steel'}, {'type': 'chug', 'pat': 'half'}],
         'lead': [{'mel': 'climb_once', 'voice': 'od', 'oct': -1}, {'mel': 'fall', 'voice': 'twin', 'oct': 1, 'harm': -5, 'from': 8}]},
        # 11 up and down at the same time; the soft voice walks beside the one that climbs
        {'chords': 'Em/D C/B7 Asus2/C D/Em Em/D C/B7 Asus2/C D/Em', 'drums': 'drive2', 'fill': 'stop', 'energy': 1.0,
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'chug', 'pat': 'open'}],
         'lead': [{'mel': 'climb', 'voice': 'twin'}, {'mel': 'climb', 'voice': 'soft'}, {'mel': 'fall', 'voice': 'od'}]},
        # 12 the last light
        {'chords': 'Em Em9 Am Am7 Em Am Em9 Em', 'drums': 'none', 'energy': 0.35,
         'guitars': [{'type': 'strum', 'pat': 'long', 'inst': 'steel'}, {'type': 'pick', 'pat': 'six', 'inst': 'steel'}],
         'lead': [{'mel': 'dusk', 'voice': 'soft'}, {'mel': 'goodnight', 'voice': 'clean'}]},
    ],
}
