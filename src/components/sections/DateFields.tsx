import { describeDateProblem, describeRangeProblem } from '../../lib/dates'

interface DateFieldProps {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  problem: string | null
  hint?: string
}

function DateField({ label, name, value, onChange, problem, hint }: DateFieldProps) {
  const note = problem ?? hint
  return (
    <div className="field">
      <label>
        {label}
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Jun 2024"
          aria-describedby={note ? `${name}-note` : undefined}
        />
      </label>
      {note ? <p id={`${name}-note`} className={problem ? 'field-problem' : 'field-hint'}>{note}</p> : null}
    </div>
  )
}

interface DateRangeProps {
  name: string
  start: string
  end: string
  onStart: (value: string) => void
  onEnd: (value: string) => void
}

/** Start and end of an entry. Says what an empty end means before it is printed. */
export function DateRange({ name, start, end, onStart, onEnd }: DateRangeProps) {
  const problem = describeRangeProblem(start, end)
  return (
    <>
      <DateField label="Start" name={`${name}-start`} value={start} onChange={onStart} problem={problem.start} />
      <DateField
        label="End"
        name={`${name}-end`}
        value={end}
        onChange={onEnd}
        problem={problem.end}
        hint={end.trim() === '' ? 'Empty means Present' : undefined}
      />
    </>
  )
}

export function SingleDate({ name, value, onChange }: { name: string; value: string; onChange: (value: string) => void }) {
  return <DateField label="Date" name={name} value={value} onChange={onChange} problem={describeDateProblem(value)} />
}
