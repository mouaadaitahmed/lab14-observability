function notFound(req, res, next) {
  const error = new Error('Route non trouvée');
  error.statusCode = 404;
  next(error);
}

function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      message: 'Corps de la requête JSON invalide'
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'Cette valeur existe déjà'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(400).json({
      success: false,
      message: 'Référence invalide vers une catégorie'
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Erreur interne du serveur' : err.message
  });
}

module.exports = { notFound, errorHandler };
