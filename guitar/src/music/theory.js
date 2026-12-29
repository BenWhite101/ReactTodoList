// Notes are MIDI numbers throughout: 40 is the open low E string, 64 the open high E.
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// Strings are numbered as guitarists number them: 6 is the thickest (low E), 1 the thinnest.
export const STRINGS = [
  { number: 6, midi: 40, name: 'Low E' },
  { number: 5, midi: 45, name: 'A' },
  { number: 4, midi: 50, name: 'D' },
  { number: 3, midi: 55, name: 'G' },
  { number: 2, midi: 59, name: 'B' },
  { number: 1, midi: 64, name: 'High E' }
]

const ORDINALS = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th' }
export const ordinal = (n) => ORDINALS[n] || `${n}th`

export const pitchClass = (midi) => ((midi % 12) + 12) % 12
export const noteName = (midi) => NOTE_NAMES[pitchClass(midi)]
export const midiToFreq = (midi) => 440 * 2 ** ((midi - 69) / 12)
export const freqToMidi = (freq) => 69 + 12 * Math.log2(freq / 440)

export const openMidi = (string) => STRINGS.find((s) => s.number === string).midi
export const fretMidi = (string, fret) => openMidi(string) + fret

export function describePosition({ string, fret }) {
  const which = string === 6 ? '6th string (thickest)' : string === 1 ? '1st string (thinnest)' : `${ordinal(string)} string`
  return fret === 0 ? `${which}, open` : `${which}, ${ordinal(fret)} fret`
}

/** Feedback for a wrong note: what was heard and how to get to the right one. */
export function describeMiss(heardMidi, target) {
  const wanted = fretMidi(target.string, target.fret)
  const diff = heardMidi - wanted
  const heard = noteName(heardMidi)
  if (diff !== 0 && diff % 12 === 0) {
    return `That’s ${heard}, but ${diff > 0 ? 'higher' : 'lower'} than this one. Check you’re on the ${ordinal(target.string)} string.`
  }
  const openString = STRINGS.find((s) => s.midi === heardMidi && s.number !== target.string)
  if (openString) return `Heard ${heard}. That sounds like the open ${ordinal(openString.number)} string.`
  if (target.fret > 0 && heardMidi === openMidi(target.string)) {
    return `Heard ${heard}, the open string. Press down just behind the ${ordinal(target.fret)} fret.`
  }
  const frets = Math.abs(diff)
  if (frets <= 3 && target.fret - diff >= 0) {
    return `Heard ${heard}. That’s ${frets} ${frets === 1 ? 'fret' : 'frets'} too ${diff > 0 ? 'high' : 'low'}.`
  }
  return `Heard ${heard}. Try the ${ordinal(target.string)} string.`
}
