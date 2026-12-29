import { useState } from 'react'
import { CHORDS, CHORD_IDS } from '../music/chords.js'
import { NOTE_CHOICES, buildMix, parseStep, stepKey, stepTitle } from '../music/lessons.js'
import { STRINGS, describePosition } from '../music/theory.js'
import { load, save } from '../storage.js'
import LessonScreen from './LessonScreen.jsx'
import TopBar from './TopBar.jsx'

const DEFAULTS = { notes: ['3:0', '3:2', '2:0', '2:1'], chords: ['G', 'C', 'D'] }

function Choice({ step, name, chosen, onToggle }) {
  return (
    <button className="choice" aria-pressed={chosen} aria-label={name} onClick={onToggle}>
      {stepTitle(step)}
    </button>
  )
}

export default function Mix({ track, lefty }) {
  const [picked, setPicked] = useState(() => new Set(load(`mix.${track}`, DEFAULTS[track])))
  const [lesson, setLesson] = useState(null)

  const toggle = (key) => {
    const next = new Set(picked)
    if (!next.delete(key)) next.add(key)
    setPicked(next)
    save(`mix.${track}`, [...next])
  }

  if (lesson) return <LessonScreen lesson={lesson} lefty={lefty} />

  const make = () =>
    setLesson({
      title: `Your ${track}`,
      tip: 'They’ll come up in random order. Look at the shapes first, then start when you’re ready.',
      steps: buildMix([...picked].map(parseStep))
    })

  const choice = (step, name) => {
    const key = stepKey(step)
    return <Choice key={key} step={step} name={name} chosen={picked.has(key)} onToggle={() => toggle(key)} />
  }

  return (
    <div className="screen">
      <TopBar title={`Choose your ${track}`} />
      <main className="mix">
        {track === 'chords' ? (
          <div className="chord-choices">{CHORD_IDS.map((id) => choice({ chord: id }, CHORDS[id].name))}</div>
        ) : (
          <>
            <div className="note-choices frets" aria-hidden="true">
              <span />
              {['Open', '1', '2', '3', '4'].map((f) => (
                <span key={f}>{f === 'Open' ? f : `Fret ${f}`}</span>
              ))}
            </div>
            {[...NOTE_CHOICES].reverse().map((row) => (
              <div className="note-choices" key={row[0].string}>
                <span>{STRINGS.find((s) => s.number === row[0].string).name}</span>
                {row.map((step) => choice(step, `${stepTitle(step)}, ${describePosition(step)}`))}
              </div>
            ))}
          </>
        )}
      </main>
      <footer className="action">
        <button className="button primary" disabled={picked.size === 0} onClick={make}>
          Practise {picked.size || ''} {picked.size === 1 ? track.slice(0, -1) : track}
        </button>
        {picked.size === 0 && <p>Pick at least one.</p>}
      </footer>
    </div>
  )
}
