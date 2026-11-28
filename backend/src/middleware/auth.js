const jwt = require('jsonwebtoken');
const db = require('../config/db');

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing.');
}

// Creates the token sent to the frontend after sign up / sign in / password change.
// tv = the user's token_version: logout, password change and reset add 1, so older tokens stop working
function signToken(user, version = 0) {
  return jwt.sign({ id: user.id, role: user.role, tv: version }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// Use on any route that needs a logged-in user.
// Reads "Authorization: Bearer <token>" and puts { id, role } on req.user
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
    // Tokens made before token_version existed have no tv: they count as version 0
    if (!rows[0] || rows[0].token_version !== (payload.tv ?? 0)) {
      return res.status(401).json({ error: 'Session expired, please sign in again' });
    }
  } catch (err) {
    return next(err); // database problem: a server error, not a sign-in problem
  }

  req.user = { id: payload.id, role: payload.role };
  next();
}

// Use after requireAuth, e.g. router.post('/', requireAuth, requireRole('employer'), ...)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have access to this' });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };
