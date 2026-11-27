const Permission = require('../models/relationals/Permission');

async function create({ key, description }) {
  return Permission.create({ key, description });
}

async function list() {
  return Permission.findAll();
}

// null si no existe
async function findById(id) {
  return Permission.findByPk(id);
}

// null si no existe
async function update(id, { key, description }) {
  const permission = await Permission.findByPk(id);
  if (!permission) return null;

  // solo se actualizan los campos enviados
  await permission.update({
    key: key ? key : permission.key,
    description: description ? description : permission.description
  });
  return permission;
}

// devuelve el permiso eliminado o null
async function remove(id) {
  const permission = await Permission.findByPk(id);
  if (!permission) return null;
  await permission.destroy();
  return permission;
}

module.exports = { create, list, findById, update, remove };
