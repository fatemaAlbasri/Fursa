// one time script: makes embeddings for data inserted with sql (seed)
// and recalculates the match scores
// run from backend/: node src/scripts/backfill-embeddings.js
require('dotenv').config()
const db = require('../config/db')
const { aiEnabled } = require('../services/cvAi')
const { saveJobEmbedding, rescoreJob } = require('../services/matching')
const { saveCvEmbedding } = require('../services/cvParser')

async function main() {
  if (!aiEnabled()) {
    console.error('GEMINI_API_KEY is missing in .env, so embeddings cannot be created.')
    process.exit(1)
  }

  // jobs (title + skills + description, same as on save)
  const { rows: jobs } = await db.query(`SELECT id, title FROM jobs WHERE status = 'open'`)
  for (const job of jobs) {
    await saveJobEmbedding(job.id)
    console.log(`Job ${job.id} (${job.title}): embedding saved`)
  }

  // seekers (from their current CV text)
  const { rows: seekers } = await db.query(
    `SELECT sp.user_id, r.parsed_text
       FROM seeker_profiles sp
       LEFT JOIN resumes r ON r.seeker_id = sp.user_id AND r.is_current`
  )
  for (const s of seekers) {
    if (!s.parsed_text) {
      console.log(`Seeker ${s.user_id}: no CV text, skipped (upload a CV from the website instead)`)
      continue
    }
    await saveCvEmbedding(s.user_id, s.parsed_text)
    console.log(`Seeker ${s.user_id}: embedding saved`)
  }

  // rescore everything
  for (const job of jobs) {
    await rescoreJob(job.id)
    console.log(`Job ${job.id}: scores recalculated`)
  }

  console.log('Done.')
  await db.end?.()
}

main().catch((err) => {
  console.error('Backfill failed:', err)
  process.exit(1)
})