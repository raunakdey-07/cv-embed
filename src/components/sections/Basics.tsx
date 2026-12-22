import { useState } from 'react'
import { IconPlus, IconUser, IconX } from '../ui/Icons'
import type { ResumeBasics } from '../../types/resume'
import type { DocumentOptions } from '../../types/resume'

interface BasicsSectionProps {
  basics: ResumeBasics
  linkDisplay: DocumentOptions['linkDisplay']
  onLinkDisplayChange: (next: DocumentOptions['linkDisplay']) => void
  onChange: (next: ResumeBasics) => void
}

const KNOWN_LABELS = ['LinkedIn', 'GitHub', 'Portfolio', 'LeetCode', 'HackerRank', 'X']

export function BasicsSection({ basics, linkDisplay, onLinkDisplayChange, onChange }: BasicsSectionProps) {
  // Which rows are typing their own label. It cannot be worked out from the text:
  // "X-ray lab" passes through "X", which is also a choice in the menu.
  const [customRows, setCustomRows] = useState<boolean[]>([])
  const setCustom = (index: number, custom: boolean) => {
    setCustomRows((rows) => basics.links.map((_, row) => (row === index ? custom : rows[row] ?? false)))
  }

  const updateLink = (index: number, key: 'label' | 'url', value: string) => {
    const links = basics.links.map((link, linkIndex) =>
      linkIndex === index ? { ...link, [key]: value } : link,
    )
    onChange({ ...basics, links })
  }

  const addLink = () => {
    onChange({ ...basics, links: [...basics.links, { label: 'LinkedIn', url: '' }] })
  }

  // Removing the last link keeps one empty row so the add control has
  // somewhere to live. That row is not a link, so it must not be counted.
  const linkCount = basics.links.filter((link) => link.url.trim().length > 0).length

  const removeLink = (index: number) => {
    const next = basics.links.filter((_, linkIndex) => linkIndex !== index)
    setCustomRows((rows) => rows.filter((_, row) => row !== index))
    onChange({ ...basics, links: next.length > 0 ? next : [{ label: 'LinkedIn', url: '' }] })
  }

  return (
    <section className="panel">
      <div className="section-head">
        <IconUser size={16} />
        <h2 className="section-title">Basics</h2>
      </div>
      <div className="field-grid">
        <label>
          Name
          <input name="name" autoComplete="name" value={basics.name} onChange={(e) => onChange({ ...basics, name: e.target.value })} placeholder="Full name" />
        </label>
        <label>
          Headline
          <input name="headline" autoComplete="organization-title" value={basics.headline} onChange={(e) => onChange({ ...basics, headline: e.target.value })} placeholder="e.g. Software Engineer | Backend Systems" />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" value={basics.email} onChange={(e) => onChange({ ...basics, email: e.target.value })} placeholder="name@email.com" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" autoComplete="tel" inputMode="tel" value={basics.phone} onChange={(e) => onChange({ ...basics, phone: e.target.value })} placeholder="+91..." />
        </label>
        <label>
          Location
          <input name="location" autoComplete="address-level2" value={basics.location} onChange={(e) => onChange({ ...basics, location: e.target.value })} placeholder="City, State" />
        </label>
      </div>

      <div className="section-head sub">
        <h3 className="section-title">Links</h3>
        <span className="count-badge">{linkCount}</span>
        <label className="inline-select-wrap">
          <span className="inline-select-label">Display</span>
          <select
            className="inline-select"
            value={linkDisplay}
            onChange={(e) => onLinkDisplayChange(e.target.value as DocumentOptions['linkDisplay'])}
          >
            <option value="label">Short</option>
            <option value="url">Full URL</option>
          </select>
        </label>
        <button type="button" className="ghost-add" title="Add link" aria-label="Add link" onClick={addLink}><IconPlus size={14} /></button>
      </div>
      <div className="field-stack">
        {basics.links.map((link, index) => {
          const isCustom = customRows[index] || !KNOWN_LABELS.includes(link.label)
          return (
            <div className="card" key={`link-${index}`}>
              <button type="button" className="card-close" title="Remove link" aria-label={`Remove link ${index + 1}`} onClick={() => removeLink(index)}><IconX size={12} /></button>
              <div className="field-grid">
                <label>
                  Label
                  <select
                    name={`link-${index}-label`}
                    aria-label={`Link ${index + 1} label`}
                    value={isCustom ? 'Other' : link.label}
                    onChange={(e) => {
                      const custom = e.target.value === 'Other'
                      setCustom(index, custom)
                      updateLink(index, 'label', custom ? '' : e.target.value)
                    }}
                  >
                    {[...KNOWN_LABELS, 'Other'].map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label>
                  URL
                  <input name={`link-${index}-url`} aria-label={`Link ${index + 1} URL`} type="url" value={link.url} onChange={(e) => updateLink(index, 'url', e.target.value)} placeholder="https://..." />
                </label>
              </div>
              {isCustom ? (
                <div className="field">
                  <label>
                    Custom label
                    <input
                      name={`link-${index}-custom-label`}
                      value={link.label}
                      onChange={(e) => {
                        setCustom(index, true)
                        updateLink(index, 'label', e.target.value)
                      }}
                      placeholder="e.g. Research page"
                      aria-describedby={`link-${index}-custom-note`}
                    />
                  </label>
                  <p id={`link-${index}-custom-note`} className="field-hint">Empty shows the full address</p>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
