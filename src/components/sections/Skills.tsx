import { useState, type KeyboardEvent } from 'react'
import { parseCommaList } from '../../lib/utils'
import { IconPlus, IconX, IconZap } from '../ui/Icons'
import type { Skills } from '../../types/resume'

interface SkillsSectionProps {
  skills: Skills
  onChange: (next: Skills) => void
}

function SkillCategoryEditor({ title, placeholder, values, onChange }: { title: string; placeholder: string; values: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const known = new Set(values.map((value) => value.toLowerCase()))
    const added: string[] = []
    for (const skill of parseCommaList(draft)) {
      if (known.has(skill.toLowerCase())) continue
      known.add(skill.toLowerCase())
      added.push(skill)
    }
    if (added.length > 0) onChange([...values, ...added])
    setDraft('')
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    add()
  }

  return (
    <div className="card skill-category">
      <h3 className="skill-cat-title">{title}</h3>
      <div className="skill-input-row">
        <input aria-label={`Add ${title.toLowerCase()}`} name={`skill-${title.toLowerCase()}`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} onBlur={add} placeholder={placeholder} />
        <button type="button" className="ghost-add" title={`Add ${title.toLowerCase()}`} aria-label={`Add ${title.toLowerCase()}`} onClick={add}><IconPlus size={12} /></button>
      </div>
      {values.length > 0 ? (
        <div className="chip-list">
          {values.map((s, i) => (
            <span className="chip" key={`${title}-${i}`}>
              {s}
              <button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(values.filter((_, j) => j !== i))}><IconX size={10} /></button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function SkillsSection({ skills, onChange }: SkillsSectionProps) {
  const total = skills.languages.length + skills.frameworks.length + skills.tools.length + skills.other.length

  return (
    <section className="panel">
      <div className="section-head">
        <IconZap size={16} />
        <h2 className="section-title">Skills</h2>
        <span className="count-badge">{total}</span>
      </div>
      <div className="field-stack">
        <SkillCategoryEditor title="Languages" placeholder="Python, SQL, Go" values={skills.languages} onChange={(languages) => onChange({ ...skills, languages })} />
        <SkillCategoryEditor title="Frameworks" placeholder="React, PyTorch" values={skills.frameworks} onChange={(frameworks) => onChange({ ...skills, frameworks })} />
        <SkillCategoryEditor title="Tools" placeholder="Docker, Git" values={skills.tools} onChange={(tools) => onChange({ ...skills, tools })} />
        <SkillCategoryEditor title="Other" placeholder="Forecasting, public speaking" values={skills.other} onChange={(other) => onChange({ ...skills, other })} />
      </div>
    </section>
  )
}
