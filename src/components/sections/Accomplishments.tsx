import { IconPlus, IconTrophy, IconX } from '../ui/Icons'
import type { AccomplishmentItem } from '../../types/resume'
import { BulletList } from './BulletList'
import { DateRange } from './DateFields'

interface AccomplishmentsSectionProps {
  accomplishments: AccomplishmentItem[]
  onChange: (next: AccomplishmentItem[]) => void
}

const empty: AccomplishmentItem = { title: '', organization: '', location: '', startDate: '', endDate: '', bullets: [''] }

export function AccomplishmentsSection({ accomplishments, onChange }: AccomplishmentsSectionProps) {
  const add = () => onChange([...accomplishments, { ...empty, bullets: [''] }])
  const remove = (index: number) => onChange(accomplishments.filter((_, itemIndex) => itemIndex !== index))
  const update = (index: number, key: keyof Omit<AccomplishmentItem, 'bullets'>, value: string) => onChange(accomplishments.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))
  const updateBullets = (index: number, bullets: string[]) => onChange(accomplishments.map((item, itemIndex) => itemIndex === index ? { ...item, bullets } : item))

  return (
    <section className="panel">
      <div className="section-head">
        <IconTrophy size={16} />
        <h2 className="section-title">Accomplishments</h2>
        <span className="count-badge">{accomplishments.length}</span>
        <button type="button" className="ghost-add" title="Add accomplishment" aria-label="Add accomplishment" onClick={add}><IconPlus size={14} /></button>
      </div>
      <div className="field-stack">
        {accomplishments.length === 0 ? <p className="section-empty">No accomplishments added yet.</p> : accomplishments.map((item, index) => (
          <div className="card" key={`acc-${index}`}>
            <button type="button" className="card-close" title="Remove accomplishment" aria-label={`Remove accomplishment ${index + 1}`} onClick={() => remove(index)}><IconX size={12} /></button>
            <div className="field-grid">
              <label>Title <input name={`accomplishment-${index}-title`} value={item.title} onChange={(event) => update(index, 'title', event.target.value)} /></label>
              <label>Organization <input name={`accomplishment-${index}-organization`} value={item.organization} onChange={(event) => update(index, 'organization', event.target.value)} /></label>
              <DateRange
                name={`accomplishment-${index}`}
                start={item.startDate}
                end={item.endDate}
                onStart={(value) => update(index, 'startDate', value)}
                onEnd={(value) => update(index, 'endDate', value)}
              />
              <label>Location <input name={`accomplishment-${index}-location`} value={item.location} onChange={(event) => update(index, 'location', event.target.value)} /></label>
            </div>
            <BulletList label={`Accomplishment ${index + 1}`} name={`accomplishment-${index}`} bullets={item.bullets} max={3} onChange={(bullets) => updateBullets(index, bullets)} />
          </div>
        ))}
      </div>
    </section>
  )
}
