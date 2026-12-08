const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const AdminController = require('../controllers/AdminController')
const JobController = require('../controllers/JobController')

const router = express.Router()

// all admin only
router.use(requireAuth, requireRole('admin'))

router.get('/overview', AdminController.getOverview)

// GET /api/admin/report?period=month|3months|year - overview pdf
router.get('/report', AdminController.downloadReport)

router.get('/seekers', AdminController.getSeekers)

router.get('/companies', AdminController.getCompanies)

router.get('/jobs', AdminController.getJobs)

// company verification (new companies are pending until admin decides)
router.patch('/companies/:id/approve', AdminController.approveCompany)
router.patch('/companies/:id/reject', AdminController.rejectCompany)

// csv downloads
router.get('/seekers/export', AdminController.exportSeekers)
router.get('/companies/export', AdminController.exportCompanies)
// GET /api/admin/jobs/export?status=&q= (has to be before /jobs/:id)
router.get('/jobs/export', AdminController.exportJobs)

router.get('/jobs/:id', JobController.getAdminOneJob)

module.exports = router
