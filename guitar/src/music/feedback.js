import { chordNoteName, stringsFor } from './chords.js'
import { ordinal } from './theory.js'

/** Turns a failed strum into the one thing most worth fixing. */
export function describeChordMiss({ missing, open, best }, chord) {
  if (open.length === 1) return `The ${ordinal(open[0])} string sounds open. Press it down closer to the fret.`
  if (open.length > 1) return `Some strings sound open: ${open.map(ordinal).join(' and ')}. Press them closer to the fret.`
  if (best.id !== chord.id && best.score > 0.82) return `That sounds more like ${best.id}. Check your fingers against the diagram.`
  if (missing.length === 1) {
    const strings = stringsFor(chord, missing[0])
    const where = strings.length === 1 ? `the ${ordinal(strings[0])} string` : `strings ${strings.join(' and ')}`
    return `I can’t hear the ${chordNoteName(chord, missing[0])}. Check ${where} ${strings.length === 1 ? 'is' : 'are'} ringing clearly.`
  }
  return 'Nearly. Strum slowly and make sure each string rings clearly.'
}
