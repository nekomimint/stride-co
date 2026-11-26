const roleService = require('../../services/role.service');

async function create(req, res, next) {
  try {
    const role = await roleService.create(req.body);
    res.status(201).json({ message: req.__('role.roleCreated'), data: role });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const roles = await roleService.list();
    res.json({ message: req.__('role.findRoles'), data: roles });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const role = await roleService.findById(req.params.id);
    if (!role) return res.status(404).json({ message: req.__('role.roleNotFound'), data: null });

    res.json({ message: req.__('role.roleFound'), data: role });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const role = await roleService.update(req.params.id, req.body);
    if (!role) return res.status(404).json({ message: req.__('role.roleNotFound') });

    res.json({ message: req.__('role.roleUpdated'), data: role });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const role = await roleService.remove(req.params.id);
    if (!role) return res.status(404).json({ message: req.__('role.roleNotFound') });

    res.json({ message: req.__('role.roleDeleted'), data: role });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };