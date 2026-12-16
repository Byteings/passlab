import { useCallback, useEffect, useRef, useState } from 'react'
import { clearClipboardIfUnchanged, copyText } from '../lib/clipboard'
import type { ClearResult } from '../lib/clipboard'

export const CLEAR_AFTER_SECONDS = 30

export interface ClipboardState {
  copy: (text: string) => Promise<boolean>
  copyFailed: boolean
  secondsLeft: number | null
  clearResult: ClearResult | null
}

/**
 * Copies text and arms a countdown that empties the clipboard again.
 *
 * The secret only lives in a ref, never in state, so a re-render cannot leak it
 * into a devtools snapshot of the component tree.
 */
export function useClipboard(clearAfterSeconds = CLEAR_AFTER_SECONDS): ClipboardState {
  const [copyFailed, setCopyFailed] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [clearResult, setClearResult] = useState<ClearResult | null>(null)

  const expectedRef = useRef<string | null>(null)
  const deadlineRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => stopTimer, [stopTimer])

  const copy = useCallback(
    async (text: string) => {
      setClearResult(null)
      const ok = await copyText(text)
      setCopyFailed(!ok)
      if (!ok) {
        setSecondsLeft(null)
        return false
      }

      expectedRef.current = text
      deadlineRef.current = Date.now() + clearAfterSeconds * 1000
      setSecondsLeft(clearAfterSeconds)

      stopTimer()
      timerRef.current = window.setInterval(() => {
        const deadline = deadlineRef.current
        if (deadline === null) return

        const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        setSecondsLeft(remaining)
        if (remaining > 0) return

        stopTimer()
        setSecondsLeft(null)
        const expected = expectedRef.current
        expectedRef.current = null
        deadlineRef.current = null
        if (expected !== null) {
          void clearClipboardIfUnchanged(expected).then(setClearResult)
        }
      }, 250)

      return true
    },
    [clearAfterSeconds, stopTimer],
  )

  return { copy, copyFailed, secondsLeft, clearResult }
}
