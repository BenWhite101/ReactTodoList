// Single-note pitch detection (the YIN algorithm).
// It looks for the time shift at which the wave best matches itself, so it still finds the low
// E when a phone microphone barely picks up that string's fundamental.

const MIN_FREQ = 72 // a little under low E, so a flat string can still be tuned
const MAX_FREQ = 1050
const MAX_MISMATCH = 0.2 // above this there is no clear single note
const TIE = 0.06

export const PITCH_WINDOW_SECONDS = 0.085

let diff = new Float32Array(0)

/** @returns {{freq: number, clarity: number} | null} */
export function detectPitch(samples, sampleRate) {
  const maxLag = Math.min(Math.floor(sampleRate / MIN_FREQ), Math.floor(samples.length / 2))
  const minLag = Math.max(2, Math.floor(sampleRate / MAX_FREQ))
  const span = samples.length - maxLag
  if (diff.length < maxLag + 1) diff = new Float32Array(maxLag + 1)

  let running = 0
  diff[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0
    for (let i = 0; i < span; i++) {
      const d = samples[i] - samples[i + lag]
      sum += d * d
    }
    running += sum
    diff[lag] = running === 0 ? 1 : (sum * lag) / running
  }

  // Every multiple of the true period matches about equally well, and overtones can make a
  // shorter one match fairly well. So take the shortest period that is about as good as the best.
  let best = 1
  for (let i = minLag; i < maxLag; i++) if (diff[i] < best) best = diff[i]
  if (best > MAX_MISMATCH) return null
  let lag = minLag
  while (diff[lag] > best + TIE) lag++
  while (lag + 1 < maxLag && diff[lag + 1] < diff[lag]) lag++

  // The true minimum falls between samples; fit a parabola to find it.
  const a = diff[lag - 1]
  const b = diff[lag]
  const c = diff[lag + 1]
  const bend = a - 2 * b + c
  const shift = bend > 0 ? (a - c) / (2 * bend) : 0
  return { freq: sampleRate / (lag + shift), clarity: 1 - b }
}
