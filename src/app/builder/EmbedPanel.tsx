import { useMemo, useState } from 'react'
import { IconCopy, IconExternalLink } from '../../components/ui/Icons'
import { buildEmbedArtifacts, getEmbedOrigin, type EmbedBuildOptions } from '../../lib/embedSnippets'
import { withUpdatedTimestamp } from '../../lib/utils'
import type { Resume } from '../../types/resume'

type EmbedPreset = 'placement' | 'portfolio' | 'showcase' | 'custom'

function getEmbedPresetConfig(preset: Exclude<EmbedPreset, 'custom'>): EmbedBuildOptions {
  if (preset === 'portfolio') {
    return { iframeHeight: 1200, showDownload: true }
  }
  if (preset === 'showcase') {
    return { iframeHeight: 900, showDownload: false }
  }
  return { iframeHeight: 1100, showDownload: false }
}

interface EmbedPanelProps {
  resume: Resume
  onCopy: (label: string, value: string) => void
}

/** The link and the code snippets for putting this CV on another site. */
export function EmbedPanel({ resume, onCopy }: EmbedPanelProps) {
  const [embedPreset, setEmbedPreset] = useState<EmbedPreset>('placement')
  const [embedIframeHeight, setEmbedIframeHeight] = useState(1100)
  const [embedShowDownload, setEmbedShowDownload] = useState(false)
  const [embedPreviewOpen, setEmbedPreviewOpen] = useState(false)

  const artifacts = useMemo(() => {
    try {
      return buildEmbedArtifacts(getEmbedOrigin(), withUpdatedTimestamp(resume), {
        iframeHeight: embedIframeHeight,
        showDownload: embedShowDownload,
      })
    } catch {
      return null
    }
  }, [resume, embedIframeHeight, embedShowDownload])

  const onEmbedPresetChange = (preset: EmbedPreset) => {
    setEmbedPreset(preset)
    if (preset === 'custom') return
    const config = getEmbedPresetConfig(preset)
    setEmbedIframeHeight(config.iframeHeight)
    setEmbedShowDownload(config.showDownload)
  }

  const onEmbedHeightChange = (value: number) => {
    setEmbedPreset('custom')
    setEmbedIframeHeight(Math.max(600, Math.min(2400, value)))
  }

  const onEmbedDownloadChange = (checked: boolean) => {
    setEmbedPreset('custom')
    setEmbedShowDownload(checked)
  }

  if (!artifacts) {
    return (
      <div className="embed-strip" role="alert">
        <p className="embed-tip embed-tip-lead">This CV is too long to fit in a link. Shorten it, or share the exported PDF instead.</p>
      </div>
    )
  }

  const snippets = [
    {
      key: 'iframe',
      label: 'HTML',
      title: 'Website / portal',
      description: 'Paste into any page, CMS block, or portal rich-text field that allows HTML.',
      value: artifacts.iframeSnippet,
    },
    {
      key: 'react',
      label: 'React',
      title: 'React app',
      description: 'Drop-in JSX component for React projects.',
      value: artifacts.reactSnippet,
    },
    {
      key: 'sdk',
      label: 'SDK',
      title: 'Advanced (auto-height + events)',
      description: 'Script integration with resize and event callbacks.',
      value: artifacts.sdkSnippet,
    },
    {
      key: 'pack',
      label: 'All',
      title: 'Everything in one copy',
      description: 'Link plus all snippets — handy to save or share with a developer.',
      value: artifacts.integrationPack,
    },
  ]

  return (
    <div className="embed-strip">
      <p className="embed-tip embed-tip-lead">
        Your resume is ready to embed. Pick where you're adding it and copy the matching snippet.
      </p>
      <div className="embed-config-row">
        <label className="embed-config-item embed-config-pill">
          <span className="embed-label">Where?</span>
          <select
            className="embed-preset-select"
            value={embedPreset}
            onChange={(event) => onEmbedPresetChange(event.target.value as EmbedPreset)}
          >
            <option value="placement">Job portal / ATS</option>
            <option value="portfolio">Personal site / portfolio</option>
            <option value="showcase">Compact widget</option>
          </select>
        </label>
        <label className="embed-config-item embed-config-pill">
          <span className="embed-label">Height</span>
          <input
            className="embed-height-input"
            type="number"
            min={600}
            max={2400}
            step={50}
            value={embedIframeHeight}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10)
              if (Number.isNaN(parsed)) return
              onEmbedHeightChange(parsed)
            }}
          />
        </label>
        <label className="embed-config-item embed-config-pill embed-toggle-item">
          <span className="embed-label">Download button</span>
          <input
            type="checkbox"
            checked={embedShowDownload}
            onChange={(event) => onEmbedDownloadChange(event.target.checked)}
          />
          <span className="embed-toggle-text">{embedShowDownload ? 'Shown' : 'Hidden'}</span>
        </label>
      </div>
      <div className="embed-link-card">
        <div className="embed-link-card-head">
          <span className="embed-label">Shareable link</span>
          <div className="embed-link-actions">
            <a href={artifacts.portableUrl} target="_blank" rel="noreferrer" className="embed-icon-btn" aria-label="Open embed URL" title="Open in new tab">
              <IconExternalLink size={11} />
            </a>
            <button type="button" className="embed-icon-btn" onClick={() => onCopy('Embed URL', artifacts.portableUrl)} aria-label="Copy embed URL" title="Copy link">
              <IconCopy size={11} />
            </button>
          </div>
        </div>
        <span className="embed-url" title={artifacts.portableUrl}>{artifacts.portableUrl}</span>
      </div>
      <div className="embed-snippet-grid">
        {snippets.map((card) => (
          <div className="embed-snippet-card" key={card.key}>
            <div className="embed-snippet-head">
              <div className="embed-snippet-title-group">
                <span className="embed-snippet-tag">{card.label}</span>
                <div>
                  <p className="embed-snippet-title">{card.title}</p>
                  <p className="embed-snippet-description">{card.description}</p>
                </div>
              </div>
              <button type="button" className="embed-icon-btn" onClick={() => onCopy(card.title, card.value)} aria-label={`Copy ${card.label} snippet`} title="Copy code">
                <IconCopy size={11} />
              </button>
            </div>
            <pre className="embed-snippet-code" title={card.value}>{card.value}</pre>
          </div>
        ))}
      </div>
      <details
        className="embed-preview-details"
        onToggle={(event) => setEmbedPreviewOpen(event.currentTarget.open)}
      >
        <summary>Preview how it looks embedded</summary>
        {embedPreviewOpen ? (
          <iframe
            src={artifacts.portableUrl}
            title="Embed preview"
            className="embed-preview-frame"
            style={{ height: Math.min(embedIframeHeight, 640) }}
            loading="lazy"
          />
        ) : null}
      </details>
    </div>
  )
}
