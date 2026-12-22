import { useCallback, useEffect, useRef, useState } from 'react'

export interface Notice {
  message: string
  tone: 'info' | 'error'
  action?: { label: string; run: () => void }
}

export type ShowNotice = (message: string, tone?: Notice['tone'], action?: Notice['action']) => void

const INFO_MS = 4000

/** One short message at a time. Errors stay until someone has dealt with them. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)
  const timerRef = useRef<number | undefined>(undefined)

  const dismissNotice = useCallback(() => {
    window.clearTimeout(timerRef.current)
    setNotice(null)
  }, [])

  const showNotice: ShowNotice = useCallback((message, tone = 'info', action) => {
    window.clearTimeout(timerRef.current)
    setNotice({ message, tone, action })
    if (tone === 'info') timerRef.current = window.setTimeout(() => setNotice(null), INFO_MS)
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  return { notice, showNotice, dismissNotice }
}
