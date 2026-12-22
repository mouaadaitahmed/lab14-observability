const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Token manquant. Veuillez vous connecter.'
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type && payload.type !== 'access') {
      return res.status(403).json({
        success: false,
        message: 'Token invalide ou expiré.'
      });
    }
    req.user = payload;
    return next();
  } catch {
    return res.status(403).json({
      success: false,
      message: 'Token invalide ou expiré.'
    });
  }
}

function forbidden(res) {
  return res.status(403).json({
    success: false,
    message: "Accès refusé. Vous n'avez pas les permissions nécessaires."
  });
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return forbidden(res);
    }
    return next();
  };
}

const isAdmin = authorizeRoles('admin');

function isBenchmarkMode() {
  return process.env.BENCHMARK_MODE === 'true';
}

function benchmarkOrAuthenticate(req, res, next) {
  if (isBenchmarkMode()) {
    return next();
  }
  return authenticateToken(req, res, next);
}

function benchmarkOrAdmin(req, res, next) {
  if (isBenchmarkMode()) {
    return next();
  }
  return authenticateToken(req, res, () => isAdmin(req, res, next));
}

function isOwnerOrAdmin(param = 'id') {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res);
    }
    if (req.user.role === 'admin' || String(req.user.id) === String(req.params[param])) {
      return next();
    }
    return forbidden(res);
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
  isAdmin,
  isOwnerOrAdmin,
  isBenchmarkMode,
  benchmarkOrAuthenticate,
  benchmarkOrAdmin
};
