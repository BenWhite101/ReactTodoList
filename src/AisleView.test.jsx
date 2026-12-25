import React from 'react'
import { render, screen, fireEvent, within, act, waitFor } from '@testing-library/react'
import App from './App'
import { applyOps } from './listOps'

function saveLocal(state) {
  localStorage.setItem('todoApp.state', JSON.stringify({ version: 1, theme: 'purple', ...state }))
}

function sectionOf(name) {
  return screen.getByText(name).closest('section')
}

function addItem(name) {
  const input = screen.getByLabelText('Add an item')
  fireEvent.change(input, { target: { value: name } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  delete global.fetch
})

test('"Group by aisle" in the menu switches views and is remembered', () => {
  saveLocal({ todos: [
    { id: '1', name: 'Milk', complete: false },
    { id: '2', name: 'Steak', complete: false },
    { id: '3', name: 'Bread', complete: true }
  ] })
  render(<App />)
  expect(screen.queryByRole('heading', { name: /Dairy/ })).toBeNull()

  fireEvent.click(screen.getByLabelText('Open menu'))
  const toggle = screen.getByRole('switch', { name: 'Group by aisle' })
  expect(toggle).toHaveAttribute('aria-checked', 'false')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-checked', 'true')

  expect(sectionOf('Milk')).toHaveAttribute('aria-label', 'Dairy')
  expect(sectionOf('Steak')).toHaveAttribute('aria-label', 'Protein')
  expect(sectionOf('Bread')).toHaveAttribute('aria-label', 'Done')
  expect(JSON.parse(localStorage.getItem('todoApp.state')).listView).toBe('aisles')
})

test('choosing an aisle moves the item and is learned for next time', () => {
  saveLocal({ listView: 'aisles', todos: [{ id: '1', name: 'Lightbulbs', complete: false }] })
  render(<App />)
  expect(sectionOf('Lightbulbs')).toHaveAttribute('aria-label', 'Other')

  fireEvent.contextMenu(screen.getByText('Lightbulbs'))
  const sheet = screen.getByRole('dialog', { name: /Lightbulbs/ })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Cleaning' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(sectionOf('Lightbulbs')).toHaveAttribute('aria-label', 'Cleaning')

  // Ticking and clearing it, then adding it again later, puts it straight in Cleaning
  fireEvent.click(screen.getByText('Lightbulbs'))
  fireEvent.click(screen.getByRole('button', { name: 'Clear done' }))
  addItem('lightbulb')
  expect(sectionOf('lightbulb')).toHaveAttribute('aria-label', 'Cleaning')
})

test('press and hold opens the aisle picker without ticking the item', () => {
  vi.useFakeTimers()
  saveLocal({ listView: 'aisles', todos: [{ id: '1', name: 'Milk', complete: false }] })
  render(<App />)
  const name = screen.getByText('Milk')

  fireEvent.pointerDown(name)
  act(() => { vi.advanceTimersByTime(600) })
  fireEvent.pointerUp(name)
  fireEvent.click(name)

  expect(screen.getByRole('dialog', { name: /Milk/ })).toBeInTheDocument()
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dairy' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('checkbox', { name: 'Milk' })).not.toBeChecked()

  // A normal tap still ticks it
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
  fireEvent.click(name)
  expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeChecked()
})

test('aisle corrections on the shared list are sent to the server for both phones', async () => {
  let server = { todos: [{ id: 's1', name: 'Lightbulbs', complete: false }], aisles: {} }
  global.fetch = vi.fn(async (url, options = {}) => {
    if (options.method === 'POST') server = applyOps(server, JSON.parse(options.body).ops)
    return { ok: true, status: 200, json: async () => server }
  })
  saveLocal({ listView: 'aisles', activeList: 'shared', todos: [] })
  localStorage.setItem('todoApp.sharedPasscode', 'carrots')
  render(<App />)
  expect(await screen.findByText('Lightbulbs')).toBeInTheDocument()

  fireEvent.contextMenu(screen.getByText('Lightbulbs'))
  const sheet = screen.getByRole('dialog')
  expect(within(sheet).getByText('Both phones will remember this.')).toBeInTheDocument()
  fireEvent.click(within(sheet).getByRole('button', { name: 'Cleaning' }))
  await waitFor(() => expect(server.aisles).toEqual({ 'lightbulb': 'cleaning' }))
  expect(sectionOf('Lightbulbs')).toHaveAttribute('aria-label', 'Cleaning')
})

test('the edit button works first time after closing the aisle picker', () => {
  saveLocal({ listView: 'aisles', todos: [{ id: '1', name: 'Milk', complete: false }] })
  render(<App />)
  fireEvent.contextMenu(screen.getByText('Milk'))
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  const edit = screen.getByLabelText('Edit Milk')
  fireEvent.pointerDown(edit)
  fireEvent.pointerUp(edit)
  fireEvent.click(edit)
  expect(screen.getByText('Milk')).toHaveAttribute('contenteditable', 'true')
})
