// Spots plucks and strums in a running stream of audio.
// A frame is { samples, end, rate }: the latest stretch of sound, where `end` is the position of
// its last sample counted from when listening began.

const HOP_SECONDS = 0.01
const LOOKBACK = 6 // hops
const MIN_GAP = 0.09 // seconds; a strum's strings land closer together than this
const QUIETEST = 0.0012

export class OnsetTracker {
  constructor() {
    this.levels = []
    this.nextHop = null
    this.last = null
    this.floor = 0.0005
  }

  /** Reads the part of the frame not seen before. Returns the position of the last onset, or null. */
  read({ samples, end, rate }) {
    const hop = Math.round(HOP_SECONDS * rate)
    const start = end - samples.length
    if (this.nextHop === null || this.nextHop < start + 5) {
      this.nextHop = Math.max(start + 5, end - 10 * hop)
      this.levels = []
    }
    while (this.nextHop + hop <= end) {
      const from = this.nextHop - start
      // Differences between samples favour the bright "tick" of a pluck over notes already ringing.
      let sum = 0
      let power = 0
      for (let i = from; i < from + hop; i++) {
        // (Averaging neighbours first keeps hiss from swamping a gentle pluck.)
        const d = samples[i] + samples[i - 1] + samples[i - 2] - samples[i - 3] - samples[i - 4] - samples[i - 5]
        sum += d * d
        power += samples[i] * samples[i]
      }
      const level = Math.sqrt(sum / hop)
      const loudness = Math.sqrt(power / hop)
      this.floor = loudness < this.floor ? loudness : Math.min(0.02, this.floor * 1.002 + 1e-7)

      if (this.levels.length >= LOOKBACK) {
        const recent = this.levels.slice(-LOOKBACK)
        const typical = recent.reduce((a, b) => a + b, 0) / LOOKBACK
        const isOnset = level > 1.7 * typical && level > Math.max(...recent) * 1.25 && loudness > Math.max(QUIETEST, 2 * this.floor)
        if (isOnset && (this.last === null || this.nextHop - this.last > MIN_GAP * rate)) this.last = this.nextHop
      }
      this.levels.push(level)
      if (this.levels.length > 20) this.levels.shift()
      this.nextHop += hop
    }
    return this.last
  }
}
