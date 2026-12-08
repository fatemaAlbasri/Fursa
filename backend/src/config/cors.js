// which sites can call the api from the browser (FRONTEND_URL + CORS_ORIGINS in .env)

const DEFAULT_FRONTEND_URL = 'http://localhost:5173'

function toOrigin(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : null
  } catch {
    return null
  }
}

function allowedOrigins(env = process.env) {
  const entries = [env.FRONTEND_URL || DEFAULT_FRONTEND_URL, ...(env.CORS_ORIGINS || '').split(',')]
    .map((s) => s.trim())
    .filter(Boolean)
  const origins = new Set()
  for (const entry of entries) {
    const origin = toOrigin(entry)
    if (origin) origins.add(origin)
    else console.warn(`CORS: ignoring "${entry}", it is not a valid http(s) URL`)
  }
  return origins
}

function corsOptions(env = process.env) {
  const origins = allowedOrigins(env)
  return {
    // no Origin = not a browser (curl, postman), so let it through
    origin: (origin, callback) => callback(null, !origin || origins.has(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    credentials: false,
    optionsSuccessStatus: 204
  }
}

module.exports = { allowedOrigins, corsOptions, DEFAULT_FRONTEND_URL }
