// creates the demo files locally, doesn't touch the db.
// uploads/ isn't in git so after pulling run:
//   node src/scripts/demo-files.js
// writes the logos to uploads/logos and makes PDFs from the CV text in the db
// for CVs without a file. skips files that already exist
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const db = require('../config/db')
const { UPLOADS_DIR } = require('../middleware/upload')
const { renderCv } = require('../services/cvPdf')
const LOGOS = require('./demo-logos')

const isBullet = (line) => /^\s*[-•]\s/.test(line)

// title line after bullets ("Course Project - ...") starts a new block
function tidy(text) {
  const out = []
  for (const line of text.replace(/\n-- \d+ of \d+ --\s*$/, '').split('\n')) {
    const prev = out[out.length - 1] || ''
    const t = line.trim()
    if (isBullet(prev) && t && !isBullet(line) && !/^[a-z]/.test(t) && line !== line.toUpperCase()) out.push('')
    out.push(line)
  }
  return out.join('\n')
}

async function main() {
  fs.mkdirSync(path.join(UPLOADS_DIR, 'logos'), { recursive: true })
  fs.mkdirSync(path.join(UPLOADS_DIR, 'cv'), { recursive: true })

  for (const [file, svg] of Object.entries(LOGOS)) {
    fs.writeFileSync(path.join(UPLOADS_DIR, 'logos', file), svg)
  }
  console.log(`Logos: ${Object.keys(LOGOS).length} written`)

  const { rows } = await db.query('SELECT file_url, parsed_text FROM resumes')
  let written = 0
  let skipped = 0
  for (const r of rows) {
    const file = path.join(UPLOADS_DIR, 'cv', path.basename(r.file_url))
    if (fs.existsSync(file)) continue
    if (!r.parsed_text || !r.parsed_text.trim()) {
      skipped++
      continue
    }
    try {
      fs.writeFileSync(file, await renderCv(tidy(r.parsed_text)))
      written++
    } catch (err) {
      console.warn(`  could not make ${r.file_url}: ${err.message}`)
      skipped++
    }
  }
  console.log(`CVs: ${written} written, ${skipped} skipped (no text), the rest were already here`)
}

main()
  .catch((err) => {
    console.error('FAILED:', err)
    process.exitCode = 1
  })
  .finally(() => db.end())
