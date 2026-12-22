const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role
  };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      type: 'access'
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
}

function signRefreshToken(user) {
  const secret = process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}-refresh`;
  return jwt.sign(
    { id: user.id, type: 'refresh' },
    secret,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
}

async function register(data) {
  const existingEmail = await userRepository.findByEmail(data.email);
  const existingUsername = await userRepository.findByUsername(data.username);
  if (existingEmail || existingUsername) {
    throw httpError(400, 'Utilisateur déjà existant');
  }
  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await userRepository.create({
    username: data.username,
    email: data.email,
    password: hashedPassword,
    role: 'user'
  });
  return publicUser(user);
}

async function login(data) {
  const user = await userRepository.findByEmail(data.email);
  if (!user) {
    throw httpError(401, 'Email ou mot de passe incorrect');
  }
  const passwordMatches = await bcrypt.compare(data.password, user.password);
  if (!passwordMatches) {
    throw httpError(401, 'Email ou mot de passe incorrect');
  }
  return {
    token: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    user: publicUser(user)
  };
}

async function getCurrentUser(id) {
  const user = await userRepository.findById(id);
  if (!user) {
    throw httpError(404, 'Utilisateur non trouvé');
  }
  return publicUser(user);
}

async function deleteCurrentUser(id) {
  await getCurrentUser(id);
  await userRepository.remove(id);
}

async function refresh(refreshToken) {
  if (!refreshToken) {
    throw httpError(401, 'Refresh token manquant');
  }
  const secret = process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}-refresh`;
  let payload;
  try {
    payload = jwt.verify(refreshToken, secret);
  } catch {
    throw httpError(403, 'Refresh token invalide ou expiré');
  }
  if (payload.type !== 'refresh') {
    throw httpError(403, 'Refresh token invalide ou expiré');
  }
  const user = await userRepository.findById(payload.id);
  if (!user) {
    throw httpError(404, 'Utilisateur non trouvé');
  }
  return { token: signAccessToken(user) };
}

module.exports = { register, login, getCurrentUser, deleteCurrentUser, refresh };
