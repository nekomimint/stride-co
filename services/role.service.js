const Permission = require('../models/relationals/Permission');
const Role = require('../models/relationals/Role');

// body: { name, description, permissionsIdS: [1,2] }
async function create(body) {
  const role = await Role.create(body);
  if (body.permissionsIdS) await role.setPermissions(body.permissionsIdS);
  return role;
}

async function list() {
  return Role.findAll({ include: { model: Permission, as: 'permissions' } });
}

// null si no existe
async function findById(id) {
  return Role.findByPk(id);
}

// null si no existe
async function update(id, { name, description }) {
  const role = await Role.findByPk(id);
  if (!role) return null;

  // solo se actualizan los campos enviados
  await role.update({
    name: name !== undefined ? name : role.name,
    description: description !== undefined ? description : role.description
  });
  return role;
}

// devuelve el rol eliminado o null
async function remove(id) {
  const role = await Role.findByPk(id);
  if (!role) return null;
  await role.destroy();
  return role;
}

module.exports = { create, list, findById, update, remove };
