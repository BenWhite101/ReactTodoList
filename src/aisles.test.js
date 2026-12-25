import groceryData from './groceryItems.json'
import { matchAisle, normalizeName, aisleForTodo, groupByAisle, findProduceTodo } from './aisles'

test.each([
  ['Milk', 'dairy'],
  ['Chocolate milk', 'dairy'],
  ['Milk chocolate', 'sweets'],
  ['Semi skimmed milk', 'dairy'],
  ['2x Tinned tomatoes', 'canned-food'],
  ['Tomatoes', 'vegetables'],
  ['Chopped tomatoes', 'canned-food'],
  ['Chicken thighs', 'protein'],
  ['Chicken drumsticks', 'protein'],
  ['Hot dogs', 'protein'],
  ['Jumbo hot dogs', 'protein'],
  ['Dog food', 'pets'],
  ['Cat treats', 'pets'],
  ['Kitchen roll', 'cleaning'],
  ['Bin bags', 'cleaning'],
  ['Tea bags', 'drinks'],
  ['Bread rolls', 'bakery'],
  ['Sausage rolls', 'bakery'],
  ['Sweet potatoes', 'vegetables'],
  ['Strawberries', 'fruits'],
  ['Apples', 'fruits'],
  ['Orange juice', 'drinks'],
  ['Tomato sauce', 'jars-and-pots'],
  ['Crème fraîche', 'dairy'],
  ['Yoghurt', 'dairy'],
  ['Toothpaste', 'other'],
  ['Hot dog sausages', 'protein'],
  ['Hot dog rolls', 'bakery'],
  ['Dog biscuits', 'pets'],
  ['Tin foil', 'cleaning'],
  ['Tin of tuna', 'canned-food'],
  ['Orange squash', 'drinks'],
  ['Butternut squash', 'vegetables'],
  ['Tea towels', 'cleaning'],
  ['Black pepper', 'jars-and-pots'],
  ['Red pepper', 'vegetables']
])('"%s" goes in %s', (name, aisle) => {
  expect(matchAisle(name)).toBe(aisle)
})

test('normalizes names so small differences match', () => {
  expect(normalizeName('2x Tinned Tomatoes!')).toBe('tinned tomato')
  expect(normalizeName('Strawberries')).toBe(normalizeName('strawberry'))
})

test('corrections win over matching, and Produce List items use their group', () => {
  const corrections = { [normalizeName('Kitchen roll')]: 'other' }
  expect(aisleForTodo({ id: 'a', name: 'kitchen rolls' }, corrections)).toBe('other')
  // Apples moved from Vegetables to Fruits; items added before the move follow it
  expect(aisleForTodo({ id: 'grocery:vegetables:apples', name: 'Apples' })).toBe('fruits')
})

test('groups unticked items by aisle in Produce List order, with ticked items separate', () => {
  const todos = [
    { id: '1', name: 'Toothpaste', complete: false },
    { id: '2', name: 'Milk', complete: false },
    { id: '3', name: 'Steak', complete: false },
    { id: '4', name: 'Cheese', complete: true },
    { id: '5', name: 'Butter', complete: false }
  ]
  const { sections, done } = groupByAisle(todos)
  expect(sections.map(section => [section.aisle.id, section.todos.map(todo => todo.name)])).toEqual([
    ['protein', ['Steak']],
    ['dairy', ['Milk', 'Butter']],
    ['other', ['Toothpaste']]
  ])
  expect(done.map(todo => todo.name)).toEqual(['Cheese'])
})

test('finds Produce List items added under an older group id', () => {
  const todos = [{ id: 'grocery:vegetables:apples', name: 'Apples', complete: false }]
  expect(findProduceTodo(todos, { id: 'apples', name: 'Apples' })).toBe(todos[0])
  expect(findProduceTodo(todos, { id: 'bananas', name: 'Bananas' })).toBeUndefined()
})

test('a renamed Produce List item is treated as its new name', () => {
  const todo = { id: 'grocery:dairy:milk', name: 'Bleach', complete: false }
  expect(aisleForTodo(todo)).toBe('cleaning')
  expect(findProduceTodo([todo], { id: 'milk', name: 'Milk' })).toBeUndefined()
})

test('every Produce List name is unique, as tiles are matched by name', () => {
  const names = groceryData.groups.flatMap(group => group.items.map(item => normalizeName(item.name)))
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([])
})
