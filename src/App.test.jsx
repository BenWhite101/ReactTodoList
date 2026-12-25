import React from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import App from './App'

const STATE_KEY = 'todoApp.state'

function saveState(todos, theme = 'purple') {
  localStorage.setItem(STATE_KEY, JSON.stringify({ version: 1, todos, theme }))
}

function addItem(name) {
  const input = screen.getByLabelText('Add an item')
  fireEvent.change(input, { target: { value: name } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

function row(name) {
  return screen.getByText(name).closest('.todo')
}

beforeEach(() => {
  localStorage.clear()
  document.body.className = ''
})

test('adds an item with Enter and clears the input', () => {
  render(<App />)
  addItem('Milk')
  expect(screen.getByText('Milk')).toBeInTheDocument()
  expect(screen.getByLabelText('Add an item')).toHaveValue('')
  expect(screen.getByText('left').textContent).toBe('1 left')
})

test('loads saved items and theme on the first render without overwriting them', () => {
  saveState([{ id: 'a', name: 'Bread', complete: true }], 'white')
  render(<App />)
  expect(row('Bread')).toHaveClass('complete')
  expect(document.body.className).toBe('white')
  expect(JSON.parse(localStorage.getItem(STATE_KEY)).todos).toHaveLength(1)
})

test('tapping the name ticks an item, but not while it is being edited', () => {
  saveState([{ id: 'a', name: 'Eggs', complete: false }])
  render(<App />)
  const checkbox = within(row('Eggs')).getByRole('checkbox')

  fireEvent.click(screen.getByText('Eggs'))
  expect(checkbox).toBeChecked()
  fireEvent.click(screen.getByText('Eggs'))
  expect(checkbox).not.toBeChecked()

  fireEvent.click(screen.getByLabelText('Edit Eggs'))
  fireEvent.click(screen.getByText('Eggs'))
  expect(checkbox).not.toBeChecked()

  const name = screen.getByText('Eggs')
  name.textContent = 'Eggs (large)'
  fireEvent.keyDown(name, { key: 'Enter' })
  expect(screen.getByText('Eggs (large)')).toBeInTheDocument()
  expect(checkbox).not.toBeChecked()
})

test('"Clear done" removes only ticked items and is disabled when none are ticked', () => {
  saveState([
    { id: 'a', name: 'Milk', complete: true },
    { id: 'b', name: 'Tea', complete: false }
  ])
  render(<App />)
  const clear = screen.getByRole('button', { name: 'Clear done' })
  fireEvent.click(clear)
  expect(screen.queryByText('Milk')).not.toBeInTheDocument()
  expect(screen.getByText('Tea')).toBeInTheDocument()
  expect(clear).toBeDisabled()
})

test('"New List" asks before removing everything', () => {
  saveState([{ id: 'a', name: 'Rice', complete: false }])
  render(<App />)
  const confirmSpy = vi.spyOn(window, 'confirm')

  confirmSpy.mockReturnValueOnce(false)
  fireEvent.click(screen.getByLabelText('Open menu'))
  fireEvent.click(screen.getByText('New List'))
  expect(screen.getByText('Rice')).toBeInTheDocument()

  confirmSpy.mockReturnValueOnce(true)
  fireEvent.click(screen.getByText('New List'))
  expect(screen.queryByText('Rice')).not.toBeInTheDocument()
  expect(confirmSpy).toHaveBeenCalledTimes(2)
  confirmSpy.mockRestore()
})

function openProduce(search) {
  fireEvent.click(screen.getByLabelText('Open menu'))
  fireEvent.click(screen.getByText('Produce List'))
  fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: search } })
}

function savedTodos() {
  return JSON.parse(localStorage.getItem(STATE_KEY)).todos
}

test('a typed item counts as selected in the Produce List instead of being added twice', () => {
  saveState([{ id: 'a', name: 'eggs', complete: false }])
  render(<App />)
  openProduce('eggs')
  const tile = screen.getByRole('button', { name: 'Eggs' })
  expect(tile).toHaveClass('selected')
  fireEvent.click(tile)
  expect(savedTodos()).toEqual([])
})

test('a renamed Produce List item frees its tile and is left alone by it', () => {
  saveState([{ id: 'grocery:dairy:butter', name: 'Bleach', complete: false }])
  render(<App />)
  openProduce('butter')
  const tile = screen.getByRole('button', { name: 'Butter' })
  expect(tile).not.toHaveClass('selected')
  fireEvent.click(tile)
  expect(savedTodos().map(todo => todo.name)).toEqual(['Bleach', 'Butter'])
  expect(new Set(savedTodos().map(todo => todo.id)).size).toBe(2)
  fireEvent.click(tile)
  expect(savedTodos().map(todo => todo.name)).toEqual(['Bleach'])
})

test('typing an item that is already listed unticks it instead of adding a second', () => {
  saveState([{ id: 'a', name: 'Milk', complete: true }])
  render(<App />)
  addItem('milk')
  expect(savedTodos()).toEqual([{ id: 'a', name: 'Milk', complete: false }])
  expect(screen.getByLabelText('Add an item')).toHaveValue('')
})
