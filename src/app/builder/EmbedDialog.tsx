import { useEffect, useMemo, useRef, useState } from 'react'
import { IconCopy, IconExternalLink, IconX } from '../../components/ui/Icons'
import { buildEmbedArtifacts, getEmbedOrigin, shortenEmbeddedData } from '../../lib/embedSnippets'
import { withUpdatedTimestamp } from '../../lib/utils'
import type { Resume } from '../../types/resume'

type SnippetId = 'html' | 'react' | 'sdk' | 'all'

const SNIPPETS: Array<{ id: SnippetId; label: string; description: string }> = [
  { id: 'html', label: 'HTML', description: 'For any page or site builder that accepts HTML.' },
  { id: 'react', label: 'React', description: 'A component to paste into a React app.' },
  { id: 'sdk', label: 'SDK', description: 'Sizes itself to the CV and tells your page what the reader does.' },
  { id: 'all', label: 'All', description: 'The link and every snippet, to send to a developer.' },
]

const MIN_HEIGHT = 600
const MAX_HEIGHT = 2400

interface EmbedDialogProps {
  resume: Resume
  onClose: () => void
}

/**
 * The link and the code for showing this CV on another site.
 *
 * A native dialog, so the browser keeps focus inside, closes on Escape, and
 * returns to the same place in the form afterwards.
 */
export function EmbedDialog({ resume, onClose }: EmbedDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [snippet, setSnippet] = useState<SnippetId>('html')
  const [heightText, setHeightText] = useState('1100')
  const [showLink, setShowLink] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [copied, setCopied] = useState<{ what: string; ok: boolean } | null>(null)
  const height = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Number.parseInt(heightText, 10) || 1100))

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // Closing the element, and not only removing it, is what returns focus to the
  // button that opened it. It then fires `close`, which calls `onClose`.
  const close = () => dialogRef.current?.close()

  // Reported in here, not in the page's own messages: while a modal dialog is
  // open the page behind it is out of reach, for screen readers too.
  const copy = async (what: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied({ what, ok: true })
    } catch {
      setCopied({ what, ok: false })
    }
  }

  const artifacts = useMemo(() => {
    try {
      return buildEmbedArtifacts(getEmbedOrigin(), withUpdatedTimestamp(resume), { iframeHeight: height, showDownload: showLink })
    } catch {
      return null
    }
  }, [resume, height, showLink])

  const code = artifacts ? {
    html: artifacts.iframeSnippet,
    react: artifacts.reactSnippet,
    sdk: artifacts.sdkSnippet,
    all: artifacts.integrationPack,
  }[snippet] : ''
  const codeName = snippet === 'all' ? 'everything' : `${SNIPPETS.find((item) => item.id === snippet)?.label} code`
  const current = SNIPPETS.find((item) => item.id === snippet)!

  return (
    <dialog
      ref={dialogRef}
      className="embed-dialog"
      aria-labelledby="embed-title"
      onClose={onClose}
      // A press on the backdrop lands on the dialog element itself.
      onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <div className="embed-dialog-body">
        <div className="embed-dialog-head">
          <h2 id="embed-title">Show this CV on a website</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}><IconX size={16} /></button>
        </div>

        {artifacts ? (
          <>
            <div className="embed-link">
              <span className="embed-url">{shortenEmbeddedData(artifacts.portableUrl)}</span>
              <button type="button" className="secondary-btn" onClick={() => void copy('Link', artifacts.portableUrl)}><IconCopy size={14} /> Copy link</button>
              <a className="secondary-btn" href={artifacts.portableUrl} target="_blank" rel="noreferrer" aria-label="Open embed URL"><IconExternalLink size={14} /> Open</a>
            </div>
            <p className="field-hint">Anyone with this link can read the CV, and it cannot be taken back. A changed CV needs a new link.</p>

            <div className="embed-tabs" role="group" aria-label="Code for">
              {SNIPPETS.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={snippet === id} onClick={() => { setSnippet(id); setCopied(null) }}>{label}</button>
              ))}
            </div>
            <p className="embed-description">{current.description}</p>
            <pre className="embed-snippet-code" data-snippet={snippet} tabIndex={0} aria-label={`${current.label} code, shortened`}>{shortenEmbeddedData(code)}</pre>

            <div className="embed-options">
              <label>
                Height in pixels
                <input
                  name="embed-height"
                  type="number"
                  inputMode="numeric"
                  min={MIN_HEIGHT}
                  max={MAX_HEIGHT}
                  step={50}
                  value={heightText}
                  onChange={(event) => setHeightText(event.target.value)}
                  onBlur={() => setHeightText(String(height))}
                />
              </label>
              <label className="check-row">
                <input name="embed-builder-link" type="checkbox" checked={showLink} onChange={(event) => setShowLink(event.target.checked)} />
                Let readers open it in the builder
              </label>
            </div>

            <button type="button" className="primary-btn" onClick={() => void copy(codeName, code)}><IconCopy size={16} /> Copy {codeName}</button>
            <p role="status" className={copied?.ok === false ? 'field-problem' : 'copy-status'}>
              {copied ? (copied.ok ? `${copied.what} copied.` : 'The browser did not allow copying. Select the text and copy it by hand.') : null}
            </p>

            <details className="embed-preview-details" onToggle={(event) => setPreviewOpen(event.currentTarget.open)}>
              <summary>Preview how it looks embedded</summary>
              {previewOpen ? (
                <iframe src={artifacts.portableUrl} title="Embed preview" className="embed-preview-frame" style={{ height: Math.min(height, 640) }} />
              ) : null}
            </details>
          </>
        ) : (
          <p role="alert">This CV is too long to fit in a link. Shorten it, or share the exported PDF instead.</p>
        )}
      </div>
    </dialog>
  )
}
