import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Login required', details: null } });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'bodyverse-dev-secret');
    next();
  } catch {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session is invalid', details: null } });
  }
}
