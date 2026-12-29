// Works out which note was just plucked while earlier strings are still ringing.
// It compares the sound just after the pluck with the sound just before: whatever got louder
// belongs to the new note.
import { magnitudes } from './fft.js'
import { midiToFreq } from '../music/theory.js'

const LOWEST = 38
const HIGHEST = 77
const HARMONICS = 12
const CONFIDENT = 0.3

/** Both blocks must be the same power-of-two length. Returns a MIDI note, or null if unclear. */
export function newNote(before, after, sampleRate) {
  const old = magnitudes(before)
  const now = magnitudes(after)
  const binHz = sampleRate / after.length

  const peaks = []
  let total = 0
  const limit = Math.min(now.length - 3, Math.ceil(3000 / binHz))
  for (let i = Math.max(3, Math.floor(70 / binHz)); i < limit; i++) {
    if (now[i] <= now[i - 1] || now[i] < now[i + 1]) continue
    const was = Math.max(old[i - 1], old[i], old[i + 1])
    const gain = now[i] - 1.1 * was
    if (gain <= 0) continue
    const bend = now[i - 1] - 2 * now[i] + now[i + 1]
    const shift = bend < 0 ? (now[i - 1] - now[i + 1]) / (2 * bend) : 0
    const freq = (i + shift) * binHz
    // New strings are very bright; play down the high overtones so they don't drown the note.
    peaks.push({ freq, size: Math.sqrt(gain) * Math.min(1, 400 / freq) ** 0.3 })
  }
  const loudest = Math.max(0, ...peaks.map((p) => p.size))
  const kept = peaks.filter((p) => p.size > loudest * 0.12)
  for (const p of kept) total += p.size
  if (!total) return null

  let best = null
  let bestScore = 0
  for (let midi = LOWEST; midi <= HIGHEST; midi++) {
    const f0 = midiToFreq(midi)
    const found = new Float64Array(HARMONICS + 1)
    for (const { freq, size } of kept) {
      const h = Math.round(freq / f0)
      if (h < 1 || h > HARMONICS) continue
      const slack = Math.max(0.028 * h * f0, binHz * 0.75)
      if (Math.abs(freq - h * f0) < slack) found[h] = Math.max(found[h], size * (1 - 0.5 * (Math.abs(freq - h * f0) / slack) ** 2))
    }
    // A good answer explains most of the new sound without leaving gaps in its own overtones.
    let explained = 0
    let present = 0
    for (let h = 1; h <= HARMONICS; h++) explained += found[h]
    for (let h = 1; h <= 4; h++) if (found[h] > loudest * 0.15) present += 1
    const score = (explained / total) * (0.4 + 0.15 * present)
    if (score > bestScore) {
      bestScore = score
      best = midi
    }
  }
  return bestScore > CONFIDENT ? best : null
}
