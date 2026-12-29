const plans = new Map()

function planFor(size) {
  if (!plans.has(size)) {
    const cos = new Float64Array(size / 2)
    const sin = new Float64Array(size / 2)
    for (let i = 0; i < size / 2; i++) {
      cos[i] = Math.cos((2 * Math.PI * i) / size)
      sin[i] = Math.sin((2 * Math.PI * i) / size)
    }
    const hann = new Float64Array(size)
    for (let i = 0; i < size; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1))
    const reverse = new Uint32Array(size)
    const bits = Math.log2(size)
    for (let i = 0; i < size; i++) reverse[i] = (reverse[i >> 1] >> 1) | ((i & 1) << (bits - 1))
    plans.set(size, { cos, sin, hann, reverse, re: new Float64Array(size), im: new Float64Array(size) })
  }
  return plans.get(size)
}

/** Magnitude spectrum of a power-of-two block, with a Hann window applied. */
export function magnitudes(samples) {
  const size = samples.length
  const { cos, sin, hann, reverse, re, im } = planFor(size)
  for (let i = 0; i < size; i++) {
    re[reverse[i]] = samples[i] * hann[i]
    im[i] = 0
  }
  for (let half = 1; half < size; half *= 2) {
    const stride = size / (2 * half)
    for (let start = 0; start < size; start += 2 * half) {
      for (let k = 0; k < half; k++) {
        const a = start + k
        const b = a + half
        const c = cos[k * stride]
        const s = sin[k * stride]
        const tr = re[b] * c + im[b] * s
        const ti = im[b] * c - re[b] * s
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
      }
    }
  }
  const out = new Float32Array(size / 2)
  for (let i = 0; i < out.length; i++) out[i] = Math.hypot(re[i], im[i])
  return out
}
