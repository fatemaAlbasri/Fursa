// CV file access and account-deletion file cleanup
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret'

jest.mock('../config/db', () => ({
  query: jest.fn(),
  connect: jest.fn()
}))
jest.mock('../config/mailer', () => ({ sendMail: jest.fn(() => Promise.resolve()) }))
jest.mock('bcryptjs', () => ({ compare: jest.fn(() => Promise.resolve(true)), hash: jest.fn() }))

const fs = require('fs')
const path = require('path')
const db = require('../config/db')
const { storedPath, UPLOADS_DIR } = require('../middleware/upload')
const JobController = require('./JobController')
const AuthController = require('./AuthController')

const mockRes = () => {
  const res = {}
  res.status = jest.fn(() => res)
  res.json = jest.fn(() => res)
  res.download = jest.fn()
  res.headersSent = false
  return res
}

describe('storedPath', () => {
  test('maps a saved URL to a file inside its folder', () => {
    expect(storedPath('/uploads/cv/abc.pdf', 'cv')).toBe(path.join(UPLOADS_DIR, 'cv', 'abc.pdf'))
  })
  test('cannot leave the folder', () => {
    expect(storedPath('/uploads/cv/../../.env', 'cv')).toBe(path.join(UPLOADS_DIR, 'cv', '.env'))
  })
  test('rejects URLs from another folder or not a string', () => {
    expect(storedPath('/uploads/logos/a.png', 'cv')).toBeNull()
    expect(storedPath(null, 'cv')).toBeNull()
  })
})

describe('downloadApplicantCv', () => {
  beforeEach(() => jest.clearAllMocks())
  const req = (over = {}) => ({ params: { id: '1', appId: '6' }, user: { id: 2, role: 'employer' }, ...over })

  test('sends the CV of an application to the company own job', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ file_name: 'my_cv.pdf', file_url: '/uploads/cv/x.pdf' }] })
    const res = mockRes()
    await JobController.downloadApplicantCv(req(), res, jest.fn())
    // ownership is part of the query: application id, job id and the company user
    expect(db.query.mock.calls[0][1]).toEqual([6, 1, 2])
    expect(db.query.mock.calls[0][0]).toMatch(/c\.user_id = \$3/)
    expect(db.query.mock.calls[0][0]).toMatch(/r\.id = a\.resume_id/)
    expect(res.download).toHaveBeenCalledWith(path.join(UPLOADS_DIR, 'cv', 'x.pdf'), 'my_cv.pdf', expect.any(Function))
  })

  test('returns 404 when the application is not on one of the company jobs', async () => {
    db.query.mockResolvedValueOnce({ rows: [] })
    const res = mockRes()
    await JobController.downloadApplicantCv(req(), res, jest.fn())
    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.download).not.toHaveBeenCalled()
  })

  test('returns 404 when the file is missing on disk', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ file_name: 'a.pdf', file_url: '/uploads/cv/gone.pdf' }] })
    const res = mockRes()
    res.download.mockImplementation((p, n, cb) => cb(Object.assign(new Error('missing'), { code: 'ENOENT' })))
    await JobController.downloadApplicantCv(req(), res, jest.fn())
    expect(res.status).toHaveBeenCalledWith(404)
  })

  test('returns 400 for invalid ids', async () => {
    const res = mockRes()
    await JobController.downloadApplicantCv(req({ params: { id: 'x', appId: '6' } }), res, jest.fn())
    expect(res.status).toHaveBeenCalledWith(400)
    expect(db.query).not.toHaveBeenCalled()
  })
})

describe('deleteAccount file cleanup', () => {
  let client
  let unlink
  beforeEach(() => {
    jest.clearAllMocks()
    unlink = jest.spyOn(fs, 'unlink').mockImplementation((p, cb) => cb && cb())
    client = { query: jest.fn(), release: jest.fn() }
    db.connect.mockResolvedValue(client)
  })
  afterEach(() => unlink.mockRestore())

  // Answers the controller's queries in order
  const answer = (files, stillUsed) => {
    client.query.mockImplementation(async (sql) => {
      if (/SELECT password_hash/.test(sql)) return { rows: [{ password_hash: 'h', email: 'a@b.c', first_name: 'A' }] }
      if (/UNION ALL/.test(sql)) return { rows: files }
      if (/= ANY/.test(sql)) return { rows: stillUsed }
      return { rows: [] }
    })
  }
  const run = async () => {
    const res = mockRes()
    await AuthController.deleteAccount({ user: { id: 9 }, body: { password: 'x' } }, res, jest.fn())
    return res
  }

  test('deletes the user CV and logo files after the commit', async () => {
    answer([{ url: '/uploads/cv/a.pdf', folder: 'cv' }, { url: '/uploads/cv/b.pdf', folder: 'cv' }], [])
    const res = await run()
    expect(res.json).toHaveBeenCalledWith({ message: 'Your account has been deleted' })
    const sqls = client.query.mock.calls.map((c) => c[0])
    expect(sqls.indexOf('COMMIT')).toBeGreaterThan(sqls.findIndex((s) => /DELETE FROM users/.test(s)))
    expect(unlink.mock.calls.map((c) => c[0]).sort()).toEqual(
      [path.join(UPLOADS_DIR, 'cv', 'a.pdf'), path.join(UPLOADS_DIR, 'cv', 'b.pdf')].sort()
    )
  })

  test('keeps a file that another record still references', async () => {
    answer(
      [{ url: '/uploads/cv/mine.pdf', folder: 'cv' }, { url: '/uploads/cv/shared.pdf', folder: 'cv' }],
      [{ url: '/uploads/cv/shared.pdf' }]
    )
    await run()
    expect(unlink.mock.calls.map((c) => c[0])).toEqual([path.join(UPLOADS_DIR, 'cv', 'mine.pdf')])
  })

  test('deletes a company logo', async () => {
    answer([{ url: '/uploads/logos/l.png', folder: 'logos' }], [])
    await run()
    expect(unlink.mock.calls.map((c) => c[0])).toEqual([path.join(UPLOADS_DIR, 'logos', 'l.png')])
  })

  test('deletes no file when the database delete fails', async () => {
    client.query.mockImplementation(async (sql) => {
      if (/SELECT password_hash/.test(sql)) return { rows: [{ password_hash: 'h' }] }
      if (/UNION ALL/.test(sql)) return { rows: [{ url: '/uploads/cv/a.pdf', folder: 'cv' }] }
      if (/DELETE FROM users/.test(sql)) throw new Error('db down')
      return { rows: [] }
    })
    const next = jest.fn()
    await AuthController.deleteAccount({ user: { id: 9 }, body: { password: 'x' } }, mockRes(), next)
    expect(next).toHaveBeenCalled()
    expect(unlink).not.toHaveBeenCalled()
    expect(client.query.mock.calls.map((c) => c[0])).toContain('ROLLBACK')
  })
})
