// imports
const path = require('path')
const express = require('express')
const cors = require('cors')
const { UPLOADS_DIR } = require('./middleware/upload')
const { corsOptions } = require('./config/cors')

// initialize express app
const app = express()

// require middlewares
// Only the frontend (FRONTEND_URL + CORS_ORIGINS) may call the API from a browser, see config/cors.js
app.use(cors(corsOptions()))
app.use(express.json())

// Root route
app.get('/', (req, res) => {
  res.send('Your app is connected ...')
})

// Require routes
const authRoutes = require('./routes/AuthRouter')
const skillRoutes = require('./routes/SkillRouter')
const cvRoutes = require('./routes/CvRouter')
const jobRoutes = require('./routes/JobRouter')
const companyRoutes = require('./routes/CompanyRouter')
const applicationRoutes = require('./routes/ApplicationRouter')
const notificationRoutes = require('./routes/NotificationRouter')
const profileRoutes = require('./routes/ProfileRouter')
const planRoutes = require('./routes/PlanRouter')
const adminRoutes = require('./routes/AdminRouter')

// Company logos are public. CVs are NOT served here: they are only sent through
// signed-in routes that check access (GET /api/cv/file, GET /api/jobs/mine/:id/applicants/:appId/cv)
app.use('/uploads/logos', express.static(path.join(UPLOADS_DIR, 'logos')))

// use routes
app.use('/api/auth', authRoutes)
app.use('/api/skills', skillRoutes)
app.use('/api/cv', cvRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/companies', companyRoutes)
app.use('/api/applications', applicationRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/plans', planRoutes)
app.use('/api/admin', adminRoutes)

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// Central error handler
app.use((err, req, res, next) => {
  // Upload problems (file too big, wrong type) are the user's mistake, not a server error
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File is too big (max 5 MB)'
        : err.message
    return res.status(400).json({ error: message })
  }
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Server error' })
})

module.exports = app
