const { listSkills } = require('../services/skills')

// GET /api/skills - skill names for the dropdowns (public, signup uses it)
const getSkills = async (req, res, next) => {
  try {
    res.json({ skills: await listSkills() })
  } catch (err) {
    next(err)
  }
}

module.exports = { getSkills }
