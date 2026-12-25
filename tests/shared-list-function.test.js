// @vitest-environment node
import { vi, beforeEach, test, expect } from 'vitest'

// In-memory stand-in for Netlify Blobs with the same conditional-write behaviour
const blobs = vi.hoisted(() => {
  const entries = new Map()
  let counter = 0
  const hooks = { beforeSet: null }
  const store = {
    async getWithMetadata(key) {
      const entry = entries.get(key)
      return entry ? { data: JSON.parse(entry.body), etag: entry.etag, metadata: {} } : null
    },
    async setJSON(key, value, options = {}) {
      if (hooks.beforeSet) await hooks.beforeSet(key)
      const current = entries.get(key)
      if (options.onlyIfNew && current) return { modified: false }
      if (options.onlyIfMatch && (!current || current.etag !== options.onlyIfMatch)) return { modified: false }
      const etag = `"${++counter}"`
      entries.set(key, { body: JSON.stringify(value), etag })
      return { modified: true, etag }
    }
  }
  return { entries, store, hooks, getStore: vi.fn(() => store) }
})
vi.mock('@netlify/blobs', () => ({ getStore: blobs.getStore }))

const { default: handler } = await import('../netlify/functions/shared-list.mjs')

const production = { deploy: { context: 'production' } }
const preview = { deploy: { context: 'deploy-preview' } }

function request(method, { passcode = 'carrots', body } = {}) {
  const headers = { 'content-type': 'application/json' }
  if (passcode) headers['x-shared-passcode'] = passcode
  return new Request('https://example.test/api/shared-list', {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  })
}

async function call(method, options, context = production) {
  const res = await handler(request(method, options), context)
  return { status: res.status, body: await res.json() }
}

beforeEach(() => {
  blobs.entries.clear()
  blobs.hooks.beforeSet = null
  process.env.SHARED_LIST_PASSCODE = 'carrots'
})

test('says when the passcode has not been set up', async () => {
  delete process.env.SHARED_LIST_PASSCODE
  expect((await call('GET')).status).toBe(503)
})

test('rejects a missing or wrong passcode', async () => {
  expect((await call('GET', { passcode: '' })).status).toBe(401)
  expect((await call('GET', { passcode: 'potatoes' })).status).toBe(401)
})

test('starts empty, then saves and returns changes', async () => {
  expect(await call('GET')).toEqual({ status: 200, body: { todos: [], aisles: {} } })

  const added = await call('POST', { body: { ops: [
    { type: 'add', id: 'a', name: 'Milk' },
    { type: 'add', id: 'b', name: 'Bread' },
    { type: 'setComplete', id: 'a', complete: true }
  ] } })
  expect(added.body.todos).toEqual([
    { id: 'a', name: 'Milk', complete: true },
    { id: 'b', name: 'Bread', complete: false }
  ])
  expect((await call('GET')).body.todos).toHaveLength(2)
})

test('keeps both phones\' changes when they save at the same moment', async () => {
  await call('POST', { body: { ops: [{ type: 'add', id: 'a', name: 'Milk' }] } })

  // The other phone saves just before this request writes
  let interrupted = false
  blobs.hooks.beforeSet = async key => {
    if (interrupted) return
    interrupted = true
    const current = JSON.parse(blobs.entries.get(key).body)
    const etag = '"other-phone"'
    blobs.entries.set(key, {
      body: JSON.stringify({ todos: [...current.todos, { id: 'b', name: 'Eggs', complete: false }] }),
      etag
    })
  }

  const res = await call('POST', { body: { ops: [{ type: 'setComplete', id: 'a', complete: true }] } })
  expect(res.status).toBe(200)
  expect(res.body.todos).toEqual([
    { id: 'a', name: 'Milk', complete: true },
    { id: 'b', name: 'Eggs', complete: false }
  ])
})

test('resending the same change does not duplicate items', async () => {
  const ops = [{ type: 'add', id: 'a', name: 'Milk' }]
  await call('POST', { body: { ops } })
  const again = await call('POST', { body: { ops } })
  expect(again.body.todos).toHaveLength(1)
})

test('previews use a separate list from the live site', async () => {
  await call('POST', { body: { ops: [{ type: 'add', id: 'a', name: 'Test item' }] } }, preview)
  expect((await call('GET', {}, production)).body.todos).toEqual([])
  expect((await call('GET', {}, preview)).body.todos).toHaveLength(1)
})

test('rejects malformed changes', async () => {
  expect((await call('POST', { body: { ops: [{ type: 'add', id: 'a' }] } })).status).toBe(400)
  expect((await call('POST', { body: { ops: [{ type: 'explode' }] } })).status).toBe(400)
  expect((await call('POST', { body: { nope: true } })).status).toBe(400)
  expect((await call('PUT', { body: { ops: [] } })).status).toBe(405)
})

test('stores aisle corrections with the shared list', async () => {
  const res = await call('POST', { body: { ops: [{ type: 'setAisle', key: 'kitchen roll', aisle: 'cleaning' }] } })
  expect(res.body.aisles).toEqual({ 'kitchen roll': 'cleaning' })
  expect((await call('GET')).body.aisles).toEqual({ 'kitchen roll': 'cleaning' })

  await call('POST', { body: { ops: [{ type: 'setAisle', key: 'kitchen roll', aisle: null }] } })
  expect((await call('GET')).body.aisles).toEqual({})
  expect((await call('POST', { body: { ops: [{ type: 'setAisle', key: 'x', aisle: 'Not An Aisle!' }] } })).status).toBe(400)
})

test('reads lists saved before aisle corrections existed', async () => {
  blobs.entries.set('list', { body: JSON.stringify({ todos: [{ id: 'a', name: 'Milk', complete: false }] }), etag: '"old"' })
  expect((await call('GET')).body).toEqual({ todos: [{ id: 'a', name: 'Milk', complete: false }], aisles: {} })
})

test('clears only remove the items that were on screen', async () => {
  await call('POST', { body: { ops: [
    { type: 'add', id: 'a', name: 'Milk' },
    { type: 'add', id: 'b', name: 'Bread' },
    { type: 'setComplete', id: 'a', complete: true },
    { type: 'setComplete', id: 'b', complete: true }
  ] } })
  const names = res => res.body.todos.map(todo => todo.name)
  expect(names(await call('POST', { body: { ops: [{ type: 'clearDone', ids: ['a'] }] } }))).toEqual(['Bread'])
  expect(names(await call('POST', { body: { ops: [{ type: 'clearAll', ids: ['a'] }] } }))).toEqual(['Bread'])
  expect((await call('POST', { body: { ops: [{ type: 'clearAll', ids: 'b' }] } })).status).toBe(400)
  // Sent by a phone still running an older version
  expect(names(await call('POST', { body: { ops: [{ type: 'clearAll' }] } }))).toEqual([])
})
