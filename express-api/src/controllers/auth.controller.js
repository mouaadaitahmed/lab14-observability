const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'Inscription réussie',
      data: user
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Connexion réussie',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

async function deleteMe(req, res, next) {
  try {
    await authService.deleteCurrentUser(req.user.id);
    res.status(200).json({ success: true, message: 'Compte supprimé avec succès' });
  } catch (error) {
    next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const result = await authService.refresh(req.body.refreshToken);
    res.status(200).json({
      success: true,
      message: 'Token renouvelé avec succès',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, getMe, deleteMe, refresh };
