const jwt = require('jsonwebtoken');

// Requires "Authorization: Bearer <token>". Sets req.user = { id }.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' });
  }
}

module.exports = { requireAuth };
