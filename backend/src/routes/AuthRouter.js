const express = require('express')
const { requireAuth } = require('../middleware/auth')
const { upload } = require('../middleware/upload')
const { rateLimit } = require('../middleware/rateLimit')
const AuthController = require('../controllers/AuthController')

const router = express.Router()

router.post(
  '/signup',
  upload.fields([
    { name: 'cv', maxCount: 1 },
    { name: 'logo', maxCount: 1 }
  ]),
  AuthController.signup
)

// POST /api/auth/signup/check { email, companyName? } - which ones are taken
router.post('/signup/check', rateLimit(60, 60), AuthController.checkSignup)

router.post('/signin', AuthController.signin)

router.get('/me', requireAuth, AuthController.me)

// POST /api/auth/forgot-password { email } - sends reset link
router.post('/forgot-password', AuthController.forgotPassword)

router.post('/reset-password', AuthController.resetPassword)

// POST /api/auth/profile/logout (frontend deletes the token after)
router.post('/profile/logout', requireAuth, AuthController.logout)

router.put(
  '/profile/change-password',
  requireAuth,
  AuthController.changePassword
)

router.delete('/profile/account', requireAuth, AuthController.deleteAccount)

module.exports = router
