// The one shared shopping list, stored in Netlify Blobs.
//
//   GET  /api/shared-list               -> { todos, aisles }
//   POST /api/shared-list  { ops: [] }  -> { todos, aisles }  (applies the changes, returns the new list)
//
// `aisles` holds the aisle corrections made on the shared list, so both phones learn them.
//
// Every request needs the passcode set in the SHARED_LIST_PASSCODE environment variable,
// sent in the "x-shared-passcode" header.

import { getStore } from '@netlify/blobs'
import { createHash, timingSafeEqual } from 'node:crypto'
import { applyOps, isValidOp, toList, LIMITS } from '../../src/listOps.js'

const STORE_NAME = 'shopix-shared-list'
const MAX_WRITE_ATTEMPTS = 5
const MAX_BODY_BYTES = 100 * 1024

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  })
}

function sha256(value) {
  return createHash('sha256').update(value).digest()
}

function passcodeMatches(given, expected) {
  return timingSafeEqual(sha256(given), sha256(expected))
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Previews and branch deploys get their own list, so testing never touches the real one
function listKey(context) {
  return context && context.deploy && context.deploy.context === 'production' ? 'list' : 'preview-list'
}

async function readList(store, key) {
  const entry = await store.getWithMetadata(key, { type: 'json' })
  if (!entry) return { list: toList(null), etag: null }
  return { list: toList(entry.data), etag: entry.etag }
}

export default async function handler(req, context) {
  const expected = process.env.SHARED_LIST_PASSCODE
  if (!expected) return json({ error: 'not_configured' }, 503)

  const given = (req.headers.get('x-shared-passcode') || '').trim()
  if (!given || !passcodeMatches(given, expected.trim())) {
    await wait(400) // slows down guessing
    return json({ error: 'unauthorized' }, 401)
  }

  const store = getStore({ name: STORE_NAME, consistency: 'strong' })
  const key = listKey(context)

  if (req.method === 'GET') {
    const { list } = await readList(store, key)
    return json(list)
  }

  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  if (Number(req.headers.get('content-length') || 0) > MAX_BODY_BYTES) {
    return json({ error: 'too_large' }, 413)
  }
  let body
  try {
    body = await req.json()
  } catch (e) {
    return json({ error: 'invalid_json' }, 400)
  }
  const ops = body && body.ops
  if (!Array.isArray(ops) || ops.length > LIMITS.maxOpsPerRequest || !ops.every(isValidOp)) {
    return json({ error: 'invalid_ops' }, 400)
  }

  // Apply the changes to the latest saved list. If the other phone saved in between,
  // the conditional write fails and we retry on top of their version.
  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt++) {
    const { list, etag } = await readList(store, key)
    const next = applyOps(list, ops)
    if (JSON.stringify(next) === JSON.stringify(list) && etag) return json(list)

    const value = { ...next, updatedAt: new Date().toISOString() }
    const result = etag
      ? await store.setJSON(key, value, { onlyIfMatch: etag })
      : await store.setJSON(key, value, { onlyIfNew: true })
    if (result.modified) return json(next)
  }
  return json({ error: 'conflict' }, 409)
}

export const config = {
  path: '/api/shared-list'
}
