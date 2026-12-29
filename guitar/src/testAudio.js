// Builds pretend microphone input for tests from the app's own plucked-string sound.
import { FRAME_SIZE } from './audio/judges.js'
import { pluck } from './audio/synth.js'

export const RATE = 44100

/** plucks: [{ midis, at }] with `at` in seconds. */
export function recording(plucks, seconds) {
  const out = new Float32Array(Math.round(seconds * RATE)).map(() => (Math.random() - 0.5) * 0.001)
  for (const { midis, at } of plucks) {
    midis.forEach((midi, i) => {
      const start = Math.round((at + i * 0.012) * RATE)
      pluck(midi, RATE, 2.5).forEach((v, k) => {
        if (start + k < out.length) out[start + k] += v * (midis.length > 1 ? 0.3 : 0.6)
      })
    })
  }
  return out
}

/** The same frames the microphone would deliver, one every 50 ms. */
export function* framesOf(sound) {
  const padded = new Float32Array(sound.length + FRAME_SIZE)
  padded.set(sound, FRAME_SIZE)
  for (let end = 2205; end <= sound.length; end += 2205) {
    yield { samples: padded.slice(end, end + FRAME_SIZE), end, rate: RATE }
  }
}
