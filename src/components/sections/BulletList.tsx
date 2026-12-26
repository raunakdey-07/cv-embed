import { AutoTextarea } from '../ui/AutoTextarea'
import { IconPlus, IconX } from '../ui/Icons'

interface BulletListProps {
  /** "Experience 1", used to name each box for screen readers. */
  label: string
  /** "experience-0", used for the `name` of each box. */
  name: string
  bullets: string[]
  max: number
  onChange: (bullets: string[]) => void
}

/** The bullet points of one entry. There is always at least one box to type in. */
export function BulletList({ label, name, bullets, max, onChange }: BulletListProps) {
  const remove = (index: number) => {
    const rest = bullets.filter((_, position) => position !== index)
    onChange(rest.length > 0 ? rest : [''])
  }

  return (
    <div className="bullet-group">
      {bullets.map((bullet, index) => (
        <div className="bullet-row" key={index}>
          <AutoTextarea
            aria-label={`${label} bullet ${index + 1}`}
            name={`${name}-bullet-${index}`}
            rows={2}
            value={bullet}
            onChange={(event) => onChange(bullets.map((text, position) => (position === index ? event.target.value : text)))}
            placeholder={`Bullet ${index + 1}`}
          />
          <button
            type="button"
            className="bullet-dismiss"
            title="Remove bullet"
            aria-label={`Remove ${label.charAt(0).toLowerCase()}${label.slice(1)} bullet ${index + 1}`}
            onClick={() => remove(index)}
          >
            <IconX size={10} />
          </button>
        </div>
      ))}
      {bullets.length < max ? (
        <button type="button" className="add-inline" onClick={() => onChange([...bullets, ''])}>
          <IconPlus size={12} /> Add bullet
        </button>
      ) : null}
    </div>
  )
}
