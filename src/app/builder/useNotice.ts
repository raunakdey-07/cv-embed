import { useCallback, useEffect, useRef, useState } from 'react'

export interface Notice {
  message: string
  tone: 'info' | 'error'
}

export type ShowNotice = (message: string, tone?: Notice['tone']) => void

/** One short message at a time. A new one replaces the last. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  const showNotice: ShowNotice = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setNotice({ message, tone })
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null
      setNotice(null)
    }, tone === 'error' ? 6000 : 2200)
  }, [])

  useEffect(() => () => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
  }, [])

  return { notice, showNotice }
}
