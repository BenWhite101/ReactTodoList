import { CHORDS } from './chords.js'
import { fretMidi, noteName } from './theory.js'

// A step is { string, fret } for a note, or { chord } for a chord.
// To add a lesson, add an entry here; nothing else needs to change.

const n = (string, fret) => ({ string, fret })
/** "6:0 6:1" -> steps, read as string:fret. */
const notes = (text) => text.trim().split(/\s+/).map((t) => n(...t.split(':').map(Number)))
const chords = (text) => text.trim().split(/\s+/).map((chord) => ({ chord }))

export const LESSONS = [
  {
    id: 'open-strings',
    track: 'notes',
    title: 'The six open strings',
    label: 'EADGBE',
    tip: 'No fretting hand needed. Pluck one string at a time, near the sound hole, and let it ring.',
    steps: notes('6:0 5:0 4:0 3:0 2:0 1:0 1:0 2:0 3:0 4:0 5:0 6:0 6:0 4:0 2:0 5:0 3:0 1:0')
  },
  {
    id: 'first-string',
    track: 'notes',
    title: 'E, F and G on the 1st string',
    label: 'E F G',
    tip: 'Press just behind the metal fret, not on top of it. Use your index finger for fret 1 and your ring finger for fret 3.',
    steps: notes('1:0 1:1 1:3 1:3 1:1 1:0 1:0 1:3 1:1 1:3 1:0 1:1')
  },
  {
    id: 'second-string',
    track: 'notes',
    title: 'B, C and D on the 2nd string',
    label: 'B C D',
    tip: 'Curl your finger so it comes down on its tip. That keeps it off the 1st string.',
    steps: notes('2:0 2:1 2:3 2:3 2:1 2:0 2:0 2:3 2:1 1:0 1:1 1:3 2:3 2:1')
  },
  {
    id: 'third-string',
    track: 'notes',
    title: 'G and A on the 3rd string',
    label: 'G A',
    tip: 'A is on fret 2, so use your middle finger. Then you’ll climb across three strings.',
    steps: notes('3:0 3:2 3:0 3:2 3:0 3:2 2:0 2:1 2:3 1:0 1:1 1:3 3:0 3:2')
  },
  {
    id: 'ode-to-joy',
    track: 'notes',
    title: 'First tune: Ode to Joy',
    label: 'Tune',
    tip: 'Every note is on the two thinnest strings. Play at your own speed; the app waits for you.',
    steps: notes('1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 1:0 2:3 2:3 1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 2:3 2:1 2:1')
  },
  {
    id: 'fourth-string',
    track: 'notes',
    title: 'D, E and F on the 4th string',
    label: 'D E F',
    tip: 'These are thicker, wound strings. They need a firmer press, close to the fret.',
    steps: notes('4:0 4:2 4:3 4:3 4:2 4:0 4:0 4:3 4:2 3:0 3:2 4:3 4:2 4:0')
  },
  {
    id: 'fifth-string',
    track: 'notes',
    title: 'A, B and C on the 5th string',
    label: 'A B C',
    tip: 'Drop your thumb lower behind the neck so your fingers can reach across.',
    steps: notes('5:0 5:2 5:3 5:3 5:2 5:0 5:0 5:3 5:2 4:0 4:2 4:3 5:3 5:2')
  },
  {
    id: 'sixth-string',
    track: 'notes',
    title: 'E, F and G on the 6th string',
    label: 'E F G',
    tip: 'Same notes and frets as the 1st string, two octaves lower. Pluck gently so it doesn’t buzz.',
    steps: notes('6:0 6:1 6:3 6:3 6:1 6:0 6:0 6:3 6:1 5:0 5:2 5:3 6:3 6:0')
  },
  {
    id: 'c-major-scale',
    track: 'notes',
    title: 'The C major scale',
    label: 'Scale',
    tip: 'Up and back down, one finger per fret: index on 1, middle on 2, ring on 3.',
    steps: notes('5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3')
  },
  {
    id: 'sharps',
    track: 'notes',
    title: 'Sharps and the G major scale',
    label: 'F#',
    tip: 'A sharp is one fret higher. G major swaps every F for an F#.',
    steps: notes('4:3 4:4 1:1 1:2 2:1 2:2 3:0 3:1 6:3 5:0 5:2 5:3 4:0 4:2 4:4 3:0 3:0 4:4 4:2 4:0 5:3 5:2 5:0 6:3')
  },
  {
    id: 'saints',
    track: 'notes',
    title: 'Tune: When the Saints',
    label: 'Tune',
    tip: 'The same four notes come round three times before the tune turns. Listen for them.',
    steps: notes('2:1 1:0 1:1 1:3 2:1 1:0 1:1 1:3 2:1 1:0 1:1 1:3 1:0 2:1 1:0 2:3')
  },
  {
    id: 'em-am',
    track: 'chords',
    title: 'Two easy minors',
    label: 'Em Am',
    tip: 'Strum slowly from the thickest string that’s played to the thinnest, then let it ring for a second.',
    steps: chords('Em Em Em Am Am Am Em Am Em Am Em Am')
  },
  {
    id: 'e-a-d',
    track: 'chords',
    title: 'Three bright majors',
    label: 'E A D',
    tip: 'E is the Am shape moved one string across. A × above a string means don’t play it.',
    steps: chords('E E A A D D E A D A E D A E')
  },
  {
    id: 'g-c',
    track: 'chords',
    title: 'The big open chords',
    label: 'G C',
    tip: 'Arch your fingers so the open strings between them can ring.',
    steps: chords('G G G C C C G C G C G C')
  },
  {
    id: 'g-d-em-c',
    track: 'chords',
    title: 'The four-chord song',
    label: 'G D Em C',
    tip: 'Hundreds of pop songs use this loop. Move all your fingers together, even if it’s slow.',
    steps: chords('G D Em C G D Em C G D Em C G D Em C')
  },
  {
    id: 'dm-f',
    track: 'chords',
    title: 'Dm and small F',
    label: 'Dm F',
    tip: 'For F, lay your index finger flat across the two thinnest strings. It’s hard at first for everyone.',
    steps: chords('Dm Dm Dm F F F Dm F Am F C F')
  },
  {
    id: 'a7-d7-e7',
    track: 'chords',
    title: 'Bluesy sevenths',
    label: 'A7 D7 E7',
    tip: 'A seventh is a major chord with one note that wants to move on. Most just lift or shift one finger.',
    steps: chords('E E7 E7 A A7 A7 D D7 D7 A7 D7 E7')
  },
  {
    id: 'g7-c7-b7',
    track: 'chords',
    title: 'More sevenths',
    label: 'G7 C7 B7',
    tip: 'B7 uses all four fingers. Place the middle finger first, then build around it.',
    steps: chords('G7 G7 C C7 C7 B7 B7 B7 Em B7 Em G7 C')
  },
  {
    id: 'blues-in-a',
    track: 'chords',
    title: '12-bar blues in A',
    label: 'Blues',
    tip: 'The pattern behind most blues and early rock and roll: twelve bars, one strum each.',
    steps: chords('A A A A D D A A E D A E')
  }
]

export const TRACKS = [
  { id: 'notes', name: 'Notes' },
  { id: 'chords', name: 'Chords' }
]

export const findLesson = (id) => LESSONS.find((l) => l.id === id)

export const stepKey = (step) => step.chord ?? `${step.string}:${step.fret}`
export const stepTitle = (step) => step.chord ?? noteName(fretMidi(step.string, step.fret))
export const parseStep = (key) => (key.includes(':') ? n(...key.split(':').map(Number)) : { chord: key })

export function stepMidis(step) {
  return step.chord ? CHORDS[step.chord].midis.filter((m) => m !== null) : [fretMidi(step.string, step.fret)]
}

export function uniqueSteps(steps) {
  return [...new Map(steps.map((s) => [stepKey(s), s])).values()]
}

/** Notes a player can pick for their own mix: the first four frets of every string. */
export const NOTE_CHOICES = [6, 5, 4, 3, 2, 1].map((string) => [0, 1, 2, 3, 4].map((fret) => n(string, fret)))

/** A practice run through the chosen steps: each comes up evenly, in random order, never twice running. */
export function buildMix(choices, length = 16, random = Math.random) {
  const run = []
  let pool = []
  while (run.length < length) {
    if (!pool.length) pool = [...choices]
    const last = run.length ? stepKey(run[run.length - 1]) : null
    const options = pool.filter((s) => stepKey(s) !== last)
    const from = options.length ? options : choices.filter((s) => stepKey(s) !== last)
    const next = (from.length ? from : choices)[Math.floor(random() * (from.length || choices.length))]
    run.push(next)
    pool = pool.filter((s) => s !== next)
  }
  return run
}
