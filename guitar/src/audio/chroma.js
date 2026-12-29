// Chord recognition: turn a strum into "how strongly is each of the 12 notes sounding", then
// compare that with the notes each known chord should contain.
import { magnitudes } from './fft.js'
import { freqToMidi, midiToFreq, pitchClass } from '../music/theory.js'
import { CHORDS, CHORD_IDS } from '../music/chords.js'

const LOW = 78
const HIGH = 1400

// One plucked string also sounds at 2x, 3x, 4x... its pitch, and some of those overtones are
// other notes (the 3rd is a fifth up, the 5th a major third up). Left alone, an A minor would
// look like it contained a C#. This is roughly what one string contributes to the 12 notes.
const OVERTONES = new Float64Array(12)
for (let h = 1; h <= 7; h++) OVERTONES[pitchClass(Math.round(12 * Math.log2(h)))] += 0.7 ** (h - 1)

const GRAM = Array.from({ length: 12 }, (_, a) =>
  Array.from({ length: 12 }, (_, b) => {
    let sum = 0
    for (let pc = 0; pc < 12; pc++) sum += OVERTONES[(pc - a + 12) % 12] * OVERTONES[(pc - b + 12) % 12]
    return sum
  })
)

/** Energy near each of the 12 notes, straight from the spectrum's peaks. */
function rawChroma(mags, sampleRate) {
  const binHz = sampleRate / (mags.length * 2)
  const chroma = new Float64Array(12)
  const from = Math.max(2, Math.floor(LOW / binHz))
  const to = Math.min(mags.length - 2, Math.ceil(HIGH / binHz))
  for (let i = from; i <= to; i++) {
    if (mags[i] <= mags[i - 1] || mags[i] < mags[i + 1]) continue
    const a = Math.log(mags[i - 1] + 1e-12)
    const b = Math.log(mags[i] + 1e-12)
    const c = Math.log(mags[i + 1] + 1e-12)
    const bend = a - 2 * b + c
    const freq = (i + (bend < 0 ? (a - c) / (2 * bend) : 0)) * binHz
    const midi = freqToMidi(freq)
    const nearest = Math.round(midi)
    const inTune = Math.max(0, 1 - (Math.abs(midi - nearest) / 0.5) ** 2)
    // The square root stops one loud string hiding the quiet ones.
    chroma[pitchClass(nearest)] += Math.sqrt(mags[i]) * inTune
  }
  return chroma
}

/** Undo the overtones: the mix of played notes that best explains the chroma. */
function playedNotes(chroma) {
  const target = new Float64Array(12)
  for (let a = 0; a < 12; a++) for (let pc = 0; pc < 12; pc++) target[a] += OVERTONES[(pc - a + 12) % 12] * chroma[pc]
  const notes = new Float64Array(12).fill(1)
  for (let round = 0; round < 60; round++) {
    for (let a = 0; a < 12; a++) {
      let rest = target[a]
      for (let b = 0; b < 12; b++) if (b !== a) rest -= GRAM[a][b] * notes[b]
      notes[a] = Math.max(0, rest / GRAM[a][a])
    }
  }
  const peak = Math.max(...notes)
  return peak > 0 ? notes.map((n) => n / peak) : notes
}

export function analyseChord(samples, sampleRate) {
  const mags = magnitudes(samples)
  const binHz = sampleRate / samples.length
  return {
    notes: playedNotes(rawChroma(mags, sampleRate)),
    /** How loud one exact pitch is, in this octave only. */
    levelAt(midi) {
      const freq = midiToFreq(midi)
      let level = 0
      for (let i = Math.floor((freq * 0.98) / binHz); i <= Math.ceil((freq * 1.02) / binHz); i++) {
        if (mags[i] >= mags[i - 1] && mags[i] >= mags[i + 1]) level = Math.max(level, mags[i])
      }
      return level
    }
  }
}

const TEMPLATES = CHORD_IDS.map((id) => {
  const weights = new Float64Array(12)
  for (const midi of CHORDS[id].midis) if (midi !== null) weights[pitchClass(midi)] += 1
  for (let i = 0; i < 12; i++) weights[i] = weights[i] ** 0.25 // a doubled note is only a bit louder
  const length = Math.hypot(...weights)
  return { id, weights: weights.map((w) => w / length) }
})

/** Every known chord with how well it matches (0 to 1), best first. */
export function rankChords(notes) {
  const softened = notes.map(Math.sqrt)
  const length = Math.hypot(...softened) || 1
  return TEMPLATES.map(({ id, weights }) => {
    let score = 0
    for (let i = 0; i < 12; i++) score += (weights[i] * softened[i]) / length
    return { id, score }
  }).sort((a, b) => b.score - a.score)
}
