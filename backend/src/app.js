const path = require('path')
const express = require('express')
const cors = require('cors')
const { UPLOADS_DIR } = require('./middleware/upload')
const { corsOptions } = require('./config/cors')

const app = express()

// cors - only our frontend can call the api from the browser (see config/cors.js)
app.use(cors(corsOptions()))
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Your app is connected ...')
})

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

// logos are public. CVs are not, they go through the logged in routes
// that check access (/api/cv/file and the applicant cv route)
app.use('/uploads/logos', express.static(path.join(UPLOADS_DIR, 'logos')))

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

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use((err, req, res, next) => {
  // upload errors (too big / wrong type) are the user's fault so send 400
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
