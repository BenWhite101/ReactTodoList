import { STRINGS, noteName } from '../music/theory.js'
import { CHORDS } from '../music/chords.js'

const W = 300
const EDGE = 38
const NUT = 58

/**
 * The top of the guitar neck, seen as if it stood upright in front of you: thickest string on the
 * left (or on the right, for left-handers). Shows either a single note or a whole chord.
 */
export default function Neck({ step, lefty = false, state = 'waiting', frets = 4, height = 330 }) {
  const chord = step.chord && CHORDS[step.chord]
  const x = (i) => {
    const across = lefty ? 5 - i : i
    return EDGE + (across * (W - 2 * EDGE)) / 5
  }
  // Frets get closer together up the neck, as on a real guitar.
  const span = height - NUT - 8
  const y = (fret) => NUT + (span * (1 - 2 ** (-fret / 12))) / (1 - 2 ** (-frets / 12))

  const marks = STRINGS.map((string, i) => {
    if (chord) return { fret: chord.frets[i], finger: chord.fingers[i] }
    return string.number === step.string ? { fret: step.fret, finger: step.fret } : null
  })
  const label = chord
    ? `${chord.name}: ` +
      STRINGS.map((s, i) => `string ${s.number} ${chord.frets[i] === null ? 'not played' : chord.frets[i] === 0 ? 'open' : `fret ${chord.frets[i]}`}`).join(', ')
    : `String ${step.string}, ${step.fret === 0 ? 'open' : `fret ${step.fret}`}`

  return (
    <svg className={`neck is-${state}`} viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label}>
      <rect className="board" x="16" y={NUT} width={W - 32} height={height - NUT} />
      <rect className="board-shade" x={W - 40} y={NUT} width="24" height={height - NUT} />
      {frets >= 3 && <circle className="inlay" cx={W / 2} cy={(y(2) + y(3)) / 2} r="9" />}
      {Array.from({ length: frets }, (_, f) => (
        <g key={f}>
          <rect className="fret" x="16" y={y(f + 1) - 2} width={W - 32} height="4" />
          <text className="fret-number" x={lefty ? W - 7 : 7} y={(y(f) + y(f + 1)) / 2 + 5}>
            {f + 1}
          </text>
        </g>
      ))}
      <rect className="nut" x="14" y={NUT - 7} width={W - 28} height="9" rx="2" />
      {STRINGS.map((string, i) => {
        const mark = marks[i]
        const played = mark && mark.fret !== null
        const thickness = 1.4 + string.number * 0.55
        return (
          <g key={string.number}>
            <line
              className={played ? 'string played' : 'string'}
              x1={x(i)}
              x2={x(i)}
              y1={NUT - 7}
              y2={height}
              strokeWidth={thickness}
              style={{ '--i': i }}
            />
            {!mark && (
              <text className="string-name" x={x(i)} y="34">
                {noteName(string.midi)}
              </text>
            )}
            {mark && mark.fret === null && (
              <text className="dont-play" x={x(i)} y="37">
                ×
              </text>
            )}
            {mark?.fret === 0 && (
              <g className={chord ? 'open' : 'open target'}>
                <circle cx={x(i)} cy="29" r="15" />
                <text x={x(i)} y="35">
                  {noteName(string.midi)}
                </text>
              </g>
            )}
            {mark?.fret > 0 && (
              <g className="dot">
                <circle cx={x(i)} cy={(y(mark.fret - 1) + y(mark.fret)) / 2 + 4} r="20" />
                <text x={x(i)} y={(y(mark.fret - 1) + y(mark.fret)) / 2 + 11}>
                  {mark.finger}
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
