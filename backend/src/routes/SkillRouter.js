const express = require('express')
const SkillController = require('../controllers/SkillController')

const router = express.Router()

router.get('/', SkillController.getSkills)

module.exports = router
