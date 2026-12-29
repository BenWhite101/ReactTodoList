import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'
import { openMic } from './audio/mic.js'
import { LESSONS, stepMidis } from './music/lessons.js'
import { framesOf, recording } from './testAudio.js'

vi.mock('./audio/mic.js', async (original) => ({ ...(await original()), openMic: vi.fn() }))

const goTo = (hash) =>
  act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
const click = (name) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
  window.scrollTo = vi.fn()
  vi.useFakeTimers()
  openMic.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('every lesson can be opened from the start', () => {
  render(<App />)
  const links = () => screen.getAllByRole('link').map((a) => a.getAttribute('href'))
  const notes = links()
  fireEvent.click(screen.getByRole('button', { name: 'Chords' }))
  const all = [...notes, ...links()]
  for (const { id } of LESSONS) expect(all).toContain(`#${id}`)
})

test('playing a whole lesson into the microphone finishes it and saves the score', async () => {
  let hearFrame
  const stop = vi.fn()
  openMic.mockImplementation(async (onFrame) => {
    hearFrame = onFrame
    return { stop }
  })
  render(<App />)
  await goTo('first-string')
  await click('Start playing')

  const { steps } = LESSONS.find((l) => l.id === 'first-string')
  const sound = recording(steps.map((s, i) => ({ midis: stepMidis(s), at: 0.6 + i * 1.2 })), steps.length * 1.2 + 1)
  for (const frame of framesOf(sound)) {
    if (!screen.queryByRole('progressbar')) break
    await act(async () => {
      hearFrame(frame)
      vi.advanceTimersByTime(50)
    })
  }

  expect(screen.getByText('Every one right first time')).toBeInTheDocument()
  expect(stop).toHaveBeenCalled()
  await goTo('')
  expect(screen.getByText('Best 100%')).toBeInTheDocument()
})

test('with the microphone blocked, the lesson still works by hand and sets no score', async () => {
  openMic.mockRejectedValue(Object.assign(new Error('no'), { name: 'NotAllowedError' }))
  render(<App />)
  await goTo('em-am')
  await click('Start playing')
  expect(screen.getByRole('alert')).toHaveTextContent('The microphone is blocked')
  for (let i = 0; i < 12; i++) {
    await click('I played it')
    await act(async () => vi.advanceTimersByTime(600))
  }
  expect(screen.getByText('That’s the lesson finished')).toBeInTheDocument()
  expect(localStorage.getItem('firstFrets.scores')).toBeNull()
})

test('skipped notes are offered again at the end', async () => {
  openMic.mockResolvedValue({ stop: vi.fn() })
  render(<App />)
  await goTo('g-c')
  await click('Start playing')
  for (let i = 0; i < 12; i++) await click('Skip')
  await click('Practise just these')
  expect(screen.getByText('1 of 6')).toBeInTheDocument()
})

test('a mix remembers the chosen chords', async () => {
  render(<App />)
  await goTo('mix-chords')
  await click('A minor')
  await click('G major')
  await goTo('')
  await goTo('mix-chords')
  expect(screen.getByRole('button', { name: 'A minor' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'G major' })).toHaveAttribute('aria-pressed', 'false')
  await click('Practise 3 chords')
  expect(screen.getByRole('heading', { name: 'Your chords' })).toBeInTheDocument()
})
