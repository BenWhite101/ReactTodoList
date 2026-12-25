import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import App from './App'
import { applyOps } from './listOps'

const PASSCODE = 'carrots'

// A tiny stand-in for the Netlify Function
let server
function installFakeServer(initialTodos = []) {
  server = { todos: initialTodos, aisles: {}, requests: [] }
  global.fetch = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET'
    const body = options.body ? JSON.parse(options.body) : null
    server.requests.push({ method, body })
    const reply = (status, data) => ({ ok: status < 400, status, json: async () => data })
    if (options.headers['x-shared-passcode'] !== PASSCODE) return reply(401, { error: 'unauthorized' })
    if (method === 'POST') Object.assign(server, applyOps({ todos: server.todos, aisles: server.aisles }, body.ops))
    return reply(200, { todos: server.todos, aisles: server.aisles })
  })
}

function saveLocal(state) {
  localStorage.setItem('todoApp.state', JSON.stringify({ version: 1, theme: 'purple', ...state }))
}

beforeEach(() => {
  localStorage.clear()
  installFakeServer([{ id: 's1', name: 'Shared bread', complete: false }])
})

afterEach(() => {
  vi.useRealTimers()
  delete global.fetch
})

test('asks for the passcode once, then remembers it on this phone', async () => {
  saveLocal({ todos: [{ id: 'l1', name: 'My milk', complete: false }] })
  const { unmount } = render(<App />)

  fireEvent.click(screen.getByLabelText('Open menu'))
  fireEvent.click(screen.getByRole('button', { name: 'Shared list' }))
  const input = screen.getByLabelText('Passcode')

  fireEvent.change(input, { target: { value: 'potatoes' } })
  fireEvent.click(screen.getByRole('button', { name: 'Join shared list' }))
  expect(await screen.findByRole('alert')).toHaveTextContent("didn't work")

  fireEvent.change(input, { target: { value: PASSCODE } })
  fireEvent.click(screen.getByRole('button', { name: 'Join shared list' }))
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()
  expect(screen.queryByText('My milk')).not.toBeInTheDocument()
  expect(localStorage.getItem('todoApp.sharedPasscode')).toBe(PASSCODE)

  // Opening the app again goes straight to the shared list, no passcode needed
  unmount()
  render(<App />)
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()
  expect(screen.queryByLabelText('Passcode')).toBeNull()
})

test('changes on the shared list go to the server and leave my own list alone', async () => {
  saveLocal({ todos: [{ id: 'l1', name: 'My milk', complete: false }], activeList: 'shared' })
  localStorage.setItem('todoApp.sharedPasscode', PASSCODE)
  render(<App />)
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()

  const input = screen.getByLabelText('Add an item')
  fireEvent.change(input, { target: { value: 'Shared eggs' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(screen.getByText('Shared eggs')).toBeInTheDocument() // shows straight away
  await waitFor(() => expect(server.todos.map(todo => todo.name)).toContain('Shared eggs'))

  fireEvent.click(screen.getByText('Shared bread'))
  await waitFor(() => expect(server.todos.find(todo => todo.id === 's1').complete).toBe(true))

  // Switch back to my own list from the header
  fireEvent.click(screen.getByLabelText(/Switch to my list/))
  expect(screen.getByText('My milk')).toBeInTheDocument()
  expect(screen.queryByText('Shared eggs')).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('todoApp.state')).todos).toHaveLength(1)
})

test('keeps changes made offline and sends them when back online', async () => {
  saveLocal({ todos: [], activeList: 'shared' })
  localStorage.setItem('todoApp.sharedPasscode', PASSCODE)
  render(<App />)
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()

  const onlineFetch = global.fetch
  global.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') })

  const input = screen.getByLabelText('Add an item')
  fireEvent.change(input, { target: { value: 'Offline apples' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/will sync when you're back online/))
  expect(screen.getByText('Offline apples')).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('todoApp.shared')).pending).toHaveLength(1)

  global.fetch = onlineFetch
  window.dispatchEvent(new Event('online'))
  await waitFor(() => expect(server.todos.map(todo => todo.name)).toContain('Offline apples'))
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
})

function openSharedList() {
  saveLocal({ todos: [], activeList: 'shared' })
  localStorage.setItem('todoApp.sharedPasscode', PASSCODE)
  return render(<App />)
}

test('"New List" made offline keeps items the other phone added meanwhile', async () => {
  openSharedList()
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()

  const onlineFetch = global.fetch
  global.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') })
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  fireEvent.click(screen.getByLabelText('Open menu'))
  fireEvent.click(screen.getByText('New List'))
  confirmSpy.mockRestore()
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/offline/))

  server.todos = [...server.todos, { id: 's2', name: 'Their eggs', complete: false }]
  global.fetch = onlineFetch
  window.dispatchEvent(new Event('online'))
  expect(await screen.findByText('Their eggs')).toBeInTheDocument()
  expect(server.todos.map(todo => todo.name)).toEqual(['Their eggs'])
})

test('offline changes still sync after switching to my own list', async () => {
  openSharedList()
  expect(await screen.findByText('Shared bread')).toBeInTheDocument()

  const onlineFetch = global.fetch
  global.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') })
  const input = screen.getByLabelText('Add an item')
  fireEvent.change(input, { target: { value: 'Offline apples' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(await screen.findByRole('status')).toBeInTheDocument()
  fireEvent.click(screen.getByLabelText(/Switch to my list/))

  global.fetch = onlineFetch
  window.dispatchEvent(new Event('online'))
  await waitFor(() => expect(server.todos.map(todo => todo.name)).toContain('Offline apples'))
})

test('gives up on a request that hangs and tries again', async () => {
  vi.useFakeTimers()
  const workingFetch = global.fetch
  global.fetch = vi.fn((url, { signal } = {}) => new Promise((resolve, reject) => {
    if (signal) signal.addEventListener('abort', () => reject(new Error('aborted')))
  }))
  openSharedList()
  expect(global.fetch).toHaveBeenCalledTimes(1)
  global.fetch = workingFetch
  await act(async () => { await vi.advanceTimersByTimeAsync(16000) })
  expect(screen.getByText('Shared bread')).toBeInTheDocument()
})

test('does not claim the shared list is empty before it has ever loaded', async () => {
  const onlineFetch = global.fetch
  global.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') })
  openSharedList()
  expect(await screen.findByRole('status')).toHaveTextContent(/will load when you're back online/)
  expect(screen.getByText(/hasn't loaded/)).toBeInTheDocument()
  expect(screen.queryByText(/shared list is empty/)).toBeNull()

  server.todos = []
  global.fetch = onlineFetch
  window.dispatchEvent(new Event('online'))
  expect(await screen.findByText(/shared list is empty/)).toBeInTheDocument()
})
