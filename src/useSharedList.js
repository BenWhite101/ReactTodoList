import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applyOps, isValidTodos, toList, LIMITS } from './listOps'

export const SHARED_API = '/api/shared-list'
const PASSCODE_KEY = 'todoApp.sharedPasscode'
const CACHE_KEY = 'todoApp.shared'
const POLL_MS = 5000
const REQUEST_TIMEOUT_MS = 10000

function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch (e) {
    return null
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch (e) {
    // Storage full or blocked: the shared list still works, it just isn't cached
  }
}

function loadCache() {
  try {
    const parsed = JSON.parse(readStorage(CACHE_KEY) || 'null')
    if (parsed && isValidTodos(parsed.todos) && Array.isArray(parsed.pending)) {
      return { list: toList(parsed), pending: parsed.pending, loaded: parsed.loaded === true }
    }
  } catch (e) {
    // fall through
  }
  return { list: toList(null), pending: [], loaded: false }
}

async function callApi(passcode, method, body) {
  // On a weak signal a request can hang for minutes, which would hold up every later sync
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await sendRequest(passcode, method, body, controller.signal)
  } finally {
    clearTimeout(timer)
  }
}

async function sendRequest(passcode, method, body, signal) {
  let res
  try {
    res = await fetch(SHARED_API, {
      method,
      cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-shared-passcode': passcode },
      body: body ? JSON.stringify(body) : undefined,
      signal
    })
  } catch (e) {
    return { ok: false, problem: 'offline' }
  }
  let data = null
  try {
    data = await res.json()
  } catch (e) {
    if (signal.aborted) return { ok: false, problem: 'offline' }
    // Not JSON: the API isn't there (e.g. running without Netlify Functions)
    return { ok: false, problem: 'error' }
  }
  if (res.ok && data && isValidTodos(data.todos)) return { ok: true, list: toList(data) }
  if (res.status === 401) return { ok: false, problem: 'unauthorized' }
  if (res.status === 503) return { ok: false, problem: 'not_configured' }
  if (res.status === 400) return { ok: false, problem: 'rejected' }
  return { ok: false, problem: 'error' }
}

/**
 * The single shared list.
 *
 * Changes show on this phone straight away and are sent to the server in the background.
 * Unsent changes are kept (and cached on the phone) until the server confirms them, so a
 * dropped connection in the shop doesn't lose anything. While `active`, or while there are
 * unsent changes, the list is refreshed every few seconds and whenever the app comes back to
 * the foreground.
 *
 * loaded: whether this phone has ever received the list from the server
 *
 * status: 'idle' | 'loading' | 'ok' | 'offline' | 'unauthorized' | 'not_configured' | 'error'
 */
export default function useSharedList(active) {
  const [passcode, setPasscode] = useState(() => readStorage(PASSCODE_KEY) || '')
  const [initialCache] = useState(loadCache)
  const [serverList, setServerList] = useState(initialCache.list)
  const [pending, setPendingState] = useState(initialCache.pending)
  const [status, setStatus] = useState('idle')
  const [loaded, setLoaded] = useState(initialCache.loaded)

  const passcodeRef = useRef(passcode)
  const pendingRef = useRef(pending)
  const syncingRef = useRef(false)
  const resyncRef = useRef(false)

  function setPending(next) {
    pendingRef.current = next
    setPendingState(next)
  }

  // What's on screen: the last list from the server plus this phone's unsent changes
  const list = useMemo(() => applyOps(serverList, pending), [serverList, pending])

  useEffect(() => {
    writeStorage(CACHE_KEY, JSON.stringify({ ...serverList, pending, loaded }))
  }, [serverList, pending, loaded])

  const sync = useCallback(async () => {
    const code = passcodeRef.current
    if (!code) return
    if (syncingRef.current) {
      resyncRef.current = true
      return
    }
    syncingRef.current = true
    let succeeded = false
    try {
      const batch = pendingRef.current.slice(0, LIMITS.maxOpsPerRequest)
      const result = batch.length
        ? await callApi(code, 'POST', { ops: batch })
        : await callApi(code, 'GET')

      if (code !== passcodeRef.current) return // passcode changed mid-request
      if (result.ok) {
        // Changes made while the request was in flight stay pending and are sent next
        if (batch.length) setPending(pendingRef.current.slice(batch.length))
        setServerList(result.list)
        setLoaded(true)
        setStatus('ok')
        succeeded = true
      } else if (result.problem === 'rejected') {
        // The server will never accept these changes, so drop them instead of retrying forever
        setPending(pendingRef.current.slice(batch.length))
        setStatus('error')
      } else {
        setStatus(result.problem)
      }
    } finally {
      syncingRef.current = false
    }
    if (succeeded && (resyncRef.current || pendingRef.current.length > 0)) {
      resyncRef.current = false
      sync()
    }
  }, [])

  const apply = useCallback(ops => {
    setPending([...pendingRef.current, ...ops])
    sync()
  }, [sync])

  // Check the passcode with the server and, if it works, remember it on this phone
  const join = useCallback(async code => {
    const trimmed = code.trim()
    if (!trimmed) return { ok: false, problem: 'unauthorized' }
    const result = await callApi(trimmed, 'GET')
    if (!result.ok) return result
    writeStorage(PASSCODE_KEY, trimmed)
    passcodeRef.current = trimmed
    setPasscode(trimmed)
    setServerList(result.list)
    setLoaded(true)
    setStatus('ok')
    if (pendingRef.current.length) sync()
    return result
  }, [sync])

  // Unsent changes keep syncing even after switching back to this phone's own list
  const shouldSync = active || pending.length > 0
  useEffect(() => {
    if (!shouldSync || !passcode) return undefined
    if (status === 'idle') setStatus('loading')
    sync()

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }
    const timer = setInterval(refreshIfVisible, POLL_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    window.addEventListener('online', sync)
    window.addEventListener('focus', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
      window.removeEventListener('online', sync)
      window.removeEventListener('focus', sync)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldSync, passcode, sync])

  return {
    todos: list.todos,
    aisles: list.aisles,
    status,
    loaded,
    hasPasscode: Boolean(passcode),
    pendingCount: pending.length,
    apply,
    join
  }
}
