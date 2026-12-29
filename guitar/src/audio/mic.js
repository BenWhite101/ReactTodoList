import { FRAME_SIZE } from './judges.js'

const TICK_MS = 50

function createContext() {
  const context = new AudioContext()
  if (context.sampleRate <= 50000) return context
  // The detection is sized for ordinary rates, so ask high-rate audio interfaces for 48 kHz.
  context.close()
  return new AudioContext({ sampleRate: 48000 })
}

/**
 * Opens the microphone and calls onFrame({ samples, end, rate }) about 20 times a second.
 * Nothing is recorded, and no sound leaves the phone.
 */
export async function openMic(onFrame) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('No microphone API'), { name: 'Unsupported' })
  const stream = await navigator.mediaDevices.getUserMedia({
    // Phones clean up speech by default, which would scrub out a ringing guitar string.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
  })
  let context
  try {
    context = createContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = FRAME_SIZE
    const source = context.createMediaStreamSource(stream)
    source.connect(analyser)
    if (context.state !== 'running') context.resume().catch(() => {})

    const samples = new Float32Array(FRAME_SIZE)
    const timer = setInterval(() => {
      if (context.state !== 'running') return
      analyser.getFloatTimeDomainData(samples)
      onFrame({ samples, end: Math.round(context.currentTime * context.sampleRate), rate: context.sampleRate })
    }, TICK_MS)

    return {
      context,
      stop() {
        clearInterval(timer)
        source.disconnect()
        stream.getTracks().forEach((t) => t.stop())
        context.close()
      }
    }
  } catch (error) {
    stream.getTracks().forEach((t) => t.stop())
    context?.close()
    throw error
  }
}

export function loudness({ samples, rate }) {
  const count = Math.round(rate * 0.05)
  let sum = 0
  for (let i = samples.length - count; i < samples.length; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / count)
}
