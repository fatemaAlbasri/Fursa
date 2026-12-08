const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const { upload } = require('../middleware/upload')
const ProfileController = require('../controllers/ProfileController')

const router = express.Router()
const seeker = [requireAuth, requireRole('seeker')]
const employer = [requireAuth, requireRole('employer')]

router.get('/', requireAuth, ProfileController.getProfile)

// seeker - one route for each edit button
router.put('/seeker/details', seeker, ProfileController.updateSeekerDetails)
router.put('/seeker/skills', seeker, ProfileController.updateSeekerSkills)
router.put('/seeker/preferences', seeker, ProfileController.updateSeekerPreferences)

// company
router.put('/company/details', employer, ProfileController.updateCompanyDetails)
router.put('/company/logo', employer, upload.single('logo'), ProfileController.updateCompanyLogo)
router.delete('/company/logo', employer, ProfileController.removeCompanyLogo)
router.put('/company/contact', employer, ProfileController.updateCompanyContact)

// PUT /api/profile/company/review { crNumber, note? } - rejected company resubmits
router.put('/company/review', employer, ProfileController.resubmitCompany)

module.exports = router
