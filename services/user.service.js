const User = require('../models/relationals/User');
const Role = require('../models/relationals/Role');
const { hashPassword } = require('../utils/password');

// actor = { userId, canAny }
// true si tiene permiso 'any' o si es el dueño del recurso
function canAccess(actor, resourceId) {
  if (actor.canAny) return true;
  return String(actor.userId) === String(resourceId);
}

async function create({ name, lastName, email, roleId, password }) {
  const passwordData = await hashPassword(password);
  return User.create({
    first_name: name,
    last_name: lastName,
    email,
    role_id: roleId,
    password: passwordData.securePassword,
    salt_key: passwordData.saltKey
  });
}

// include con alias 'role': trae el rol embebido (el alias debe coincidir con el de la relación)
async function list() {
  return User.findAll({
    attributes: ['first_name', 'last_name', 'email'],
    include: { model: Role, as: 'role' }
  });
}

// devuelve { user } | { forbidden: true } | { notFound: true }
async function getForActor(id, actor) {
  if (!canAccess(actor, id)) return { forbidden: true };
  const user = await User.findByPk(id, { include: { model: Role, as: 'role' } });
  if (!user) return { notFound: true };
  return { user };
}

async function update(id, body, actor) {
  if (!canAccess(actor, id)) return { forbidden: true };

  const user = await User.findByPk(id);
  if (!user) return { notFound: true };

  const { name, lastName, email, roleId } = body;
  // solo se actualizan los campos enviados
  await user.update({
    first_name: name ? name : user.first_name,
    last_name: lastName ? lastName : user.last_name,
    email: email ? email : user.email,
    role_id: roleId ? roleId : user.role_id
  });
  return { user };
}

async function remove(id, actor) {
  if (!canAccess(actor, id)) return { forbidden: true };

  const user = await User.findByPk(id);
  if (!user) return { notFound: true };

  await user.destroy();
  return { user };
}

module.exports = { create, list, getForActor, update, remove };
