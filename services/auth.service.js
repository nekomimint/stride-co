const config = require('config');
const jwt = require('jsonwebtoken');
const { User, Role } = require('../models/relationals');
const { verifyPassword } = require('../utils/password');

const SECRET_KEY = config.get('auth.jwtSecret');

function signToken(user) {
  const options = {
    expiresIn: config.get('auth.jwtExpires'),
    issuer: config.get('auth.jwtIssuer'),
    audience: config.get('auth.jwtAudience'),
    algorithm: 'HS256'
  };
  // sub: lo que identifica al usuario
  return jwt.sign({ sub: String(user.id), role: user.role?.name }, SECRET_KEY, options);
}

// devuelve el usuario si las credenciales son correctas y está activo; si no, null
async function authenticate(email, password) {
  const user = await User.findOne({ where: { email }, include: [{ model: Role, as: 'role' }] });
  if (!user || !user.active) return null;

  const valid = await verifyPassword(password, user.password);
  return valid ? user : null;
}

async function authenticateUser(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await authenticate(normalizedEmail, password);
  if (!user) return null;

  return {
    user,
    token: signToken(user)
  };
}

async function getById(id) {
  return User.findOne({ where: { id } });
}

module.exports = { signToken, authenticate, getById, authenticateUser };
