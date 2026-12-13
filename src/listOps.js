// List changes are described as small operations ("ops") so the same logic runs on the
// phone (for instant feedback) and on the server (for the shared list). Every op is safe
// to apply twice, which lets the app resend changes after a dropped connection.

export const LIMITS = {
  maxItems: 500,
  maxNameLength: 200,
  maxIdLength: 120,
  maxOpsPerRequest: 100
}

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
      return true
    default:
      return false
  }
}

export function isValidTodos(value) {
  return Array.isArray(value) && value.every(item => (
    item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.complete === 'boolean'
  ))
}

function applyOp(todos, op) {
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
    case 'clearDone':
      return todos.filter(todo => !todo.complete)
    case 'clearAll':
      return []
    default:
      return todos
  }
}

export function applyOps(todos, ops) {
  return ops.reduce((current, op) => (isValidOp(op) ? applyOp(current, op) : current), todos)
}
