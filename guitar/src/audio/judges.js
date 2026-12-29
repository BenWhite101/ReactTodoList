// Decide, frame by frame, whether the player has just played what the lesson asked for.
// read(frame) returns null (nothing to say yet), { type: 'hit' } or { type: 'miss', ... }.
import { CHORDS } from '../music/chords.js'
import { STRINGS, fretMidi, freqToMidi, pitchClass } from '../music/theory.js'
import { analyseChord, rankChords } from './chroma.js'
import { newNote } from './newNote.js'
import { OnsetTracker } from './onsets.js'
import { PITCH_WINDOW_SECONDS, detectPitch } from './pitch.js'

// Sizes assume 44.1 or 48 kHz audio, which mic.js makes sure of.
export const FRAME_SIZE = 32768
const NOTE_BLOCK = 8192
const CHORD_BLOCK = 16384

export function pitchOf({ samples, rate }) {
  return detectPitch(samples.subarray(samples.length - Math.round(PITCH_WINDOW_SECONDS * rate)), rate)
}

export class NoteJudge {
  constructor(target, tracker = new OnsetTracker()) {
    this.target = target
    this.midi = fretMidi(target.string, target.fret)
    this.tracker = tracker
    this.since = null
    this.onset = null
    this.checked = true
    this.steady = 0
    this.steadyMidi = null
  }

  read(frame) {
    const { samples, end, rate } = frame
    const onset = this.tracker.read(frame)
    // Only a pluck made after this step appeared counts, not a string left ringing.
    if (this.since === null) this.since = end - 0.05 * rate
    if (onset === null || onset < this.since) return null
    if (onset !== this.onset) {
      this.onset = onset
      this.checked = false
      this.steady = 0
    }

    // 1. The simple reading, right when the string sounds on its own.
    const age = (end - onset) / rate
    if (age > PITCH_WINDOW_SECONDS + 0.015 && age < 1.5) {
      const pitch = pitchOf(frame)
      const midi = pitch && Math.round(freqToMidi(pitch.freq))
      this.steady = midi !== null && midi === this.steadyMidi ? this.steady + 1 : 1
      this.steadyMidi = midi
      if (midi === this.midi && this.steady >= 3) return this.hit()
    }

    // 2. Once per pluck, compare before and after, which copes with other strings ringing.
    const size = NOTE_BLOCK
    const at = samples.length - (end - onset)
    const from = Math.round(at + 0.012 * rate)
    if (!this.checked && from + size <= samples.length) {
      this.checked = true
      const endBefore = Math.round(at - 0.004 * rate)
      if (endBefore - size < 0) return null
      const heard = newNote(samples.slice(endBefore - size, endBefore), samples.slice(from, from + size), rate)
      if (heard === this.midi) return this.hit()
      // An overtone can pass for the note an octave up, so don't call that a mistake.
      const unsure = heard === null || (heard === this.midi + 12 && this.steadyMidi !== heard)
      if (!unsure) return { type: 'miss', midi: heard }
    }
    return null
  }

  hit() {
    this.since = Infinity
    return { type: 'hit' }
  }
}

const TIE = 0.04
const STRAY = 0.5

/** Fretted strings that ring as if nobody were pressing them. */
function openByMistake(levelAt, chord) {
  return STRINGS.filter((string, i) => {
    if (!chord.frets[i] || chord.tones.includes(pitchClass(string.midi))) return false
    // Skip pitches that another string of the chord produces as an overtone.
    const overtone = chord.midis.some((m) => m !== null && [12, 19, 24, 28].includes(string.midi - m))
    return !overtone && levelAt(string.midi) > STRAY * levelAt(chord.midis[i])
  }).map((string) => string.number)
}

/** Compares one strum with the chord asked for. */
export function judgeStrum({ notes, levelAt }, chord) {
  const ranked = rankChords(notes)
  const own = ranked.find((r) => r.id === chord.id).score
  const seventh = chord.tones.find((pc) => (pc - chord.tones[0] + 12) % 12 === 10)
  const missing = chord.tones.filter((pc) => notes[pc] < (pc === seventh ? 0.22 : 0.12))
  const extra = [...notes.keys()].filter((pc) => !chord.tones.includes(pc) && notes[pc] > 0.45)
  const open = openByMistake(levelAt, chord)
  const ok = !missing.length && !extra.length && !open.length && own >= ranked[0].score - TIE && own > 0.72
  return { ok, missing, extra, open, best: ranked[0] }
}

export class ChordJudge {
  constructor(id, tracker = new OnsetTracker()) {
    this.chord = CHORDS[id]
    this.tracker = tracker
    this.since = null
    this.onset = null
    this.good = 0
    this.done = false
  }

  read(frame) {
    const { samples, end, rate } = frame
    const onset = this.tracker.read(frame)
    if (this.since === null) this.since = end - 0.05 * rate
    if (this.done || onset === null || onset < this.since) return null
    if (onset !== this.onset) {
      this.onset = onset
      this.good = 0
      this.reported = false
    }
    const size = CHORD_BLOCK
    const age = (end - onset) / rate
    // Wait until the block holds only this strum, not the chord before it.
    if (age < size / rate + 0.05 || age > 1.6) return null

    const verdict = judgeStrum(analyseChord(samples.slice(samples.length - size), rate), this.chord)
    this.good = verdict.ok ? this.good + 1 : 0
    if (this.good >= 2) {
      this.done = true
      return { type: 'hit' }
    }
    if (!this.reported && !verdict.ok && age > size / rate + 0.35) {
      this.reported = true
      if (verdict.best.score > 0.7) return { type: 'miss', ...verdict }
    }
    return null
  }
}
