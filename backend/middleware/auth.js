// PRJ-A65E-0001: Implement JWT verification middleware
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.split(' ')[1];
  return null;
};

const protect = async (req, res, next) => {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token is invalid or expired.' });
  }

  if (!req.user) {
    return res.status(401).json({ success: false, message: 'User no longer exists.' });
  }

  next();
};

// Sets req.user when a valid token is sent, but never blocks the request.
// Used by public routes that show extra info to logged-in users.
const optionalAuth = async (req, res, next) => {
  const token = getToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch {
      req.user = null;
    }
  }
  next();
};

module.exports = { protect, optionalAuth };
