# Workshop: a little story about two machines. The first one (two pulse waves) says "beep-beep", waits, and laughs: nobody answers.
# The second one (a round, soft voice) learns to answer "boop-boop", sings a serenade in the dark, and in the end they sing together.
# Funk guitar, a riff like two gears with a different number of teeth (three against four), a chorus like a cuckoo clock.
SONG = {
    'name': 'Workshop',
    'kit': 0,
    'gains': {'lead': 1, 'drums': -1, 'power': -1, 'mute': -1, 'pad': 3, 'bass': 0.7, 'strum': 0.5},
    'melodies': {
        # beep-beep ... (anybody there?) ... beep-beep ... beep-beep, beep-beep, and down the stairs
        'A': 'B5:1 B5:1 r:6 | r:1 G5:1 A5:1 G5:1 E5:2 r:2 | C6:1 C6:1 r:6 | r:1 A5:1 B5:1 A5:1 E5:2 r:2 | B5:1 B5:1 r:2 D6:1 D6:1 r:2 | E6:3 D6:1 C6:2 r:2 | r:1 D6:1 C6:1 B5:1 A5:2 F#5:2 | G5:2 r:6',
        'A2': 'B5:1 B5:1 r:6 | r:1 G5:1 A5:1 G5:1 E5:2 r:2 | C6:1 C6:1 r:6 | r:1 A5:1 B5:1 A5:1 E5:2 r:2 | B5:1 B5:1 r:2 D6:1 D6:1 r:2 | E6:3 D6:1 C6:2 r:2 | r:1 C6:1 B5:1 A5:1 F#5:2 D#5:2 | E5:1 E5:1 r:6',
        # the second machine answers in the silence
        'boop': 'r:4 E5:1 E5:1 r:2 | r:8 | r:4 E5:1 E5:1 r:2 | r:8 | r:2 G5:1 G5:1 r:2 B5:1 B5:1 | r:8 | r:8 | r:4 E5:1 E5:1 r:2',
        # the second machine knows the words
        'low': 'G5:1 G5:1 r:6 | r:1 E5:1 F#5:1 E5:1 B4:2 r:2 | A5:1 A5:1 r:6 | r:1 E5:1 G5:1 E5:1 C5:2 r:2 | G5:1 G5:1 r:2 B5:1 B5:1 r:2 | C6:3 B5:1 G5:2 r:2 | r:1 A5:1 A5:1 G5:1 F#5:2 D5:2 | E5:2 r:6',
        'low2': 'G5:1 G5:1 r:6 | r:1 E5:1 F#5:1 E5:1 B4:2 r:2 | A5:1 A5:1 r:6 | r:1 E5:1 G5:1 E5:1 C5:2 r:2 | G5:1 G5:1 r:2 B5:1 B5:1 r:2 | C6:3 B5:1 G5:2 r:2 | r:1 A5:1 F#5:1 F#5:1 D#5:2 B4:2 | B4:1 B4:1 r:6',
        # the chorus is a cuckoo clock: high with a little turn, low and long, high, low; then it runs down from the top. Nothing on the last beat
        'B': 'B5:3 C6:1 B5:2 r:2 | G5:6 r:2 | C6:3 D6:1 C6:2 r:2 | A5:6 r:2 | E6:3 D6:1 C6:2 r:2 | D6:3 C6:1 A5:2 r:2 | B5:6 r:2 | r:4 D6:1 D6:1 r:2',
        'B2': 'B5:3 C6:1 B5:2 r:2 | G5:6 r:2 | C6:3 D6:1 C6:2 r:2 | A5:6 r:2 | E6:3 D6:1 C6:2 r:2 | B5:3 A5:1 F#5:2 r:2 | E5:6 r:2 | r:4 E5:1 E5:1 r:2',
        # the second machine: first it only fills the gaps (tick, tock), then it sings along
        'gaps': 'r:6 E5:1 E5:1 | r:6 B4:1 B4:1 | r:6 E5:1 E5:1 | r:6 C5:1 C5:1 | r:6 G5:1 G5:1 | r:6 F#5:1 F#5:1 | r:8 | r:6 G5:1 G5:1',
        'gaps2': 'r:6 E5:1 E5:1 | r:6 B4:1 B4:1 | r:6 E5:1 E5:1 | r:6 C5:1 C5:1 | r:6 G5:1 G5:1 | r:6 F#5:1 F#5:1 | r:8 | r:6 E5:1 E5:1',
        'duo': 'G5:3 A5:1 G5:2 r:2 | E5:6 r:2 | A5:3 B5:1 A5:2 r:2 | E5:6 r:2 | C6:3 B5:1 G5:2 r:2 | A5:3 A5:1 F#5:2 r:2 | G5:6 r:2 | r:4 B5:1 B5:1 r:2',
        'duo2': 'G5:3 A5:1 G5:2 r:2 | E5:6 r:2 | A5:3 B5:1 A5:2 r:2 | E5:6 r:2 | C6:3 B5:1 G5:2 r:2 | F#5:3 F#5:1 D#5:2 r:2 | B4:6 r:2 | r:4 B4:1 B4:1 r:2',
        # the serenade, and the machine that keeps interrupting it
        'C': 'C6:5 D6:1 C6:2 | A5:4 r:4 | B5:5 C6:1 B5:2 | G5:4 r:4 | E5:2 G5:2 C6:2 E6:2 | D6:5 C6:1 B5:2 | C6:2 B5:2 A5:4 | F#5:4 r:4',
        'C2': 'C6:5 D6:1 C6:2 | A5:4 r:4 | B5:5 C6:1 B5:2 | G5:4 r:4 | E5:2 G5:2 C6:2 E6:2 | D6:5 C6:1 A5:2 | B5:3 A5:1 G5:4 | E5:4 r:4',
        'beeps': 'r:8 | r:4 E6:1 E6:1 r:2 | r:8 | r:4 B5:1 B5:1 r:2 | r:8 | r:8 | r:8 | r:4 B5:1 B5:1 r:2',
        # riffs of the clean guitar: two notes and a gap; and one that climbs off the beat and comes down on it
        'gear': 'E4:1 B3:1 r:1 E4:1 B3:1 r:1 E4:1 B3:1 | r:1 E4:1 B3:1 r:1 G4:1 F#4:1 E4:1 r:1 | E4:1 C4:1 r:1 E4:1 C4:1 r:1 E4:1 C4:1 | r:1 E4:1 C4:1 r:1 A4:1 G4:1 E4:1 r:1',
        'shift': 'E3:1 E3:1 r:1 G3:1 r:1 A3:1 r:1 B3:1 | r:1 B3:1 A3:1 r:1 G3:1 r:1 E3:2 | r:8 | r:8 | A3:1 A3:1 r:1 C4:1 r:1 D4:1 r:1 E4:1 | r:1 E4:1 D4:1 r:1 C4:1 r:1 A3:2 | r:8 | r:8',
        # the gears run out (from one turn to the next it takes 3, 4, 5, 6, 8, 9 eighths); then two machines say good night
        'rundown': 'E4:1 B3:1 r:1 E4:1 B3:1 r:1 E4:1 B3:1 | r:1 E4:1 B3:1 r:1 G4:1 F#4:1 E4:1 r:1 | E4:1 C4:1 r:1 E4:1 C4:1 r:1 E4:1 C4:1 | r:1 E4:1 C4:1 r:1 A4:1 G4:1 E4:1 r:1 | E4:1 B3:1 r:1 E4:1 B3:1 r:1 E4:1 B3:1 | r:1 E4:1 B3:1 r:1 E4:1 B3:1 r:2 | E4:1 C4:1 r:2 E4:1 C4:1 r:2 | E4:1 C4:1 r:2 E4:1 C4:1 r:2 | E4:1 B3:1 r:3 E4:1 B3:1 r:1 | r:2 E4:1 B3:1 r:4 | E4:1 C4:1 r:4 E4:1 C4:1 | r:4 E4:1 C4:1 r:2 | r:4 E4:1 B3:1 r:2 | r:5 E4:1 B3:1 r:1 | r:8 | r:8',
        'hello': 'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:4 E5:1 E5:1 r:2',
        'night': 'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:4 B5:1 B5:1 r:2 | r:8',
        'night2': 'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:4 E5:1 E5:1 r:2',
    },
    'sections': [
        # 0 the light goes on, then two gears, then a hammer
        {'chords': 'Em Am Em Am Em Am Em Am', 'drums': 'lofi', 'enter': 4, 'energy': 0.3,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}],
         'lead': {'mel': 'gear', 'voice': 'clean', 'from': 4}},
        # 1 beep-beep. Nobody answers (the guitar plays little, so that one hears the silence)
        {'chords': 'Em Am G/C D/Em Em Am G/C B7/Em', 'drums': 'half2', 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'funk'}],
         'lead': {'mel': 'A', 'then': 'A2', 'voice': 'twin'}},
        # 2 the motor starts, the cuckoo clock runs
        {'chords': 'Em Am C/D G Em Am C/B7 Em', 'drums': 'train', 'energy': 0.65, 'fill': 'short',
         'guitars': [{'type': 'strum', 'pat': 'folk', 'inst': 'steel'}],
         'lead': {'mel': 'B', 'then': 'B2', 'voice': 'twin'}},
        # 3 a change of gear: only a kick and the rim, and the guitar turns the wheels
        {'chords': 'Em Em Am Am Em Em Am Am', 'drums': 'lofi', 'energy': 0.5,
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}],
         'lead': {'mel': 'shift', 'voice': 'clean'}},
        # 4 beep-beep. Boop-boop!
        {'chords': 'Em Am G/C D/Em Em Am G/C B7/Em', 'drums': 'half2', 'energy': 0.6,
         'guitars': [{'type': 'strum', 'pat': 'push', 'inst': 'steel'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'twin'}, {'mel': 'boop', 'voice': 'soft'}]},
        # 5 the motor again; the second machine answers, then it sings along
        {'chords': 'Em Am C/D G Em Am C/B7 Em', 'drums': 'train', 'energy': 0.75, 'fill': 'stop',
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'steel'}, {'type': 'chug', 'pat': 'gallop'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'twin'}, {'mel': 'gaps', 'then': 'duo2', 'voice': 'soft'}]},
        # 6 power cut: only the guitar that needs no current. "Boop-boop?" says the second machine in the dark
        {'chords': 'Em Em Am Em Em Em Am Em', 'drums': 'none', 'energy': 0.25,
         'guitars': [{'type': 'pick', 'pat': 'roll', 'inst': 'steel'}],
         'lead': {'mel': 'hello', 'voice': 'soft'}},
        # 7 nobody there, so it sings a serenade by candle light, and is interrupted: beep-beep
        {'chords': 'Am Em C/G Am/B7 Am Em C/D Em', 'drums': 'lofi', 'energy': 0.4,
         'guitars': [{'type': 'pick', 'pat': 'broad', 'inst': 'clean'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'soft'}, {'mel': 'beeps', 'voice': 'twin'}]},
        # 8 the same with a big heart
        {'chords': 'Am Em C/G Am/B7 Am Em C/D Em', 'drums': 'half2', 'energy': 0.55, 'fill': 'snare',
         'guitars': [{'type': 'strum', 'pat': 'pop', 'inst': 'nylon'}],
         'lead': [{'mel': 'C', 'then': 'C2', 'voice': 'od', 'oct': -1}, {'mel': 'beeps', 'voice': 'twin'}]},
        # 9 everything is switched on again
        {'chords': 'Em Em C C Am Am B7 B7', 'drums': 'toms', 'energy': 0.7, 'fill': 'lift',
         'guitars': [{'type': 'chug', 'pat': 'eighths'}, {'type': 'strum', 'pat': 'chop', 'inst': 'funk'}]},
        # 10 both machines together
        {'chords': 'Em Am G/C D/Em Em Am G/C B7/Em', 'drums': 'half2', 'energy': 0.8, 'fill': 'snare',
         'guitars': [{'type': 'strum', 'pat': 'chop', 'inst': 'funk'}, {'type': 'chug', 'pat': 'gaps'}],
         'lead': [{'mel': 'A', 'then': 'A2', 'voice': 'twin'}, {'mel': 'low', 'then': 'low2', 'voice': 'soft'}, {'mel': 'boop', 'voice': 'soft'}]},
        # 11 full speed: they sing in thirds and still find time for a boop-boop in every gap
        {'chords': 'Em Am C/D G Em Am C/B7 Em', 'drums': 'train', 'energy': 0.95, 'fill': 'toms',
         'guitars': [{'type': 'strum', 'pat': 'rock', 'inst': 'steel'}, {'type': 'chug', 'pat': 'accents'}],
         'lead': [{'mel': 'B', 'then': 'B2', 'voice': 'twin'}, {'mel': 'duo', 'then': 'duo2', 'voice': 'soft'}, {'mel': 'gaps', 'then': 'gaps2', 'voice': 'soft'}]},
        # 12 the gears run out over one long chord a bar. Beep-beep. Boop-boop
        {'chords': 'Em Am Em Am Em Am Em Em', 'drums': 'hats', 'energy': 0.35,
         'guitars': [{'type': 'strum', 'pat': 'long', 'inst': 'steel'}],
         'lead': [{'mel': 'rundown', 'voice': 'clean'}, {'mel': 'night', 'voice': 'twin', 'from': 8}, {'mel': 'night2', 'voice': 'soft', 'from': 8}]},
    ],
}
