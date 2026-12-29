import { useState } from 'react'
import { CHORDS, chordNotes } from '../music/chords.js'
import { buildMix, parseStep, stepKey, stepTitle, uniqueSteps } from '../music/lessons.js'
import { describePosition } from '../music/theory.js'
import { recordScore } from '../storage.js'
import Neck from './Neck.jsx'
import Practice from './Practice.jsx'
import TopBar from './TopBar.jsx'

function StepCard({ step, lefty }) {
  const chord = step.chord && CHORDS[step.chord]
  return (
    <li>
      <h2>{stepTitle(step)}</h2>
      <Neck step={step} lefty={lefty} />
      <p>{chord ? `${chord.name}: ${chordNotes(chord).join(', ')}` : describePosition(step)}</p>
    </li>
  )
}

/** One lesson from start to finish: what you'll play, playing it, and how it went. */
export default function LessonScreen({ lesson, lefty }) {
  const [phase, setPhase] = useState('intro')
  const [steps, setSteps] = useState(lesson.steps)
  const [result, setResult] = useState(null)

  const begin = (nextSteps) => {
    setSteps(nextSteps)
    setPhase('play')
  }

  const finish = (outcome) => {
    // Extra goes at the tricky ones, and runs without the mic, don't change the lesson's score.
    if (lesson.id && outcome.heard && steps === lesson.steps) recordScore(lesson.id, outcome.percent)
    setResult(outcome)
    setPhase('done')
  }

  if (phase === 'play') return <Practice steps={steps} lefty={lefty} onFinish={finish} />

  if (phase === 'done') {
    const tricky = result.tricky.map(parseStep)
    return (
      <div className="screen">
        <TopBar />
        <main className="done">
          {result.heard ? (
            <>
              <p className="big-score">{result.percent}%</p>
              <h1>{result.percent === 100 ? 'Every one right first time' : `${result.firstTry} of ${result.total} right first time`}</h1>
            </>
          ) : (
            <h1>That’s the lesson finished</h1>
          )}
          {tricky.length > 0 && (
            <>
              <p>These took a few goes:</p>
              <ul className="step-cards">
                {tricky.map((s) => (
                  <StepCard key={stepKey(s)} step={s} lefty={lefty} />
                ))}
              </ul>
              <button className="button primary" onClick={() => begin(buildMix(tricky, Math.max(6, tricky.length * 3)))}>
                Practise just these
              </button>
            </>
          )}
          <button className={tricky.length ? 'button' : 'button primary'} onClick={() => begin(lesson.steps)}>
            Play it again
          </button>
          <a className="button" href="#">
            Choose another lesson
          </a>
        </main>
      </div>
    )
  }

  const cards = uniqueSteps(lesson.steps)
  return (
    <div className="screen">
      <TopBar title={lesson.title} />
      <main className="intro">
        <p className="tip">{lesson.tip}</p>
        <ul className="step-cards">
          {cards.map((s) => (
            <StepCard key={stepKey(s)} step={s} lefty={lefty} />
          ))}
        </ul>
        <p className="key">
          Numbers are fingers: 1 index, 2 middle, 3 ring, 4 little. A ringed letter is an open string; × means don’t play that string.
        </p>
      </main>
      <footer className="action">
        <button className="button primary" onClick={() => begin(lesson.steps)}>
          Start playing
        </button>
        <p>Uses your microphone. The sound stays on your phone.</p>
      </footer>
    </div>
  )
}
