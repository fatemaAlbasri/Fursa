// Which websites may call the API from a browser (CORS).
// FRONTEND_URL = the frontend's address (also used in password reset links). Required in production.
// CORS_ORIGINS = optional extra addresses, comma separated (e.g. vite preview, http://127.0.0.1:5173).
// Requests without an Origin header (curl, server-to-server) are not browser cross-origin calls and are allowed.
// CORS is not access control: login tokens and roles still protect every route.

const DEFAULT_FRONTEND_URL = 'http://localhost:5173' // same default as the reset-password link

// "https://Fursa.example/some/path/" → "https://fursa.example", or null if it isn't an http(s) URL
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

// Options for the cors() middleware
function corsOptions(env = process.env) {
  const origins = allowedOrigins(env)
  return {
    // true = echo the request's origin back; false = send no CORS headers, so the browser blocks the response
    origin: (origin, callback) => callback(null, !origin || origins.has(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    credentials: false, // the token is sent in a header, never as a cookie
    optionsSuccessStatus: 204
  }
}

module.exports = { allowedOrigins, corsOptions, DEFAULT_FRONTEND_URL }
