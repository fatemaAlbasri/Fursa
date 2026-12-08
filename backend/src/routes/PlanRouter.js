const express = require('express')
const { requireAuth, requireRole } = require('../middleware/auth')
const PlanController = require('../controllers/PlanController')

const router = express.Router()
const employer = [requireAuth, requireRole('employer')]

router.get('/', PlanController.getPlans)

// GET /api/plans/mine (company) - current plan + jobs used
router.get('/mine', employer, PlanController.getMyPlan)

router.post('/subscribe', employer, PlanController.subscribe)

router.get('/payments', requireAuth, PlanController.getPayments)

module.exports = router
