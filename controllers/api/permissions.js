const permissionService = require('../../services/permission.service');

// Los permisos están definidos desde antes (seed); estas rutas casi no se usan
async function create(req, res, next) {
  try {
    const permission = await permissionService.create(req.body);
    res.status(201).json({ message: req.__('permission.permissionCreated'), data: permission });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const permissions = await permissionService.list();
    res.json({ message: req.__('permission.findPermissions'), data: permissions });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const permission = await permissionService.findById(req.params.id);
    if (!permission)
      return res.status(404).json({ message: req.__('permission.permissionNotFound'), data: null });

    res.json({ message: req.__('permission.permissionFound'), data: permission });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const permission = await permissionService.update(req.params.id, req.body);
    if (!permission)
      return res.status(404).json({ message: req.__('permission.permissionNotFound') });

    res.json({ message: req.__('permission.permissionUpdated'), data: permission });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const permission = await permissionService.remove(req.params.id);
    if (!permission)
      return res.status(404).json({ message: req.__('permission.permissionNotFound') });

    res.json({ message: req.__('permission.permissionDeleted'), data: permission });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };