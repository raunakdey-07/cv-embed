import { useLayoutEffect, useRef, type ComponentProps } from 'react'

const GROWS_BY_ITSELF = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

/** A text box that is always as tall as its text, so nothing hides below the edge. */
export function AutoTextarea({ value, ...props }: ComponentProps<'textarea'> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const box = ref.current
    if (GROWS_BY_ITSELF || !box) return
    const fit = () => {
      box.style.height = 'auto'
      // scrollHeight leaves out the border, which border-box sizing counts.
      box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`
    }
    fit()
    // The same text needs more lines when the window gets narrower.
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value])

  return <textarea {...props} ref={ref} value={value} className="auto-textarea" />
}
