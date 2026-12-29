import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChordJudge, NoteJudge } from '../audio/judges.js'
import { loudness } from '../audio/mic.js'
import { OnsetTracker } from '../audio/onsets.js'
import { playNotes } from '../audio/synth.js'
import { describeChordMiss } from '../music/feedback.js'
import { CHORDS } from '../music/chords.js'
import { stepKey, stepMidis, stepTitle } from '../music/lessons.js'
import { describeMiss, describePosition } from '../music/theory.js'
import MicProblem from './MicProblem.jsx'
import Neck from './Neck.jsx'
import TopBar from './TopBar.jsx'
import { useMic } from './useMic.js'

const CELEBRATE_MS = 550

export default function Practice({ steps, lefty, onFinish }) {
  const [index, setIndex] = useState(0)
  const [state, setState] = useState('waiting') // 'waiting' | 'hit' | 'miss'
  const [message, setMessage] = useState('')
  const step = steps[index]

  const judge = useRef(null)
  const tracker = useMemo(() => new OnsetTracker(), [])
  const deafUntil = useRef(0) // don't mistake our own "Hear it" sound for the player
  const missed = useRef(new Set()) // positions in the lesson that weren't right first time
  const usedMic = useRef(false)
  const meter = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const advance = useCallback(() => {
    judge.current = null
    if (index + 1 < steps.length) {
      setIndex(index + 1)
      setState('waiting')
      setMessage('')
      return
    }
    const firstTry = steps.length - missed.current.size
    onFinish({
      heard: usedMic.current,
      total: steps.length,
      firstTry,
      percent: Math.round((100 * firstTry) / steps.length),
      tricky: [...new Set([...missed.current].map((i) => stepKey(steps[i])))]
    })
  }, [index, steps, onFinish])

  const succeed = () => {
    setState('hit')
    setMessage('')
    timer.current = setTimeout(advance, CELEBRATE_MS)
  }

  const mic = useMic((frame) => {
    if (meter.current) {
      const level = Math.min(1, Math.max(0, 1 + Math.log10(loudness(frame) + 1e-6) / 2.6))
      meter.current.style.transform = `scaleX(${level.toFixed(3)})`
    }
    if (state === 'hit' || performance.now() < deafUntil.current) {
      judge.current = null
      return
    }
    judge.current ??= step.chord ? new ChordJudge(step.chord, tracker) : new NoteJudge(step, tracker)
    const verdict = judge.current.read(frame)
    if (verdict?.type === 'hit') {
      usedMic.current = true
      succeed()
    } else if (verdict?.type === 'miss') {
      missed.current.add(index)
      setState('miss')
      setMessage(step.chord ? describeChordMiss(verdict, CHORDS[step.chord]) : describeMiss(verdict.midi, step))
    }
  })

  const listening = mic.status === 'on' || mic.status === 'starting'

  const hear = () => {
    deafUntil.current = performance.now() + playNotes(stepMidis(step), mic.context()) + 150
  }
  const skip = () => {
    if (state === 'hit') return
    missed.current.add(index)
    advance()
  }

  return (
    <div className="practice">
      <TopBar>
        <progress max={steps.length} value={index + (state === 'hit' ? 1 : 0)} aria-label="Lesson progress" />
        <span className="count">
          {index + 1} of {steps.length}
        </span>
      </TopBar>

      <main>
        <div className="target">
          <h1>{stepTitle(step)}</h1>
          <p>{step.chord ? CHORDS[step.chord].name : describePosition(step)}</p>
        </div>
        <Neck key={index} step={step} lefty={lefty} state={state} height={360} />
      </main>

      <footer className={`listen is-${state}`}>
        {listening ? (
          <>
            <p role="status" className="status">
              {state === 'hit' ? 'That’s it!' : message || (mic.status === 'starting' ? 'Starting the microphone…' : step.chord ? 'Listening. Strum it and let it ring.' : 'Listening. Pluck it once.')}
            </p>
            <div className="meter" aria-hidden="true">
              <div ref={meter} />
            </div>
          </>
        ) : (
          <MicProblem status={mic.status} onRetry={mic.start} />
        )}
        <div className="controls">
          <button className="button" onClick={hear}>
            Hear it
          </button>
          {listening ? (
            <button className="button" onClick={skip}>
              Skip
            </button>
          ) : (
            <button className="button" disabled={state === 'hit'} onClick={succeed}>
              I played it
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
