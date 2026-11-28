// Login token checks: token_version invalidation (logout, password change, reset)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret'

jest.mock('../config/db', () => ({ query: jest.fn(), connect: jest.fn() }))
jest.mock('../config/mailer', () => ({ sendMail: jest.fn(() => Promise.resolve()) }))
jest.mock('bcryptjs', () => ({ compare: jest.fn(() => Promise.resolve(true)), hash: jest.fn(() => Promise.resolve('hash')) }))

const jwt = require('jsonwebtoken')
const db = require('../config/db')
const { signToken, requireAuth, requireRole } = require('./auth')
const AuthController = require('../controllers/AuthController')

const mockRes = () => {
  const res = {}
  res.status = jest.fn(() => res)
  res.json = jest.fn(() => res)
  return res
}
const reqWith = (token) => ({ headers: { authorization: `Bearer ${token}` } })
const run = async (req) => {
  const res = mockRes()
  const next = jest.fn()
  await requireAuth(req, res, next)
  return { res, next }
}

describe('signToken', () => {
  test('puts id, role and tv in the token', () => {
    const p = jwt.verify(signToken({ id: 5, role: 'seeker' }, 3), process.env.JWT_SECRET)
    expect(p).toMatchObject({ id: 5, role: 'seeker', tv: 3 })
  })
  test('defaults tv to 0', () => {
    expect(jwt.verify(signToken({ id: 5, role: 'seeker' }), process.env.JWT_SECRET).tv).toBe(0)
  })
})

describe('requireAuth', () => {
  beforeEach(() => jest.clearAllMocks())

  test('accepts a token whose tv matches the user token_version', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ token_version: 2 }] })
    const req = reqWith(signToken({ id: 7, role: 'employer' }, 2))
    const { res, next } = await run(req)
    expect(next).toHaveBeenCalledWith()
    expect(res.status).not.toHaveBeenCalled()
    expect(req.user).toEqual({ id: 7, role: 'employer' })
  })

  test('rejects a token with an old tv (401)', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ token_version: 3 }] })
    const { res, next } = await run(reqWith(signToken({ id: 7, role: 'employer' }, 2)))
    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  test('a token without tv counts as version 0', async () => {
    const legacy = jwt.sign({ id: 7, role: 'seeker' }, process.env.JWT_SECRET)
    db.query.mockResolvedValueOnce({ rows: [{ token_version: 0 }] })
    expect((await run(reqWith(legacy))).next).toHaveBeenCalledWith()
    db.query.mockResolvedValueOnce({ rows: [{ token_version: 1 }] })
    expect((await run(reqWith(legacy))).res.status).toHaveBeenCalledWith(401)
  })

  test('rejects a token of a deleted user (401)', async () => {
    db.query.mockResolvedValueOnce({ rows: [] })
    const { res } = await run(reqWith(signToken({ id: 99, role: 'seeker' }, 0)))
    expect(res.status).toHaveBeenCalledWith(401)
  })

  test('a database error is a server error, not a 401', async () => {
    const boom = new Error('db down')
    db.query.mockRejectedValueOnce(boom)
    const { res, next } = await run(reqWith(signToken({ id: 7, role: 'seeker' }, 0)))
    expect(next).toHaveBeenCalledWith(boom)
    expect(res.status).not.toHaveBeenCalled()
  })

  test('missing or invalid token gives 401 without a database query', async () => {
    expect((await run({ headers: {} })).res.status).toHaveBeenCalledWith(401)
    expect((await run(reqWith('garbage'))).res.status).toHaveBeenCalledWith(401)
    expect(db.query).not.toHaveBeenCalled()
  })

  test('requireRole still uses the role from the token', () => {
    const res = mockRes()
    const next = jest.fn()
    requireRole('admin')({ user: { id: 1, role: 'seeker' } }, res, next)
    expect(res.status).toHaveBeenCalledWith(403)
  })
})

describe('AuthController token_version changes', () => {
  beforeEach(() => jest.clearAllMocks())

  test('logout adds 1 to token_version of this user only', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 1 })
    const res = mockRes()
    await AuthController.logout({ user: { id: 4 } }, res, jest.fn())
    expect(db.query.mock.calls[0][0]).toMatch(/token_version = token_version \+ 1 WHERE id = \$1/)
    expect(db.query.mock.calls[0][1]).toEqual([4])
    expect(res.json).toHaveBeenCalledWith({ message: 'You are logged out' })
  })

  test('change password adds 1 and returns a new token with the new version', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ password_hash: 'old' }] })
      .mockResolvedValueOnce({ rows: [{ id: 4, role: 'seeker', token_version: 6 }] })
    const res = mockRes()
    await AuthController.changePassword(
      { user: { id: 4 }, body: { currentPassword: 'Oldpass12', newPassword: 'Newpass12' } }, res, jest.fn())
    expect(db.query.mock.calls[1][0]).toMatch(/token_version = token_version \+ 1/)
    const body = res.json.mock.calls[0][0]
    expect(body.message).toBe('Password changed')
    expect(jwt.verify(body.token, process.env.JWT_SECRET)).toMatchObject({ id: 4, role: 'seeker', tv: 6 })
  })

  test('reset password adds 1 to token_version in the same transaction', async () => {
    const client = { query: jest.fn(async (sql) => (/UPDATE password_resets/.test(sql) ? { rows: [{ user_id: 4 }] } : { rows: [] })), release: jest.fn() }
    db.connect.mockResolvedValueOnce(client)
    const res = mockRes()
    await AuthController.resetPassword({ body: { token: 'abc', password: 'Newpass12' } }, res, jest.fn())
    const sqls = client.query.mock.calls.map((c) => c[0])
    const bump = sqls.findIndex((s) => /token_version = token_version \+ 1/.test(s))
    expect(bump).toBeGreaterThan(sqls.indexOf('BEGIN'))
    expect(bump).toBeLessThan(sqls.indexOf('COMMIT'))
    expect(res.json).toHaveBeenCalledWith({ message: 'Your password was reset. You can sign in now.' })
  })
})
