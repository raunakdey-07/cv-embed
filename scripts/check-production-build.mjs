import { readFile } from 'node:fs/promises'

const distUrl = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', distUrl), 'utf8')
const entryMatch = html.match(/src="([^"]+\.js)"/)

if (!entryMatch) {
  throw new Error('Could not find the production entry script')
}

const entry = await readFile(new URL(entryMatch[1].replace(/^\//, ''), distUrl), 'utf8')

if (html.includes('pdfRenderer') || /from ["'][^"']*pdfRenderer/.test(entry)) {
  throw new Error('Production entry imports the PDF renderer eagerly')
}

// Every host page loads this address. Without the file the site answers with its
// own HTML and status 200, so nothing would look wrong from the outside.
if (!(await readFile(new URL('sdk.js', distUrl), 'utf8')).includes('CVEmbed')) {
  throw new Error('The build has no working sdk.js')
}

console.log('Production entry keeps the PDF renderer on demand')
