# First Frets

A mobile app for learning acoustic guitar. You choose any lesson, play your guitar, and the app listens through the phone's microphone and tells you whether you got it right.

- **Notes** – 11 lessons, from the open strings to scales and two tunes.
- **Chords** – 8 lessons covering 15 open chords, the four-chord song and a 12-bar blues.
- **Your mix** – pick any notes or chords and practise those in random order.
- **Tuner** – the listening needs a guitar that's in tune (standard tuning, no capo).

Nothing is locked, and there is a left-handed option. Scores are kept on the phone. Audio is analysed on the phone and never recorded or sent anywhere.

It is a web app built with React and Vite, like Shopix, and is completely separate from it.

## Putting it on a phone

Browsers only allow the microphone on **https** pages (or `localhost`), so opening `http://<computer-ip>:3001` from a phone shows the app but can't listen. To use it for real, host it. On Netlify:

1. **Add new project → Import an existing project**, and pick this repository again.
2. Set **Base directory** to `guitar`. The rest comes from `guitar/netlify.toml`.
3. Open the new address on the phone, then **Share → Add to Home Screen** (iPhone) or **Install app** (Android).

## Scripts

Run these inside `guitar/`. Needs Node.js 20.19+ or 22.12+.

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm start` | Start the dev server on <http://localhost:3001> |
| `npm run build` | Build for production into `build/` |
| `npm test -- --run` | Run the tests once |

## Adding a lesson

Add an entry to `src/music/lessons.js`. Notes are written `string:fret` (`'1:0 1:1 1:3'`), chords by name (`'G D Em C'`). New chord shapes go in `src/music/chords.js`.

## How the listening works

- `src/audio/onsets.js` spots each pluck or strum, so a string left ringing doesn't count as playing.
- `src/audio/pitch.js` measures a single note's pitch (the YIN method). The tuner uses it too.
- `src/audio/newNote.js` compares the sound just before and after a pluck, to find the new note while other strings ring.
- `src/audio/chroma.js` works out which of the 12 notes a strum contains, and which chord fits best.
- `src/audio/judges.js` puts these together and decides: right, wrong (and why), or nothing yet.

It can hear *which* note you played but not *where*: the open B string and the 3rd string's 4th fret sound the same to it.
