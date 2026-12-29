import { STRINGS, noteName, pitchClass } from './theory.js'

// tones are the notes the shape really sounds (this C7 leaves out its G), root first.
// frets and fingers run from the 6th (thickest) string to the 1st. null = don't play the string.
// fingers: 1 index, 2 middle, 3 ring, 4 little, 0 open or muted.
const SHAPES = [
  ['Em', 'E minor', [4, 7, 11], [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]],
  ['E', 'E major', [4, 8, 11], [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]],
  ['Am', 'A minor', [9, 0, 4], [null, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]],
  ['A', 'A major', [9, 1, 4], [null, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]],
  ['Dm', 'D minor', [2, 5, 9], [null, null, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]],
  ['D', 'D major', [2, 6, 9], [null, null, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]],
  ['G', 'G major', [7, 11, 2], [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]],
  ['C', 'C major', [0, 4, 7], [null, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]],
  ['F', 'F major', [5, 9, 0], [null, null, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1]],
  ['E7', 'E seven', [4, 8, 11, 2], [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]],
  ['A7', 'A seven', [9, 1, 4, 7], [null, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]],
  ['D7', 'D seven', [2, 6, 9, 0], [null, null, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]],
  ['G7', 'G seven', [7, 11, 2, 5], [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]],
  ['C7', 'C seven', [0, 4, 10], [null, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]],
  ['B7', 'B seven', [11, 3, 6, 9], [null, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]]
]

export const CHORDS = Object.fromEntries(
  SHAPES.map(([id, name, tones, frets, fingers]) => [
    id,
    {
      id,
      name,
      tones,
      frets,
      fingers,
      midis: frets.map((f, i) => (f === null ? null : STRINGS[i].midi + f))
    }
  ])
)

export const CHORD_IDS = SHAPES.map(([id]) => id)

/** Which strings of the shape carry a given pitch class, as string numbers. */
export function stringsFor(chord, pc) {
  return chord.midis.flatMap((m, i) => (m !== null && pitchClass(m) === pc ? [STRINGS[i].number] : []))
}

// C7 is the one chord here whose black-key note is written as a flat.
export const chordNoteName = (chord, pc) => (chord.id === 'C7' && pc === 10 ? 'B♭' : noteName(pc))
export const chordNotes = (chord) => chord.tones.map((pc) => chordNoteName(chord, pc))
