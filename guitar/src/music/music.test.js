import { CHORDS, CHORD_IDS, chordNotes } from './chords.js'
import { describeChordMiss } from './feedback.js'
import { LESSONS, TRACKS, buildMix, stepKey, stepMidis } from './lessons.js'
import { describeMiss, noteName, pitchClass } from './theory.js'

test.each(CHORD_IDS)('the %s shape sounds exactly the notes it lists', (id) => {
  const { midis, tones, frets, fingers } = CHORDS[id]
  const sounded = new Set(midis.filter((m) => m !== null).map(pitchClass))
  expect([...sounded].sort()).toEqual([...tones].sort())
  frets.forEach((fret, i) => expect(fingers[i] > 0).toBe(fret > 0))
})

test('chords spell their notes the usual way', () => {
  expect(chordNotes(CHORDS.D)).toEqual(['D', 'F#', 'A'])
  expect(chordNotes(CHORDS.C7)).toEqual(['C', 'E', 'B♭'])
})

test('every lesson is playable', () => {
  expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
  for (const lesson of LESSONS) {
    expect(TRACKS.map((t) => t.id)).toContain(lesson.track)
    expect(lesson.tip && lesson.title && lesson.label).toBeTruthy()
    for (const step of lesson.steps) {
      if (step.chord) expect(CHORDS).toHaveProperty(step.chord)
      else expect(step.fret >= 0 && step.fret <= 4 && step.string >= 1 && step.string <= 6).toBe(true)
    }
  }
})

test('the C major scale lesson is a C major scale', () => {
  const names = LESSONS.find((l) => l.id === 'c-major-scale').steps.slice(0, 8).map((s) => noteName(stepMidis(s)[0]))
  expect(names).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'])
})

test('a mix uses every choice and never repeats one straight away', () => {
  const choices = ['G', 'C', 'D'].map((chord) => ({ chord }))
  for (let round = 0; round < 50; round++) {
    const run = buildMix(choices).map(stepKey)
    expect(run).toHaveLength(16)
    expect(new Set(run).size).toBe(3)
    run.forEach((key, i) => i && expect(key).not.toBe(run[i - 1]))
  }
  expect(buildMix([{ chord: 'G' }], 4)).toHaveLength(4)
})

test('note feedback points towards the right note', () => {
  const g = { string: 1, fret: 3 }
  expect(describeMiss(66, g)).toBe('Heard F#. That’s 1 fret too low.')
  expect(describeMiss(64, g)).toBe('Heard E, the open string. Press down just behind the 3rd fret.')
  expect(describeMiss(55, g)).toMatch(/lower than this one.*1st string/)
  expect(describeMiss(59, g)).toMatch(/open 2nd string/)
})

test('chord feedback names what to fix', () => {
  const best = { id: 'E', score: 0.8 }
  expect(describeChordMiss({ missing: [], open: [5], best }, CHORDS.E)).toMatch(/5th string sounds open/)
  expect(describeChordMiss({ missing: [8], open: [], best }, CHORDS.E)).toBe('I can’t hear the G#. Check the 3rd string is ringing clearly.')
  expect(describeChordMiss({ missing: [8], open: [], best: { id: 'Em', score: 0.9 } }, CHORDS.E)).toMatch(/more like Em/)
})
