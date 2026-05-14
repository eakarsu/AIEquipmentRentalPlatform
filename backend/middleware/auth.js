const jwt = require('jsonwebtoken');
const crypto = require('crypto');
require('dotenv').config({ path: '../.env' });

let cachedDevSecret = null;
function getJwtSecret() {
  const fromEnv = process.env.JWT_SECRET;
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(48).toString('hex');
    console.warn('[auth] JWT_SECRET unset — using ephemeral dev secret. Set JWT_SECRET to persist tokens across restarts.');
  }
  return cachedDevSecret;
}

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const user = jwt.verify(token, getJwtSecret());
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    try { req.user = jwt.verify(token, getJwtSecret()); } catch {}
  }
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient role' });
  next();
};

module.exports = authenticateToken;
module.exports.authenticateToken = authenticateToken;
module.exports.optionalAuth = optionalAuth;
module.exports.requireRole = requireRole;
module.exports.getJwtSecret = getJwtSecret;
