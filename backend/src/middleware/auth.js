const { verifyToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');

// Reads the JWT from the Authorization header and attaches the
// authenticated user's id and organizationId to the request.
// Every other tenant-scoped route trusts req.user, never the request body.
function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Missing or invalid Authorization header');
  }

  const token = header.slice('Bearer '.length);

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.userId, organizationId: payload.organizationId };
    next();
  } catch (err) {
    throw new AppError(401, 'Invalid or expired token');
  }
}

module.exports = requireAuth;
