const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const CompanyController = require('../controllers/CompanyController')

const router = express.Router()


router.get('/', requireAuth, requireRole('seeker'), CompanyController.getCompanies)

router.get('/:id', requireAuth, requireRole('seeker', 'admin'), CompanyController.getOneCompany)


module.exports = router
