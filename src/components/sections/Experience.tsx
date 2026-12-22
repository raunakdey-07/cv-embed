import { IconBriefcase, IconPlus, IconX } from '../ui/Icons'
import type { ExperienceItem } from '../../types/resume'
import { BulletList } from './BulletList'
import { DateRange } from './DateFields'

interface ExperienceSectionProps {
  experience: ExperienceItem[]
  onChange: (next: ExperienceItem[]) => void
}

const empty: ExperienceItem = { company: '', role: '', location: '', startDate: '', endDate: '', bullets: [''] }

export function ExperienceSection({ experience, onChange }: ExperienceSectionProps) {
  const add = () => onChange([...experience, { ...empty, bullets: [''] }])
  const remove = (index: number) => onChange(experience.filter((_, itemIndex) => itemIndex !== index))
  const update = (index: number, key: keyof Omit<ExperienceItem, 'bullets'>, value: string) => onChange(experience.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))

  const updateBullets = (index: number, bullets: string[]) => onChange(experience.map((item, itemIndex) => itemIndex === index ? { ...item, bullets } : item))

  return (
    <section className="panel">
      <div className="section-head">
        <IconBriefcase size={16} />
        <h2 className="section-title">Experience</h2>
        <span className="count-badge">{experience.length}</span>
        <button type="button" className="ghost-add" title="Add experience" aria-label="Add experience" onClick={add}><IconPlus size={14} /></button>
      </div>
      <div className="field-stack">
        {experience.length === 0 ? <p className="section-empty">No experience added yet.</p> : experience.map((item, index) => (
          <div className="card" key={`exp-${index}`}>
            <button type="button" className="card-close" title="Remove experience" aria-label={`Remove experience ${index + 1}`} onClick={() => remove(index)}><IconX size={12} /></button>
            <div className="field-grid">
              <label>Company <input name={`experience-${index}-company`} value={item.company} onChange={(event) => update(index, 'company', event.target.value)} /></label>
              <label>Role <input name={`experience-${index}-role`} value={item.role} onChange={(event) => update(index, 'role', event.target.value)} /></label>
              <DateRange
                name={`experience-${index}`}
                start={item.startDate}
                end={item.endDate}
                onStart={(value) => update(index, 'startDate', value)}
                onEnd={(value) => update(index, 'endDate', value)}
              />
              <label>Location <input name={`experience-${index}-location`} value={item.location} onChange={(event) => update(index, 'location', event.target.value)} /></label>
            </div>
            <BulletList label={`Experience ${index + 1}`} name={`experience-${index}`} bullets={item.bullets} max={4} onChange={(bullets) => updateBullets(index, bullets)} />
          </div>
        ))}
      </div>
    </section>
  )
}
