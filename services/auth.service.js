const config = require('config');
const jwt = require('jsonwebtoken');
const { User, Role } = require('../models/relationals');
const { verifyPassword } = require('../utils/password');

const SECRET_KEY = config.get('auth.jwtSecret');

function signToken(user) {
  const jwtOptions = {
    expiresIn: config.get('auth.jwtExpires'),
    issuer: config.get('auth.jwtIssuer'),
    audience: config.get('auth.jwtAudience'),
    algorithm: 'HS256'
  };
  return jwt.sign({ sub: String(user.id), role: user.role?.name }, SECRET_KEY, jwtOptions);
}

async function authenticateUser(email, password) {
  const user = await User.findOne({
    where: { email: String(email || '').trim().toLowerCase() },
    include: [{ model: Role, as: 'role' }]
  });

  if (!user || !user.active) return null;

  const valid = await verifyPassword(password, user.password);
  if (!valid) return null;

  return {
    user,
    token: signToken(user)
  };
}

module.exports = { signToken, authenticateUser };