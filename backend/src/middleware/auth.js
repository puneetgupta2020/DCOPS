const { db } = require('../config/db');
const jwt = require('jsonwebtoken');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new Error('JWT_SECRET is not configured.'));
  }

  let payload;
  try {
    payload = jwt.verify(authHeader.substring(7), secret);
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }

  try {
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }

    const user = await db.getUserById(userId);
    if (!user || user.status === 'INACTIVE') {
      return res.status(401).json({ success: false, message: 'User account is inactive or unavailable.' });
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

// Ensure caller has ADMIN role for sensitive actions (e.g. creating projects)
function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'ADMIN') {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access Denied: Only Data Center Administrators can perform this action.'
  });
}

module.exports = {
  authMiddleware,
  requireAdmin
};
