import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * True while the browser takes its picture of the page for printing.
 *
 * The browser does not wait for React between `beforeprint` and the picture, so
 * the update has to be on the page before the handler returns.
 */
export function useIsPrinting(): boolean {
  const [isPrinting, setIsPrinting] = useState(false)

  useEffect(() => {
    const start = () => flushSync(() => setIsPrinting(true))
    const end = () => setIsPrinting(false)
    window.addEventListener('beforeprint', start)
    window.addEventListener('afterprint', end)
    return () => {
      window.removeEventListener('beforeprint', start)
      window.removeEventListener('afterprint', end)
    }
  }, [])

  return isPrinting
}
