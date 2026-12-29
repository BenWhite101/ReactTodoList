import { useRef, useState } from 'react'
import { pitchOf } from '../audio/judges.js'
import { playNotes } from '../audio/synth.js'
import { STRINGS, freqToMidi, noteName, ordinal } from '../music/theory.js'
import MicProblem from './MicProblem.jsx'
import TopBar from './TopBar.jsx'
import { useMic } from './useMic.js'

const IN_TUNE = 6 // cents
const HOLD_MS = 1500 // keep showing a reading briefly after the string fades

const median = (values) => [...values].sort((a, b) => a - b)[values.length >> 1]

export default function Tuner() {
  const [chosen, setChosen] = useState(null) // string number, or null to work it out
  const [reading, setReading] = useState(null) // { string, cents }
  const [tuned, setTuned] = useState(() => new Set())
  const recent = useRef([])
  const lastHeard = useRef(0)
  const deafUntil = useRef(0)
  const inTuneFor = useRef(0)

  const mic = useMic((frame) => {
    const now = performance.now()
    if (now < deafUntil.current) return
    const pitch = pitchOf(frame)
    if (!pitch || pitch.clarity < 0.88) {
      recent.current = []
      inTuneFor.current = 0
      if (reading && now - lastHeard.current > HOLD_MS) setReading(null)
      return
    }
    const midi = freqToMidi(pitch.freq)
    // A new string: forget the old one's readings.
    if (recent.current.length && Math.abs(midi - median(recent.current)) > 0.8) recent.current = []
    recent.current = [...recent.current, midi].slice(-7)
    if (recent.current.length < 3) return
    lastHeard.current = now
    const steady = median(recent.current)
    const string =
      STRINGS.find((s) => s.number === chosen) ??
      STRINGS.reduce((a, b) => (Math.abs(b.midi - steady) < Math.abs(a.midi - steady) ? b : a))
    const cents = Math.round((steady - string.midi) * 100)
    setReading({ string: string.number, cents })
    inTuneFor.current = Math.abs(cents) <= IN_TUNE ? inTuneFor.current + 1 : 0
    if (inTuneFor.current >= 6 && !tuned.has(string.number)) setTuned(new Set(tuned).add(string.number))
  })

  const pick = (string) => {
    const next = chosen === string.number ? null : string.number
    setChosen(next)
    setReading(null)
    recent.current = []
    if (next) deafUntil.current = performance.now() + playNotes([string.midi], mic.context()) + 150
  }

  const shown = STRINGS.find((s) => s.number === (reading?.string ?? chosen))
  const cents = reading?.cents ?? 0
  const good = reading && Math.abs(cents) <= IN_TUNE
  const advice = !reading
    ? chosen
      ? `Pluck the ${ordinal(chosen)} string.`
      : 'Pluck one string and let it ring.'
    : good
      ? 'In tune'
      : Math.abs(cents) > 250
        ? `A long way ${cents < 0 ? 'below' : 'above'}. Tap the string you’re tuning, then ${cents < 0 ? 'tighten' : 'loosen'} it slowly.`
        : cents < 0
          ? 'Too low. Tighten the string.'
          : 'Too high. Loosen the string.'

  return (
    <div className={`tuner ${good ? 'is-hit' : ''}`}>
      <TopBar title="Tuner" />
      <main>
        <div className="tuner-note">
          <p className="letter">{shown ? noteName(shown.midi) : '–'}</p>
          <p>{shown ? `${ordinal(shown.number)} string` : ' '}</p>
        </div>
        <div className="scale" aria-hidden="true">
          {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((c) => (
            <i key={c} className={c === 0 ? 'centre' : ''} />
          ))}
          <b style={{ left: `${50 + Math.max(-50, Math.min(50, cents))}%`, opacity: reading ? 1 : 0.25 }} />
        </div>
        {mic.status === 'on' || mic.status === 'starting' ? (
          <p className="advice" role="status">
            {mic.status === 'starting' ? 'Starting the microphone…' : advice}
          </p>
        ) : (
          <MicProblem status={mic.status} onRetry={mic.start} />
        )}
      </main>
      <footer>
        <p>Tap a string to hear it and tune only that one.</p>
        <div className="pegs">
          {STRINGS.map((s) => (
            <button
              key={s.number}
              aria-pressed={chosen === s.number}
              className={tuned.has(s.number) ? 'tuned' : ''}
              aria-label={`${s.name} string${tuned.has(s.number) ? ', in tune' : ''}`}
              onClick={() => pick(s)}
            >
              {noteName(s.midi)}
              <small>{s.number}</small>
            </button>
          ))}
        </div>
      </footer>
    </div>
  )
}
