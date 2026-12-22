import { useCallback, useRef } from 'react'
import { IconBraces, IconChevronDown, IconDownload, IconFileText } from '../../components/ui/Icons'
import { useDismiss } from './useDismiss'
import type { useExports } from './useExports'

interface ExportMenuProps {
  exports: ReturnType<typeof useExports>
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Exports a PDF in one press. The arrow holds the other formats. */
export function ExportMenu({ exports, open, onOpenChange }: ExportMenuProps) {
  const { busy } = exports
  const moreRef = useRef<HTMLButtonElement>(null)
  const menuRef = useDismiss<HTMLDivElement>(open, useCallback(() => onOpenChange(false), [onOpenChange]))

  const run = async (action: () => void | Promise<void>) => {
    await action()
    onOpenChange(false)
    // The chosen item is gone with the menu. Without this, focus falls to the
    // top of the page.
    moreRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className="export-menu" ref={menuRef}>
      <button type="button" className="export-main" disabled={busy} onClick={() => void exports.onDownloadPdf()}>
        <IconDownload size={14} />
        <span>{busy ? 'Exporting…' : 'Export PDF'}</span>
      </button>
      <button
        type="button"
        ref={moreRef}
        className="tool-btn export-more"
        title="Export resume"
        aria-label="Export resume"
        aria-expanded={open}
        disabled={busy}
        onClick={() => onOpenChange(!open)}
      >
        <span className="export-more-label">Export</span>
        <IconChevronDown size={12} />
      </button>
      {open ? (
        <div className="export-dropdown">
          <button type="button" disabled={busy} onClick={() => void run(exports.onDownloadPdf)}>
            <IconFileText size={16} /><span>PDF<small>For sending and uploading</small></span>
          </button>
          <button type="button" disabled={busy} onClick={() => void run(exports.onDownloadDocx)}>
            <IconFileText size={16} /><span>DOCX<small>For editing in Word</small></span>
          </button>
          <button type="button" onClick={() => void run(exports.onDownloadJson)}>
            <IconBraces size={16} /><span>JSON<small>A backup you can import again</small></span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
