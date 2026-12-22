import { useState } from 'react'
import { IconCode, IconPlus, IconX } from '../ui/Icons'
import { parseCommaList } from '../../lib/utils'
import type { ProjectItem } from '../../types/resume'
import { BulletList } from './BulletList'
import { DateRange } from './DateFields'

interface ProjectsSectionProps {
  projects: ProjectItem[]
  onChange: (next: ProjectItem[]) => void
}

const empty: ProjectItem = { title: '', projectLink: '', repoLink: '', techStack: [], startDate: '', endDate: '', bullets: [''] }

/**
 * The field holds a raw string while the user is typing and commits the parsed
 * list to the resume. Driving the input from the parsed array instead would
 * rewrite the value on every keystroke, which swallows the comma and the space
 * that follow it: "Go, Postgres" collapses to "GoPostgres".
 */
function TechStackInput({ value, onCommit, name, placeholder }: { value: string[]; onCommit: (next: string[]) => void; name: string; placeholder: string }) {
  const [draft, setDraft] = useState(() => value.join(', '))
  const [committed, setCommitted] = useState(() => value.join(', '))

  // Adopt a list that changed elsewhere (import, reset) without disturbing what
  // the user is currently typing.
  const incoming = value.join(', ')
  if (incoming !== committed) {
    setCommitted(incoming)
    if (draft === committed) setDraft(incoming)
  }

  const edit = (raw: string) => {
    const next = parseCommaList(raw)
    setDraft(raw)
    setCommitted(next.join(', '))
    onCommit(next)
  }

  return (
    <input
      name={name}
      value={draft}
      onChange={(event) => edit(event.target.value)}
      onBlur={() => setDraft(committed)}
      placeholder={placeholder}
    />
  )
}

export function ProjectsSection({ projects, onChange }: ProjectsSectionProps) {
  const add = () => onChange([...projects, { ...empty, bullets: [''] }])
  const remove = (index: number) => onChange(projects.filter((_, itemIndex) => itemIndex !== index))
  const update = (index: number, key: keyof Omit<ProjectItem, 'bullets' | 'techStack'>, value: string) => onChange(projects.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))
  const updateTech = (index: number, techStack: string[]) => {
    onChange(projects.map((item, itemIndex) => itemIndex === index ? { ...item, techStack } : item))
  }

  const updateBullets = (index: number, bullets: string[]) => onChange(projects.map((item, itemIndex) => itemIndex === index ? { ...item, bullets } : item))

  return (
    <section className="panel">
      <div className="section-head">
        <IconCode size={16} />
        <h2 className="section-title">Projects</h2>
        <span className="count-badge">{projects.length}</span>
        <button type="button" className="ghost-add" title="Add project" aria-label="Add project" onClick={add}><IconPlus size={14} /></button>
      </div>
      <div className="field-stack">
        {projects.length === 0 ? <p className="section-empty">No projects added yet.</p> : projects.map((item, index) => (
          <div className="card" key={`proj-${index}`}>
            <button type="button" className="card-close" title="Remove project" aria-label={`Remove project ${index + 1}`} onClick={() => remove(index)}><IconX size={12} /></button>
            <div className="field-grid">
              <label>Title <input name={`project-${index}-title`} value={item.title} onChange={(event) => update(index, 'title', event.target.value)} /></label>
              <label>Tech Stack <TechStackInput name={`project-${index}-tech`} value={item.techStack} onCommit={(techStack) => updateTech(index, techStack)} placeholder="React, Node, ..." /></label>
              <label>Project Link <input name={`project-${index}-link`} type="url" value={item.projectLink} onChange={(event) => update(index, 'projectLink', event.target.value)} placeholder="https://..." /></label>
              <label>Repo Link <input name={`project-${index}-repo`} type="url" value={item.repoLink} onChange={(event) => update(index, 'repoLink', event.target.value)} placeholder="https://github.com/..." /></label>
              <DateRange
                name={`project-${index}`}
                start={item.startDate}
                end={item.endDate}
                onStart={(value) => update(index, 'startDate', value)}
                onEnd={(value) => update(index, 'endDate', value)}
              />
            </div>
            <BulletList label={`Project ${index + 1}`} name={`project-${index}`} bullets={item.bullets} max={3} onChange={(bullets) => updateBullets(index, bullets)} />
          </div>
        ))}
      </div>
    </section>
  )
}
