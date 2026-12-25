// Works out which aisle (Produce List group) a list item belongs to.
//
// 1. A correction you've made ("Kitchen roll" → Cleaning) always wins.
// 2. Items named like a Produce List item use its group.
// 3. Typed items are matched against Produce List names and each group's keywords:
//    - the longest known name at the end of what you typed ("semi skimmed MILK" → Dairy),
//    - unless a "strong" word comes before it ("TINNED tomatoes" → Canned Food; words in a
//      known name from another aisle don't count, like the "dog" in "hot dog rolls"),
//    - otherwise any known word, last word first ("chicken drumsticks" → Protein).
// 4. Anything else goes in "Other".
import groceryData from './groceryItems.json'

const GROUPS = groceryData.groups || []

export const OTHER_AISLE_ID = 'other'
export const AISLES = [
  ...GROUPS.map(group => ({ id: group.id, name: group.name })),
  { id: OTHER_AISLE_ID, name: 'Other' }
]
const AISLE_IDS = new Set(AISLES.map(aisle => aisle.id))

export function isAisleId(value) {
  return AISLE_IDS.has(value)
}

const IGNORED_WORDS = new Set([
  'a', 'an', 'and', 'of', 'the', 'with', 'for', 'some', 'x',
  'pack', 'large', 'small', 'big', 'medium', 'fresh', 'organic'
])
const QUANTITY = /^(\d+([.,]\d+)?(x|kg|g|ml|l|pk|pack)?|x\d+)$/

function singular(word) {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (word.length > 4 && word.endsWith('oes')) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

// "2x Tinned Tomatoes!" → "tinned tomato". Used for matching and as the key for corrections.
export function normalizeName(name) {
  const words = String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(word => word && !QUANTITY.test(word) && !IGNORED_WORDS.has(word))
    .map(singular)
  return words.join(' ') || String(name).trim().toLowerCase()
}

// Lookup tables built once from groceryItems.json
const phraseIndex = new Map() // "chopped tomato" → "canned-food"
const wordIndex = new Map() // "tomato" → { aisle, score }
const strongIndex = new Map() // "tinned" → "canned-food"
const itemAisle = new Map() // Produce List name, e.g. "mince beef" → group id

GROUPS.forEach(group => {
  const names = [...group.items.map(item => item.name), ...(group.keywords || [])]
  group.items.forEach(item => itemAisle.set(normalizeName(item.name), group.id))
  names.forEach(name => {
    const phrase = normalizeName(name)
    if (!phraseIndex.has(phrase)) phraseIndex.set(phrase, group.id)
    const words = phrase.split(' ')
    words.forEach((word, index) => {
      // A one-word name is the best evidence, the last word of a name next, any other word least
      const score = words.length === 1 ? 3 : index === words.length - 1 ? 2 : 1
      const current = wordIndex.get(word)
      if (!current || score > current.score) wordIndex.set(word, { aisle: group.id, score })
    })
  })
  ;(group.strong || []).forEach(word => {
    const key = normalizeName(word)
    if (!strongIndex.has(key)) strongIndex.set(key, group.id)
  })
})

function strongAisle(words) {
  for (let index = 0; index < words.length; index++) {
    const aisle = strongIndex.get(words[index])
    if (!aisle) continue
    const isPartOfOtherName = [index - 1, index].some(start => {
      const known = start >= 0 && phraseIndex.get(words.slice(start, start + 2).join(' '))
      return known && known !== aisle
    })
    if (!isPartOfOtherName) return aisle
  }
  return null
}

export function matchAisle(name) {
  const words = normalizeName(name).split(' ')

  for (let start = 0; start < words.length; start++) {
    const phrase = words.slice(start).join(' ')
    if (phraseIndex.has(phrase)) {
      return strongAisle(words.slice(0, start)) || phraseIndex.get(phrase)
    }
  }

  const strong = strongAisle(words)
  if (strong) return strong

  for (let index = words.length - 1; index >= 0; index--) {
    const hit = wordIndex.get(words[index])
    if (hit) return hit.aisle
  }
  return OTHER_AISLE_ID
}

// corrections: { [normalizeName(name)]: aisleId }
export function aisleForTodo(todo, corrections = {}) {
  const name = normalizeName(todo.name)
  const corrected = corrections[name]
  if (isAisleId(corrected)) return corrected
  return itemAisle.get(name) || matchAisle(todo.name)
}

// Splits a list into aisle sections (in Produce List order, "Other" last) plus ticked items
export function groupByAisle(todos, corrections = {}) {
  const byAisle = new Map(AISLES.map(aisle => [aisle.id, []]))
  const done = []
  todos.forEach(todo => {
    if (todo.complete) {
      done.push(todo)
    } else {
      byAisle.get(aisleForTodo(todo, corrections)).push(todo)
    }
  })
  const sections = AISLES
    .map(aisle => ({ aisle, todos: byAisle.get(aisle.id) }))
    .filter(section => section.todos.length > 0)
  return { sections, done }
}

// Finds a Produce List item on a list by name, so typed items count and renamed ones don't
export function findProduceTodo(todos, item) {
  const name = normalizeName(item.name)
  return todos.find(todo => normalizeName(todo.name) === name)
}
