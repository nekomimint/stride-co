const userService = require('../../services/user.service');

const actorOf = (req) => ({ userId: req.auth?.sub, canAny: req.canAny });

async function create(req, res, next) {
  try {
    const user = await userService.create(req.body);
    res.status(201).json({ message: req.__('user.userCreated'), data: user });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const users = await userService.list();
    res.json({ message: req.__('user.findUsers'), data: users });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const result = await userService.getForActor(req.params.id, actorOf(req));
    if (result.forbidden) return res.status(403).json({ message: req.__('user.cannotAccessUser') });
    if (result.notFound)  return res.status(404).json({ message: req.__('user.userNotFound'), data: null });

    res.json({ message: req.__('user.userFound'), data: result.user });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const result = await userService.update(req.params.id, req.body, actorOf(req));
    if (result.forbidden) return res.status(403).json({ message: req.__('user.cannotModifyUser') });
    if (result.notFound)  return res.status(404).json({ message: req.__('user.userNotFound') });

    res.json({ message: req.__('user.userUpdated'), data: result.user });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const result = await userService.remove(req.params.id, actorOf(req));
    if (result.forbidden) return res.status(403).json({ message: req.__('user.cannotDeleteUser') });
    if (result.notFound)  return res.status(404).json({ message: req.__('user.userNotFound') });

    res.json({ message: req.__('user.userDeleted'), data: result.user });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };