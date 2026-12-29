import { CHORDS, CHORD_IDS } from '../music/chords.js'
import { fretMidi, freqToMidi } from '../music/theory.js'
import { stepMidis } from '../music/lessons.js'
import { framesOf, recording } from '../testAudio.js'
import { ChordJudge, NoteJudge, pitchOf } from './judges.js'

const verdicts = (judge, plucks, seconds = 2) => {
  const found = []
  for (const frame of framesOf(recording(plucks, seconds))) {
    const verdict = judge.read(frame)
    if (verdict) found.push(verdict)
  }
  return found
}
const strum = (id, at = 0.6) => ({ midis: stepMidis({ chord: id }), at })
const types = (list) => list.map((v) => v.type)

test('reads the pitch of every note in the first four frets to within 10 cents', () => {
  for (let midi = 40; midi <= 68; midi++) {
    const frames = [...framesOf(recording([{ midis: [midi], at: 0.3 }], 0.9))]
    const pitch = pitchOf(frames[13])
    expect(Math.abs(freqToMidi(pitch.freq) - midi)).toBeLessThan(0.1)
  }
})

test('accepts the right note', () => {
  for (const target of [{ string: 6, fret: 0 }, { string: 5, fret: 3 }, { string: 3, fret: 2 }, { string: 1, fret: 3 }]) {
    expect(types(verdicts(new NoteJudge(target), [{ midis: [fretMidi(target.string, target.fret)], at: 0.6 }]))).toEqual(['hit'])
  }
})

test('says which wrong note it heard', () => {
  expect(verdicts(new NoteJudge({ string: 1, fret: 1 }), [{ midis: [67], at: 0.6 }])).toEqual([{ type: 'miss', midi: 67 }])
})

test('recognises a note while other strings are still ringing', () => {
  const heard = verdicts(new NoteJudge({ string: 4, fret: 0 }), [{ midis: [40], at: 0.4 }, { midis: [45], at: 0.9 }, { midis: [50], at: 1.4 }], 2.4)
  expect(heard.at(-1)).toEqual({ type: 'hit' })
})

test('says nothing when nobody is playing', () => {
  expect(verdicts(new NoteJudge({ string: 5, fret: 0 }), [])).toEqual([])
  expect(verdicts(new ChordJudge('G'), [])).toEqual([])
})

test('a string left ringing from before does not count as playing the note', () => {
  const frames = [...framesOf(recording([{ midis: [45], at: 0.4 }], 2.4))]
  const judge = new NoteJudge({ string: 5, fret: 0 })
  expect(frames.slice(20).map((f) => judge.read(f)).filter(Boolean)).toEqual([])
})

test.each(CHORD_IDS)('accepts %s when it is played', (id) => {
  expect(types(verdicts(new ChordJudge(id), [strum(id)]))).toContain('hit')
})

test('does not accept a different chord', () => {
  for (const [played, wanted] of [['Em', 'E'], ['E', 'Em'], ['A', 'Am'], ['Am', 'C'], ['C', 'Am'], ['D', 'Dm'], ['E7', 'E'], ['G', 'Em'], ['A', 'A7']]) {
    expect(types(verdicts(new ChordJudge(wanted), [strum(played)]))).not.toContain('hit')
  }
})

test('names the string that was left open', () => {
  const midis = [...CHORDS.E.midis]
  midis[1] = 45 // 5th string not pressed
  const heard = verdicts(new ChordJudge('E'), [{ midis, at: 0.6 }])
  expect(heard[0]).toMatchObject({ type: 'miss', open: [5] })
})
