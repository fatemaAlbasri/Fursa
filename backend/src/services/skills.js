const db = require('../config/db')

// all skill names go through here so "react " and "React" are the same skill

// trim and remove duplicates (case insensitive)
const cleanNames = (names) => {
  const seen = new Map()
  for (const n of names) {
    const name = String(n ?? '')
      .trim()
      .replace(/\s+/g, ' ')
    if (name && !seen.has(name.toLowerCase()))
      seen.set(name.toLowerCase(), name)
  }
  return [...seen.values()]
}

// skill names for dropdowns, most used first
async function listSkills(limit = 200) {
  const { rows } = await db.query(
    `SELECT s.name
       FROM skills s
       LEFT JOIN (SELECT skill_id, COUNT(*) AS n FROM job_skills GROUP BY skill_id) j ON j.skill_id = s.id
       LEFT JOIN (SELECT skill_id, COUNT(*) AS n FROM seeker_skills GROUP BY skill_id) k ON k.skill_id = s.id
      ORDER BY COALESCE(j.n, 0) + COALESCE(k.n, 0) DESC, s.name
      LIMIT $1`,
    [limit]
  )
  return rows.map((r) => r.name)
}

// returns skill ids, adds the new ones.
// keeps the saved spelling: ['react', 'SQL'] gives the ids for React and SQL
async function skillIds(client, names) {
  const list = cleanNames(names)
  if (list.length === 0) return []
  await client.query(
    `INSERT INTO skills (name) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING`,
    [list]
  )
  const { rows } = await client.query(
    `SELECT id FROM skills WHERE lower(trim(name)) = ANY($1::text[])`,
    [list.map((n) => n.toLowerCase())]
  )
  return rows.map((r) => r.id)
}

module.exports = { listSkills, skillIds }
