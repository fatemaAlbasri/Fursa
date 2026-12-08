const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const JobController = require('../controllers/JobController')

const router = express.Router()


router.get('/', requireAuth, requireRole('seeker'), JobController.getJobs)

router.get('/mine', requireAuth, requireRole('employer'), JobController.getCompanyJobs)

router.get('/mine/:id', requireAuth, requireRole('employer'), JobController.getCompanyOneJob)

router.get('/mine/:id/applicants', requireAuth, requireRole('employer'), JobController.getApplicants)

// PATCH /api/jobs/mine/:id/applicants (company) - bulk actions
router.patch('/mine/:id/applicants', requireAuth, requireRole('employer'), JobController.updateApplicants)

const employer = [requireAuth, requireRole('employer')]

// GET /api/jobs/mine/:id/summary (company, growth plan)
router.get('/mine/:id/summary', employer, JobController.getJobSummary)

router.get('/mine/:id/applicants/:appId', employer, JobController.getOneApplicant)

router.get('/mine/:id/applicants/:appId/cv', employer, JobController.downloadApplicantCv)

router.patch('/mine/:id/applicants/:appId', employer, JobController.updateOneApplicant)

router.post('/mine/:id/applicants/:appId/interview', employer, JobController.scheduleInterview)

router.patch('/mine/:id/applicants/:appId/interview/notes', employer, JobController.saveInterviewNotes)

router.get('/:id', requireAuth, requireRole('seeker'), JobController.getOneJob)

router.post('/', requireAuth, requireRole('employer'), JobController.createJob)

router.put('/mine/:id', requireAuth, requireRole('employer'), JobController.editJob)

router.delete('/mine/:id', requireAuth, requireRole('employer'), JobController.deleteJob)

router.patch('/mine/:id/close', requireAuth, requireRole('employer'), JobController.closeJob)

router.post('/:id/apply', requireAuth, requireRole('seeker'), JobController.applyToJob)

module.exports = router
