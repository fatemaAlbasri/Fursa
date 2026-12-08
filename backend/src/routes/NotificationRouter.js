const express = require('express')
const { requireAuth } = require('../middleware/auth')
const NotificationController = require('../controllers/NotificationController')

const router = express.Router()

router.get('/', requireAuth, NotificationController.getNotifications)

router.get('/unread-count', requireAuth, NotificationController.getUnreadCount)

router.patch('/read-all', requireAuth, NotificationController.markAllRead)

router.patch('/:id/read', requireAuth, NotificationController.markRead)

module.exports = router
