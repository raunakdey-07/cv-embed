const field = (id) => document.getElementById(id)
const settings = field('settings')
const eventLog = field('eventLog')

const sampleResume = {
  basics: {
    name: 'Alex Johnson',
    headline: 'Software Engineer',
    email: 'alex@example.com',
    location: 'Bengaluru, India',
    summary: 'Builds reliable web interfaces and the tools behind them.',
    links: [{ label: 'GitHub', url: 'https://github.com/example' }],
  },
  education: [{ institution: 'Example University', degree: 'B.Tech', field: 'Computer Science', cgpa: '8.7', startDate: '2020', endDate: '2024' }],
  experience: [{
    company: 'Example Labs', role: 'Engineering Intern', location: 'Remote', startDate: '2023-05', endDate: '2023-08',
    bullets: ['Built the dashboards that three teams use every day', 'Cut bug triage time by 25%'],
  }],
  projects: [{ title: 'Ledger Lens', projectLink: 'https://example.com', techStack: ['React', 'TypeScript'], startDate: '2023', endDate: '2024', bullets: ['Reads annual reports and flags unusual ratios'] }],
  skills: { languages: ['TypeScript', 'Python'], frameworks: ['React'], tools: ['Git', 'Vite'] },
}

let embed = null

function setStatus(text) {
  field('statusLine').textContent = text
}

function log(name, detail) {
  const item = document.createElement('li')
  const title = document.createElement('b')
  title.textContent = name
  item.append(title, ` ${detail === undefined ? '' : JSON.stringify(detail)}`)
  eventLog.prepend(item)
  while (eventLog.children.length > 50) eventLog.lastElementChild.remove()
}

function readConfig() {
  return {
    target: '#embed-target',
    resumeData: JSON.parse(field('resumeJson').value),
    height: Number(field('height').value) || 960,
    theme: { fontScale: Number(field('fontScale').value) || 1 },
    options: {
      mode: field('mode').value,
      lockedTemplate: field('lockedTemplate').value || undefined,
      showDownload: field('showDownload').checked,
      autoHeight: field('autoHeight').checked,
      debug: field('debug').checked,
    },
    events: {
      onReady: () => setStatus('The frame is ready.'),
      onError: ({ message }) => setStatus(message),
      onMessage: ({ event, payload }) => log(event, payload),
    },
  }
}

function apply() {
  try {
    const config = readConfig()
    if (embed) embed.update(config)
    else embed = CVEmbed.render(config)
    setStatus('Applied.')
  } catch (error) {
    // Nothing on screen changes when a value is refused.
    setStatus(error instanceof SyntaxError ? `resumeData is not valid JSON: ${error.message}` : error.message)
  }
}

field('resumeJson').value = JSON.stringify(sampleResume, null, 2)
settings.addEventListener('submit', (event) => {
  event.preventDefault()
  apply()
})
settings.addEventListener('change', apply)
field('destroyBtn').addEventListener('click', () => {
  embed?.destroy()
  embed = null
  setStatus('The frame is gone. Apply brings it back.')
})

if (window.CVEmbed) apply()
else setStatus('The SDK did not load. Check the script tag.')
