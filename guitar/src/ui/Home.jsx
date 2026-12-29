import { useState } from 'react'
import { LESSONS, TRACKS } from '../music/lessons.js'
import { load, save } from '../storage.js'

/** The guitar's body: sound hole, rosette and strings. Decoration only. */
function Body() {
  return (
    <svg className="body-art" viewBox="0 0 390 204" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <circle className="ring-outer" cx="270" cy="102" r="96" />
      <circle className="ring-pearl" cx="270" cy="102" r="87" />
      <circle className="ring-inner" cx="270" cy="102" r="78" />
      <circle className="hole" cx="270" cy="102" r="72" />
      <path className="brace" d="M202 78a72 72 0 0 1 136 0z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <line className="body-string-shadow" x1="-3000" x2="600" y1={68 + i * 15} y2={68 + i * 15} strokeWidth={4 - i * 0.5} />
          <line className="body-string" x1="-3000" x2="600" y1={64 + i * 15} y2={64 + i * 15} strokeWidth={4 - i * 0.5} />
        </g>
      ))}
    </svg>
  )
}

export default function Home({ lefty, onLefty }) {
  const [track, setTrack] = useState(() => load('track', 'notes'))
  const scores = load('scores', {})

  const choose = (id) => {
    setTrack(id)
    save('track', id)
  }

  return (
    <div className="home">
      <header className="hero">
        <h1>First Frets</h1>
        <Body />
        <p>Pick a lesson, play your guitar, and the app listens.</p>
      </header>

      <main>
        <a className="tune-first" href="#tuner">
          <span>
            <strong>Tune up first</strong>
            The app can only recognise a guitar that’s in tune.
          </span>
          <span className="button">Tuner</span>
        </a>

        <div className="tabs" role="group" aria-label="Lesson type">
          {TRACKS.map((t) => (
            <button key={t.id} aria-pressed={track === t.id} onClick={() => choose(t.id)}>
              {t.name}
            </button>
          ))}
        </div>

        <ul className="lessons">
          {LESSONS.filter((l) => l.track === track).map((lesson) => (
            <li key={lesson.id}>
              <a href={`#${lesson.id}`}>
                <span className="lesson-label">{lesson.label}</span>
                <span className="lesson-title">{lesson.title}</span>
                {scores[lesson.id] !== undefined && <span className="lesson-score">Best {scores[lesson.id]}%</span>}
              </a>
            </li>
          ))}
          <li className="own-mix">
            <a href={`#mix-${track}`}>
              <span className="lesson-label">Your mix</span>
              <span className="lesson-title">Choose which {track} to practise</span>
            </a>
          </li>
        </ul>

        <label className="lefty">
          <input id="lefty" type="checkbox" checked={lefty} onChange={(e) => onLefty(e.target.checked)} />
          Left-handed diagrams
        </label>
      </main>
    </div>
  )
}
