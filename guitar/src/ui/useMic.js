import { useCallback, useEffect, useRef, useState } from 'react'
import { openMic } from '../audio/mic.js'

const PROBLEMS = { NotAllowedError: 'blocked', SecurityError: 'blocked', NotFoundError: 'missing', Unsupported: 'missing' }

/**
 * Listens while the screen is showing.
 * status: 'starting' | 'on' | 'paused' (app was in the background) | 'blocked' | 'missing' | 'failed'
 */
export function useMic(onFrame) {
  const [status, setStatus] = useState('starting')
  const mic = useRef(null)
  const attempt = useRef(0)
  const handler = useRef(onFrame)
  useEffect(() => {
    handler.current = onFrame
  })

  const stop = useCallback(() => {
    attempt.current++
    mic.current?.stop()
    mic.current = null
  }, [])

  const start = useCallback(async () => {
    stop()
    const mine = attempt.current
    setStatus('starting')
    try {
      const opened = await openMic((frame) => handler.current(frame))
      if (mine !== attempt.current) return opened.stop()
      mic.current = opened
      setStatus('on')
    } catch (error) {
      if (mine === attempt.current) setStatus(PROBLEMS[error.name] ?? 'failed')
    }
  }, [stop])

  useEffect(() => {
    start()
    let screenLock = null
    let gone = false
    // Hands are on the guitar, so don't let the screen switch itself off.
    const stayAwake = async () => {
      try {
        const lock = await navigator.wakeLock?.request('screen')
        if (gone) lock?.release()
        else screenLock = lock
      } catch {
        // Not supported, or battery saver is on.
      }
    }
    stayAwake()
    const onVisibility = () => {
      if (document.hidden && mic.current) {
        stop()
        setStatus('paused')
      } else if (!document.hidden) stayAwake()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', onVisibility)
      screenLock?.release()
      stop()
    }
  }, [start, stop])

  return { status, start, context: () => mic.current?.context }
}
