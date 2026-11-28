// CORS origin rules (config/cors.js), checked through the real cors middleware
const cors = require('cors')
const { allowedOrigins, corsOptions, DEFAULT_FRONTEND_URL } = require('./cors')

// Runs the cors middleware on a fake request and returns the response headers and status
function runCors(env, { origin, method = 'GET', requestHeaders } = {}) {
  return new Promise((resolve) => {
    const headers = {}
    if (origin) headers.origin = origin
    if (requestHeaders) {
      headers['access-control-request-method'] = 'GET'
      headers['access-control-request-headers'] = requestHeaders
    }
    const out = {}
    const res = {
      statusCode: 200,
      setHeader: (k, v) => { out[k.toLowerCase()] = v },
      getHeader: (k) => out[k.toLowerCase()],
      end: () => resolve({ status: res.statusCode, headers: out, ended: true })
    }
    cors(corsOptions(env))({ method, headers }, res, () => resolve({ status: res.statusCode, headers: out, ended: false }))
  })
}

describe('allowedOrigins', () => {
  let warn
  beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => {}) })
  afterEach(() => warn.mockRestore())

  test('defaults to the local Vite address when FRONTEND_URL is not set', () => {
    expect([...allowedOrigins({})]).toEqual([DEFAULT_FRONTEND_URL])
    expect(DEFAULT_FRONTEND_URL).toBe('http://localhost:5173')
  })

  test('uses FRONTEND_URL, ignoring a trailing slash, path and letter case', () => {
    expect([...allowedOrigins({ FRONTEND_URL: 'https://App.Example.com/some/path/' })]).toEqual(['https://app.example.com'])
  })

  test('adds CORS_ORIGINS entries, trimmed, without duplicates', () => {
    const o = allowedOrigins({ FRONTEND_URL: 'http://localhost:5173', CORS_ORIGINS: ' http://localhost:4173 , http://localhost:5173/,http://127.0.0.1:5173,' })
    expect([...o].sort()).toEqual(['http://127.0.0.1:5173', 'http://localhost:4173', 'http://localhost:5173'])
  })

  test('skips invalid entries with a warning', () => {
    const o = allowedOrigins({ CORS_ORIGINS: 'not a url,ftp://files.example,*' })
    expect([...o]).toEqual([DEFAULT_FRONTEND_URL])
    expect(warn).toHaveBeenCalledTimes(3)
  })
})

describe('cors middleware with corsOptions', () => {
  const env = { FRONTEND_URL: 'http://localhost:5173', CORS_ORIGINS: 'http://localhost:4173' }

  test('allowed origin is echoed back, never *', async () => {
    const r = await runCors(env, { origin: 'http://localhost:5173' })
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(r.headers.vary).toMatch(/Origin/)
    expect(r.headers['access-control-allow-credentials']).toBeUndefined()
  })

  test('extra origin from CORS_ORIGINS is allowed', async () => {
    const r = await runCors(env, { origin: 'http://localhost:4173' })
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:4173')
  })

  test('other origins get no CORS headers (browser blocks them)', async () => {
    for (const origin of ['https://evil.example', 'http://localhost:5174', 'http://127.0.0.1:5173', 'null']) {
      const r = await runCors(env, { origin })
      expect(r.headers['access-control-allow-origin']).toBeUndefined()
    }
  })

  test('requests without Origin still go through', async () => {
    const r = await runCors(env, {})
    expect(r.ended).toBe(false) // passed on to the routes
    expect(r.headers['access-control-allow-origin']).toBeUndefined()
  })

  test('preflight from the frontend allows the Authorization header and the API methods', async () => {
    const r = await runCors(env, { origin: 'http://localhost:5173', method: 'OPTIONS', requestHeaders: 'authorization,content-type' })
    expect(r.ended).toBe(true)
    expect(r.status).toBe(204)
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(r.headers['access-control-allow-headers']).toBe('Authorization,Content-Type')
    expect(r.headers['access-control-allow-methods']).toBe('GET,POST,PUT,PATCH,DELETE')
  })

  test('preflight from another origin gets no allow-origin', async () => {
    const r = await runCors(env, { origin: 'https://evil.example', method: 'OPTIONS', requestHeaders: 'authorization' })
    expect(r.headers['access-control-allow-origin']).toBeUndefined()
  })
})
