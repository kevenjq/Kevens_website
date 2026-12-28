# The music, as source

An hour of background music, written for this site: twelve songs, each a sheet in `songs/`, played by a small band in `engine.py`. The site plays
the result from `public/music/`: 156 pieces of 16 bars, 22.9 seconds each, which overlap a little so that nobody hears a seam.

`SHEET.md` explains how a song is written. To change something: edit a sheet, listen to the sections you changed, record again.

You need Python with numpy and scipy, ffmpeg, FluidSynth and two free instrument sets. On Debian or Ubuntu:

```bash
sudo apt install fluidsynth ffmpeg fluid-soundfont-gm musescore-general-soundfont python3-numpy python3-scipy
```

Two sections of one song, to listen to:

```bash
mkdir -p out && python3 try.py songs/01_title.py out/01.wav 1,2
```

The whole hour again:

```bash
./record.sh
python3 polish.py $(cd songs && ls *.py | sed 's/\.py$//')
python3 hour.py join order.txt
python3 hour.py cut ../public/music 96
python3 hourcheck.py ../public/music out/songs.json
```

The order of the songs is in `order.txt`, their names and lengths for the page are in `SONGS` in `src/data.js`.
