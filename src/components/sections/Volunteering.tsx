import { IconFlag, IconPlus, IconX } from '../ui/Icons'
import type { VolunteeringItem } from '../../types/resume'
import { BulletList } from './BulletList'
import { DateRange } from './DateFields'

interface VolunteeringSectionProps {
  volunteering: VolunteeringItem[]
  onChange: (next: VolunteeringItem[]) => void
}

const empty: VolunteeringItem = { role: '', organization: '', location: '', startDate: '', endDate: '', bullets: [''] }

export function VolunteeringSection({ volunteering, onChange }: VolunteeringSectionProps) {
  const add = () => onChange([...volunteering, { ...empty, bullets: [''] }])
  const remove = (index: number) => onChange(volunteering.filter((_, itemIndex) => itemIndex !== index))
  const update = (index: number, key: keyof Omit<VolunteeringItem, 'bullets'>, value: string) => onChange(volunteering.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))
  const updateBullets = (index: number, bullets: string[]) => onChange(volunteering.map((item, itemIndex) => itemIndex === index ? { ...item, bullets } : item))

  return (
    <section className="panel">
      <div className="section-head">
        <IconFlag size={16} />
        <h2 className="section-title">Volunteering</h2>
        <span className="count-badge">{volunteering.length}</span>
        <button type="button" className="ghost-add" title="Add volunteering" aria-label="Add volunteering" onClick={add}><IconPlus size={14} /></button>
      </div>
      <div className="field-stack">
        {volunteering.length === 0 ? <p className="section-empty">No volunteering added yet.</p> : volunteering.map((item, index) => (
          <div className="card" key={`vol-${index}`}>
            <button type="button" className="card-close" title="Remove volunteering" aria-label={`Remove volunteering ${index + 1}`} onClick={() => remove(index)}><IconX size={12} /></button>
            <div className="field-grid">
              <label>Role <input name={`volunteering-${index}-role`} value={item.role} onChange={(event) => update(index, 'role', event.target.value)} /></label>
              <label>Organization <input name={`volunteering-${index}-organization`} value={item.organization} onChange={(event) => update(index, 'organization', event.target.value)} /></label>
              <DateRange
                name={`volunteering-${index}`}
                start={item.startDate}
                end={item.endDate}
                onStart={(value) => update(index, 'startDate', value)}
                onEnd={(value) => update(index, 'endDate', value)}
              />
              <label>Location <input name={`volunteering-${index}-location`} value={item.location} onChange={(event) => update(index, 'location', event.target.value)} /></label>
            </div>
            <BulletList label={`Volunteering ${index + 1}`} name={`volunteering-${index}`} bullets={item.bullets} max={4} onChange={(bullets) => updateBullets(index, bullets)} />
          </div>
        ))}
      </div>
    </section>
  )
}
