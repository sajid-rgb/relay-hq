const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey_fnb_enterprise_2026';

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Please provide a valid Bearer token.', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired. Please login again.', 401));
    }
    return next(new AppError('Invalid authentication token.', 401));
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Required: [${allowedRoles.join(', ')}]`,
          403
        )
      );
    }

    next();
  };
};

const scopeToOutlet = (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  if (req.user.role === 'HQ_ADMIN') {
    return next();
  }

  const targetOutletId = req.params.outletId ? parseInt(req.params.outletId, 10) : req.body.outletId;

  if (targetOutletId && req.user.outletId !== targetOutletId) {
    return next(
      new AppError(
        `Forbidden: You are assigned to outlet #${req.user.outletId} and cannot access or transact on outlet #${targetOutletId}.`,
        403
      )
    );
  }

  next();
};

module.exports = {
  authenticate,
  authorize,
  scopeToOutlet
};
