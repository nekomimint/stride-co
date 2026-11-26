const authService = require('../../services/auth.service');

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await authService.authenticate(email, password);
    if (!user) return res.status(401).json({ message: req.__('auth.invalidCredentials') });

    res.json({
      message: req.__('auth.loginSuccess'),
      data: {
        token: authService.signToken(user),
        token_type: 'Bearer',
        expiresIn: '15m'
      }
    });
  } catch (err) { next(err); }
}

async function getMe(req, res, next) {
  try {
    // express-jwt ya verificó el token: el id del usuario viene en req.auth.sub
    const myUser = await authService.getById(req.auth.sub);
    return res.json(myUser);
  } catch (err) { next(err); }
}

module.exports = { login, getMe };