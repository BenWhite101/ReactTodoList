// List changes are described as small operations ("ops") so the same logic runs on the
// phone (for instant feedback) and on the server (for the shared list). Every op is safe
// to apply twice, which lets the app resend changes after a dropped connection.
//
// A list is { todos: [...], aisles: { [normalized item name]: aisleId } }, where `aisles`
// holds the aisle corrections made on that list (see aisles.js).

export const LIMITS = {
  maxItems: 500,
  maxNameLength: 200,
  maxIdLength: 120,
  maxOpsPerRequest: 100,
  maxAisleCorrections: 1000
}

const AISLE_ID = /^[a-z0-9-]{1,40}$/

function isNonEmptyString(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength
}

export function isValidOp(op) {
  if (!op || typeof op !== 'object') return false
  switch (op.type) {
    case 'add':
      return isNonEmptyString(op.id, LIMITS.maxIdLength) && isNonEmptyString(op.name, LIMITS.maxNameLength)
    case 'setComplete':
      return isNonEmptyString(op.id, LIMITS.maxIdLength) && typeof op.complete === 'boolean'
    case 'rename':
      return isNonEmptyString(op.id, LIMITS.maxIdLength) && isNonEmptyString(op.name, LIMITS.maxNameLength)
    case 'remove':
      return isNonEmptyString(op.id, LIMITS.maxIdLength)
    case 'clearDone':
    case 'clearAll':
      // Changes queued by older versions of the app have no ids
      return op.ids === undefined ||
        (Array.isArray(op.ids) && op.ids.every(id => isNonEmptyString(id, LIMITS.maxIdLength)))
    case 'setAisle':
      return isNonEmptyString(op.key, LIMITS.maxNameLength) && (op.aisle === null || AISLE_ID.test(op.aisle))
    default:
      return false
  }
}

export function isValidTodos(value) {
  return Array.isArray(value) && value.every(item => (
    item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.complete === 'boolean'
  ))
}

export function isValidAisles(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) &&
    Object.values(value).every(aisle => typeof aisle === 'string')
}

export function emptyList() {
  return { todos: [], aisles: {} }
}

// Accepts anything stored or received and returns a well-formed list
export function toList(value) {
  return {
    todos: value && isValidTodos(value.todos) ? value.todos : [],
    aisles: value && isValidAisles(value.aisles) ? value.aisles : {}
  }
}

function applyAisleOp(aisles, op) {
  const next = { ...aisles }
  if (op.aisle === null) {
    delete next[op.key]
  } else if (op.key in next || Object.keys(next).length < LIMITS.maxAisleCorrections) {
    next[op.key] = op.aisle
  }
  return next
}

function applyTodoOp(todos, op) {
  switch (op.type) {
    case 'add': {
      if (todos.some(todo => todo.id === op.id) || todos.length >= LIMITS.maxItems) return todos
      const todo = { id: op.id, name: op.name.trim(), complete: false }
      if (op.source) todo.source = String(op.source).slice(0, 20)
      return [...todos, todo]
    }
    case 'setComplete':
      return todos.map(todo => (todo.id === op.id ? { ...todo, complete: op.complete } : todo))
    case 'rename':
      return todos.map(todo => (todo.id === op.id ? { ...todo, name: op.name.trim() } : todo))
    case 'remove':
      return todos.filter(todo => todo.id !== op.id)
    // Clears carry the ids that were on screen, so one that arrives late (e.g. made offline)
    // doesn't remove items the other phone has added or ticked since
    case 'clearDone':
      return todos.filter(todo => !(todo.complete && (!op.ids || op.ids.includes(todo.id))))
    case 'clearAll':
      return op.ids ? todos.filter(todo => !op.ids.includes(todo.id)) : []
    default:
      return todos
  }
}

function applyOp(list, op) {
  if (op.type === 'setAisle') return { ...list, aisles: applyAisleOp(list.aisles, op) }
  return { ...list, todos: applyTodoOp(list.todos, op) }
}

export function applyOps(list, ops) {
  return ops.reduce((current, op) => (isValidOp(op) ? applyOp(current, op) : current), list)
}
