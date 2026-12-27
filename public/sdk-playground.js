const field = (id) => document.getElementById(id)
const settings = field('settings')
const eventLog = field('eventLog')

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

field('resumeJson').value = await fetch('/demo-resume.json').then((response) => response.text())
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
