// A small plucked-string synth (Karplus-Strong) for the "Hear it" buttons.
import { midiToFreq } from '../music/theory.js'

export function pluck(midi, rate, seconds = 2) {
  const period = rate / midiToFreq(midi) - 0.5 // the averaging below adds half a sample
  const size = Math.floor(period)
  const fraction = period - size
  const out = new Float32Array(Math.round(rate * seconds))
  let smooth = 0
  for (let i = 0; i <= size; i++) {
    smooth += 0.5 * (Math.random() * 2 - 1 - smooth)
    out[i] = smooth
  }
  const decay = 0.997 - Math.max(0, midi - 52) * 0.0001
  for (let i = size + 2; i < out.length; i++) {
    const a = out[i - size] * (1 - fraction) + out[i - size - 1] * fraction
    const b = out[i - size - 1] * (1 - fraction) + out[i - size - 2] * fraction
    out[i] = decay * 0.5 * (a + b)
  }
  const fade = Math.round(rate * 0.3)
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade
  return out
}

let own = null

/** Plays notes together, strummed from the first. Returns how long it lasts, in milliseconds. */
export function playNotes(midis, liveContext) {
  let context = liveContext
  if (!context) {
    own ??= new AudioContext()
    context = own
  }
  if (context.state !== 'running') context.resume().catch(() => {})
  const seconds = 1.8
  const gain = context.createGain()
  gain.gain.value = midis.length > 1 ? 0.35 : 0.7
  gain.connect(context.destination)
  midis.forEach((midi, i) => {
    const data = pluck(midi, context.sampleRate, seconds)
    const buffer = context.createBuffer(1, data.length, context.sampleRate)
    buffer.copyToChannel(data, 0)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(gain)
    source.start(context.currentTime + 0.03 + i * 0.03)
  })
  return (seconds + 0.03 + midis.length * 0.03) * 1000
}
