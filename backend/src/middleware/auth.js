const jwt = require('jsonwebtoken');
const db = require('../config/db');

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing.');
}

// makes the jwt we send after signup / signin / password change
// tv = token_version, it goes up on logout/password change/reset so old tokens die
function signToken(user, version = 0) {
  return jwt.sign({ id: user.id, role: user.role, tv: version }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// reads the Bearer token and sets req.user = { id, role }
async function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Please sign in' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Session expired, please sign in again' });
  }

  try {
    const { rows } = await db.query('SELECT token_version FROM users WHERE id = $1', [payload.id]);
    // old tokens from before we added tv count as 0
    if (!rows[0] || rows[0].token_version !== (payload.tv ?? 0)) {
      return res.status(401).json({ error: 'Session expired, please sign in again' });
    }
  } catch (err) {
    return next(err); // db error -> 500, not a login problem
  }

  req.user = { id: payload.id, role: payload.role };
  next();
}

// use after requireAuth, e.g. router.post('/', requireAuth, requireRole('employer'), ...)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have access to this' });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };
