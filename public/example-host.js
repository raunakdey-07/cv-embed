// Point this at wherever CV-Embed is deployed. Required unless the SDK is
// loaded by a classic script tag from the same origin.
const CV_EMBED_BASE_URL = window.location.origin

const statusEl = document.getElementById('status')
const logEl = document.getElementById('log')
const buttons = ['btn-resume', 'btn-focus', 'btn-export', 'btn-hide', 'btn-sync']
  .map((id) => document.getElementById(id))

function setStatus(text, state) {
  statusEl.textContent = text
  statusEl.dataset.state = state
}

function log(name, detail) {
  const item = document.createElement('li')
  item.innerHTML = '<b></b> <span></span>'
  item.querySelector('b').textContent = name
  item.querySelector('span').textContent = detail ?? ''
  logEl.prepend(item)
  while (logEl.children.length > 40) logEl.lastElementChild.remove()
}

const resume = {
  meta: {
    version: '1.0',
    template: 'minimal',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    documentOptions: {},
  },
  basics: {
    name: 'Ada Lovelace',
    headline: 'Principal Engineer',
    email: 'ada@example.com',
    phone: '+44 20 7946 0000',
    location: 'London, UK',
    summary: 'Builds analytical engines and the teams that run them.',
    links: [{ label: 'GitHub', url: 'https://github.com/example' }],
  },
  education: [{
    institution: 'University of London', degree: 'BSc', field: 'Mathematics',
    cgpa: '', startDate: '1832', endDate: '1835', location: 'London',
  }],
  experience: [{
    company: 'Analytical Engine Co.', role: 'Principal Engineer', location: 'London',
    startDate: '1840-01', endDate: '1852-01',
    bullets: [
      'Designed the first published algorithm intended for a machine.',
      'Reduced tabular error reporting from six weeks to one day.',
    ],
  }],
  projects: [{
    title: 'Bernoulli Numbers', projectLink: 'https://example.com/bernoulli',
    repoLink: '', techStack: ['Analytical Engine'], startDate: '1841', endDate: '1843',
    bullets: ['Computed a table that had resisted manual methods.'],
  }],
  skills: { languages: ['Mathematics'], frameworks: [], tools: ['Analytical Engine'], other: [] },
  certifications: [], accomplishments: [], activities: [], volunteering: [], publications: [],
}

if (!window.CVEmbed) {
  setStatus('The SDK did not load. Check the script tag.', 'error')
} else {
  log('SDK', `v${CVEmbed.version}, protocol ${CVEmbed.protocolVersion}`)

  const instance = CVEmbed.render({
    target: '#resume',
    baseUrl: CV_EMBED_BASE_URL,
    resumeData: resume,
    theme: { primaryColor: '#3b5bdb', density: 'compact' },
    events: {
      onReady: (payload) => {
        setStatus(`Ready — ${payload.template} template, score ${payload.score}`, 'ready')
        log('ready', `score ${payload.score}, ${payload.showDownload ? 'download on' : 'download off'}`)
        for (const button of buttons) button.disabled = false
      },
      onHeightChange: ({ height }) => log('heightChange', `${height}px`),
      onValidationChange: (payload) => log('validationChange', `${payload.errorCount} errors, ${payload.warningCount} warnings`),
      onSectionFocus: ({ section }) => log('sectionFocus', section),
      onExport: (payload) => log('export', `${payload.requestedFormat ? 'host asked ' + payload.requestedFormat : 'reader clicked'}`),
      onError: ({ code, message }) => {
        setStatus(`Embed error: ${message}`, 'error')
        log('error', `${code}: ${message}`)
      },
    },
  })

  document.getElementById('btn-resume').addEventListener('click', () => {
    // A replacement is a whole document. To "update" one field, copy the
    // object you already have, change it, and send it back.
    instance.send('setResume', {
      resume: { ...resume, basics: { ...resume.basics, name: 'Ada King-Noel', headline: 'Mathematician' } },
    })
    log('sent', 'setResume')
  })

  document.getElementById('btn-focus').addEventListener('click', () => {
    instance.send('focusSection', { section: 'Experience' })
    log('sent', 'focusSection Experience')
  })

  document.getElementById('btn-export').addEventListener('click', () => {
    // The embed does not generate a file. It replies with the builder route
    // and echoes back requestedFormat, so this log line tells you which of
    // the two triggers you are looking at.
    instance.send('requestExport', { format: 'pdf' })
    log('sent', 'requestExport pdf')
  })

  document.getElementById('btn-hide').addEventListener('click', () => {
    instance.send('setOptions', { showDownload: false })
    log('sent', 'setOptions showDownload=false')
  })

  document.getElementById('btn-sync').addEventListener('click', () => {
    instance.send('syncState', {})
    log('sent', 'syncState')
  })
}
