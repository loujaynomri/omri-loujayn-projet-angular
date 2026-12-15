// JWT authentication middleware.
//   requireAuth  -> 401 if there is no valid token, otherwise sets req.user = { id, role, username }
//   requireAdmin -> same, and 403 if the user is not an admin
//   requireReader -> same, and 403 if the user IS an admin (administrators moderate: they have no library, boards, collections or comments of their own)
//   optionalAuth -> sets req.user when a valid token is sent, but never blocks (used for public pages)
const jwt = require('jsonwebtoken');
const HttpError = require('../utils/httpError');

function readToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

function verify(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new HttpError(500, 'Server misconfigured: JWT_SECRET is not set');
  try {
    const payload = jwt.verify(token, secret);
    return { id: payload.sub, role: payload.role, username: payload.username };
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}

function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next(new HttpError(401, 'Authentication required'));
  try { req.user = verify(token); next(); } catch (e) { next(e); }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role !== 'admin') return next(new HttpError(403, 'Administrator access required'));
    next();
  });
}

function requireReader(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role === 'admin') return next(new HttpError(403, 'Administrator accounts moderate Curio: they have no library, boards, collections or comments of their own'));
    next();
  });
}

function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try { req.user = verify(token); next(); } catch (e) { next(e); }
}

module.exports = { requireAuth, requireAdmin, requireReader, optionalAuth };
